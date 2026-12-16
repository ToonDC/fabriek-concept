const fs = require("node:fs"),
  { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const fps = 24,
  states = require("./states.json");
const only = process.argv.slice(2);
if (only.some((id) => id !== "sample" && !states.some((s) => s.id === id)))
  throw Error("Unknown state");
let previous = Promise.resolve();
(async () => {
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 640 } });
    await page.addScriptTag({ path: "motion.js" });
    await page.evaluate(
      async (src) => init(src),
      "data:image/webp;base64," + fs.readFileSync("mascot.webp").toString("base64"),
    );
    const render = async (state, t, bg = "") =>
      Buffer.from(
        await page.evaluate(
          ([state, t, bg]) => frame(state, t, bg).toDataURL().split(",")[1],
          [state, t, bg],
        ),
        "base64",
      );
    // The menu uses the real face from each pose, including the wink and sleep.
    for (const { id, sample } of states) {
      const thumbnail = await page.evaluate(
        ([state, t]) => {
          const f = frame(state, t),
            p = pose(state, t);
          const thumb = document.createElement("canvas");
          thumb.width = 160;
          thumb.height = 144;
          const c = thumb.getContext("2d");
          c.imageSmoothingQuality = "high";
          c.drawImage(f, 190 + p.lean * 5 + p.tilt * 1.6, 0, 262, 236, 0, 0, 160, 144);
          return thumb.toDataURL("image/webp", 0.94).split(",")[1];
        },
        [id, sample],
      );
      fs.writeFileSync(id + ".thumb.webp", Buffer.from(thumbnail, "base64"));
    }
    if (only[0] === "sample") {
      for (const { id, sample } of states) fs.writeFileSync(id + ".png", await render(id, sample));
      return;
    }
    for (const { id: state, seconds: duration, loop } of states) {
      if (only.length && !only.includes(state)) continue;
      fs.mkdirSync(state, { recursive: true });
      const args = ["-loop", loop ? "0" : "1", "-lossy", "-q", "93", "-m", "4"];
      for (let i = 0; i < fps * duration; i++) {
        const name = state + "/" + String(i).padStart(3, "0") + ".png";
        fs.writeFileSync(name, await render(state, i / fps));
        args.push(
          "-d",
          String(Math.round(((i + 1) * 1000) / fps) - Math.round((i * 1000) / fps)),
          name,
        );
      }
      args.push("-o", state + ".webp");
      await previous;
      console.log("Encoding", state);
      const enc = require("node:child_process").spawn("img2webp", args, { stdio: "inherit" });
      previous = new Promise((resolve, reject) => {
        enc.on("error", reject);
        enc.on("exit", (code) => (code === 0 ? resolve() : reject(new Error("encoding failed"))));
      });
    }
    await previous;
  } finally {
    await browser.close();
  }
})();
