// Export the exact gallery scenes as transparent, high-DPI station assets.
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { join, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const output = resolve(process.argv[2] || "stations");
const scenes = [
  "spec",
  "plan",
  "impl",
  "test",
  "review-code",
  "review-security",
  "review-ux",
  "validate",
  "decision",
  "integrate",
];
const fps = 20;
const step = 1000 / fps;

async function render() {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  const folder = fs.mkdtempSync(join(require("node:os").tmpdir(), "fab-stations-"));
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.goto(pathToFileURL(join(__dirname, "../fab-station-robots.html")).href);
    await page.locator("main .play").filter({ hasText: "Play" }).waitFor();
    await page.evaluate(() => {
      // Scrub the same six-second timeline as the interactive preview.
      const canvas = document.querySelector("#zoom");
      canvas.width = 150;
      canvas.height = 90;
      const seek = document.querySelector("#seek");
      window.sample = (ms, still) => {
        seek.value = ms / 10;
        seek.dispatchEvent(new Event("input"));
        return canvas.toDataURL(still ? "image/webp" : "image/png", 0.94).split(",")[1];
      };
    });
    for (const [index, id] of scenes.entries()) {
      await page.locator(".option").nth(index).click();
      const write = async (target, ms, still) => {
        const data = await page.evaluate(([ms, still]) => window.sample(ms, still), [ms, still]);
        fs.writeFileSync(target, Buffer.from(data, "base64"));
      };
      for (const mode of ["idle", "blocked", "working"]) {
        await page.locator('dialog [data-mode="' + mode + '"]').click();
        const suffix = mode === "working" ? "still" : mode;
        await write(join(output, id + "-" + suffix + ".webp"), 2850, true);
      }
      const args = ["-loop", "0", "-lossy", "-q", "85", "-m", "4", "-d", String(step)];
      for (let ms = 0; ms < 6000; ms += step) {
        const path = join(folder, ms + ".png");
        await write(path, ms, false);
        args.push(path);
      }
      const name = join(output, id + ".webp");
      execFileSync("img2webp", [...args, "-o", name]);
      console.log(id, fs.statSync(name).size);
      await page.locator("#close").click();
    }
  } finally {
    await browser.close();
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
render().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
