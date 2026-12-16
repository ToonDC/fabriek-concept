// Run from the extracted motion kit, after installing Playwright and img2webp.
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const fs = require("node:fs");
const { join, resolve } = require("node:path");
const { execFileSync } = require("node:child_process");
const tracks = require("./states.json");
const output = resolve(process.argv[2] || "dashboard");
const fps = 24;
async function render() {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ path: "motion.js" });
    await page.evaluate(
      async (src) => {
        await init(src);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 208;
        const c = canvas.getContext("2d");
        c.imageSmoothingQuality = "high";
        window.draw = (name, t, still) => {
          c.clearRect(0, 0, canvas.width, canvas.height);
          c.drawImage(frame(name, t), 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL(still ? "image/webp" : "image/png", 0.93).split(",")[1];
        };
      },
      "data:image/webp;base64," + fs.readFileSync("mascot.webp").toString("base64"),
    );
    for (const { id, seconds, loop, sample } of tracks) {
      const write = async (target, t, still = false) => {
        const data = await page.evaluate((args) => window.draw(...args), [id, t, still]);
        fs.writeFileSync(target, Buffer.from(data, "base64"));
      };
      await write(join(output, id + "-still.webp"), sample, true);
      const folder = fs.mkdtempSync(join(require("node:os").tmpdir(), "fab-frames-"));
      const args = ["-loop", loop ? "0" : "1", "-lossy", "-q", "82", "-m", "4"];
      const name = join(output, id + ".webp");
      for (let i = 0; i < seconds * fps; i++) {
        const path = join(folder, i + ".png");
        await write(path, i / fps);
        args.push(
          "-d",
          String(Math.round(((i + 1) * 1000) / fps) - Math.round((i * 1000) / fps)),
          path,
        );
      }
      execFileSync("img2webp", [...args, "-o", name]);
      console.log(id, fs.statSync(name).size);
      for (let i = 0; i < seconds * fps; i++) fs.unlinkSync(join(folder, i + ".png"));
      fs.rmdirSync(folder);
    }
  } finally {
    await browser.close();
  }
}
render().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
