const fs = require("node:fs");
const catalog = require("./states.json");
const base64 = (path) => fs.readFileSync(path).toString("base64");
const tracks = catalog.map((state) => ({ ...state, thumb: base64(state.id + ".thumb.webp") }));
const data = tracks
  .map(
    ({ id }, i) =>
      '<script id="data' +
      i +
      '" type="application/octet-stream">' +
      base64(id + ".webp") +
      "</script>",
  )
  .join("\n");
const player = fs.readFileSync("end.html", "utf8").replace("__CATALOG__", JSON.stringify(tracks));
fs.writeFileSync(
  "fab-playground.html",
  fs.readFileSync("start.html", "utf8") + data + "\n" + player,
);
