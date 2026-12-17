// Fab • portrait and arm rig. Coordinates in the original 640px view.
const make = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 640;
  return c;
};
const art = make(),
  out = make();
const ctx = out.getContext("2d");
async function init(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const a = art.getContext("2d", { willReadFrequently: true });
  a.drawImage(img, 0, 0);
  // Neutralize the pink compression spill in translucent contours.
  const bits = a.getImageData(0, 0, 640, 640),
    d = bits.data;
  for (let i = 0; i < d.length; i += 4) {
    const spill = Math.min(d[i], d[i + 2]) - d[i + 1];
    if (spill > 12) {
      d[i] = Math.min(d[i], d[i + 1] + 4);
      d[i + 2] = Math.min(d[i + 2], d[i + 1] + 10);
    }
    if (d[i + 3] < 8) d[i + 3] = 0;
  }
  a.putImageData(bits, 0, 0);
}
const tau = 2 * Math.PI;
const sat = (n) => Math.min(1, Math.max(0, n));
const ease = (n) => {
  n = sat(n);
  return n * n * (3 - 2 * n);
};
function keys(t, ...frames) {
  for (let i = 1; i < frames.length; i++) {
    let [a, x] = frames[i - 1],
      [b, y] = frames[i];
    if (t <= b) return x + (y - x) * ease((t - a) / (b - a));
  }
  return frames.at(-1)[1];
}
function pivot(x, y, deg, fn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.translate(-x, -y);
  fn();
  ctx.restore();
}
function clip(path, fn) {
  ctx.save();
  ctx.clip(new Path2D(path));
  fn();
  ctx.restore();
}
function part(path) {
  clip(path, () => ctx.drawImage(art, 0, 0));
}
function fill(path, color) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(path));
}
function stroke(path, color, w) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(path));
}
function oval(x, y, rx, ry, c, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, tau);
  ctx.fillStyle = c;
  ctx.fill();
}
function glow(color, blur, fn) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  fn();
  ctx.restore();
}
function spark(x, y, r, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(r, r);
  fill("M0 -1 Q.1 -.13 .82 0 Q.1 .13 0 1 Q-.1 .13 -.82 0 Q-.1 -.13 0 -1", color);
  ctx.restore();
}
function pose(state, t) {
  if (!["idle", "working", "happy"].includes(state)) return extraPose(state, t);
  let lean = 0,
    tilt = 0,
    reach = 0,
    twist = 0,
    gaze = 0,
    look = 0,
    smile = 0,
    light = 0.2,
    scan = 0;
  let blink = 1;
  const pause = (at, span = 0.18) => {
    blink *= ease(Math.abs(t - at) / (span / 2));
  };
  if (state === "idle") {
    const a = (t * tau) / 6;
    lean = -0.9 * (1 - Math.cos(2 * a)) + 0.35 * Math.sin(a);
    tilt = keys(
      t,
      [0, 0],
      [0.9, -1],
      [1.65, 4.6],
      [2.5, 4],
      [3.3, 0],
      [4.4, -3],
      [5.3, -1],
      [6, 0],
    );
    reach = 1.6 * Math.sin(a) + 0.9 * (1 - Math.cos(2 * a));
    twist = -2.2 * Math.sin(a);
    gaze = keys(t, [0, 0], [1, 0], [1.24, 6], [2.61, 6], [2.83, 0], [6, 0]);
    look = gaze * 0.7;
    light = 0.35 + 0.26 * Math.sin(2 * a);
    pause(0.79, 0.21);
    pause(3.84, 0.22);
    pause(4.12, 0.16);
  } else if (state === "working") {
    const k = (...frames) => keys(t, ...frames);
    const focus = k([0, 0], [0.48, 1], [3.31, 1], [3.9, 0]);
    gaze = 9 * focus;
    look = 7 * focus;
    lean = k([0, 0], [0.74, 4.5], [1.48, 1.3], [2.32, 4], [3.04, 1], [3.5, 2.4], [4, 0]);
    tilt = focus * 6 + focus * Math.sin((t * tau) / 1.6) * 2;
    reach = k([0, 0], [0.4, 8], [1.05, -6], [1.65, -4], [2.34, 9], [3.08, -7], [3.68, 1], [4, 0]);
    twist = k([0, 0], [0.4, -13], [1.05, 3], [1.65, 8], [2.34, -19], [3.08, 4], [3.68, -2], [4, 0]);
    light = 0.35 + focus * (0.32 + 0.25 * Math.sin(t * 9));
    scan = focus;
    pause(0.34);
    pause(2.62);
    pause(3.54);
  } else {
    const k = (...frames) => keys(t, ...frames);
    lean = k([0, 0], [0.23, 3.8], [0.58, -5.7], [0.87, -1.7], [1.15, -3], [1.62, 1.6], [2, 0]);
    tilt = k([0, 0], [0.23, 6], [0.6, -4.5], [0.93, 4], [1.16, -2], [1.59, 3], [2, 0]);
    reach = k([0, 0], [0.24, 11], [0.65, -18], [0.91, -8], [1.15, -15], [1.66, 4], [2, 0]);
    twist = -reach * 0.76;
    smile = k([0, 0], [0.22, 0.1], [0.46, 1], [1.36, 1], [1.84, 0], [2, 0]);
    light = 0.35 + 0.6 * smile;
    pause(0.23, 0.2);
    pause(1.59, 0.18);
  }
  return { lean, tilt, reach, twist, gaze, look, smile, light, scan, blink };
}
function head(p) {
  // Neck socket behind the head
  fill("M195 180 L218 131 L287 144 L259 200 L274 225 L228 229 Z", "#161a19");
  part(
    "M146 5 H448 V174 L281 165 L273 181 L265 194 L267 212 Q260 229 242 217 L207 173 L197 169 L209 150 H148Z",
  );
  // Replace only the illuminated features inside the face.
  const g = ctx.createRadialGradient(330, 120, 5, 330, 120, 92);
  g.addColorStop(0, "#0e201f");
  g.addColorStop(1, "#0b1717");
  fill(
    "M262 117 Q261 81 288 80 L386 88 Q414 90 408 126 Q404 156 380 155 L284 148 Q257 146 262 117",
    g,
  );
  if (p.state) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(186.7, 96, 12.5, 21.5, 0.035, 0, tau);
    ctx.lineWidth = 5.1;
    ctx.strokeStyle = p.led;
    ctx.stroke();
    ctx.restore();
    if (expression(p)) return;
  }
  const cyan = p.ink || "#affff5";
  glow("#16fada", 11, () => {
    for (const [x, y] of [
      [297, 114],
      [381, 120],
    ]) {
      const X = x + p.gaze,
        Y = y + p.look;
      ctx.save();
      ctx.translate(X, Y);
      ctx.rotate(0.065);
      if (p.state === "welcome" && x === 381 && p.t > 0.86 && p.t < 1.53) {
        const w = Math.min(ease((p.t - 0.86) / 0.13), ease((1.53 - p.t) / 0.14));
        if (w < 0.99) oval(0, 0, 12, 13.4 * (1 - w), cyan);
        stroke("M-11 0 Q0 " + -13 * w + " 11 0", cyan, 4 * w + 0.1);
      } else if (p.smile > 0.15) {
        const lift = ease((p.smile - 0.15) / 0.85);
        const h = 12 * (1 - lift) * p.blink;
        if (h > 1) oval(0, 0, 11, h, cyan);
        stroke("M-12 3 Q0 " + -22 * lift + " 12 3", cyan, 5 + 2 * lift);
      } else oval(0, 0, 12, Math.max(1.5, 13.4 * p.blink), cyan);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(338 + p.gaze * 0.66, 134 + p.look * 0.4);
    ctx.rotate(0.06);
    const m = p.state === "welcome" ? 1 + 0.27 * p.signal : 1 - 0.55 * p.scan;
    if (p.smile > 0.18) {
      const h = 18 * p.smile + 4;
      fill("M-13 0 Q0 3 13 0 Q0 " + h + " -13 0", cyan);
    }
    stroke("M" + -11 * m + " 0 Q0 " + (9 * m + p.smile * 9) + " " + 11 * m + " 0", cyan, 3.1);
    ctx.restore();
  });
}
function tool(p, t) {
  fill("M381 260 Q391 234 412 224 L404 277 L437 329 Q398 310 381 260", "#171918");
  part(
    "M375 258 Q375 235 391 230 L425 200 L438 172 L594 173 L600 391 L435 392 L399 308 Q383 288 381 272 L378 278 Z",
  );
  if (p.state) cube(p);
  if (p.scan > 0) {
    ctx.save();
    ctx.globalAlpha = p.scan;
    const y = 275 - 32 * Math.cos(((t - 0.55) * tau) / 1.24);
    clip("M481 243 H552 V321 H482 Q472 320 472 312 V252 Z", () => {
      const g = ctx.createLinearGradient(0, y - 33, 0, y + 3);
      g.addColorStop(0, "#00ffe100");
      g.addColorStop(0.9, "#35ffdf75");
      g.addColorStop(1, "#ffffff00");
      ctx.fillStyle = g;
      ctx.fillRect(471, y - 33, 90, 38);
      glow("#00eac5", 7, () => stroke("M470 " + y + "h92", "#edffff", 2.5));
    });
    for (let i = 0; i < 3; i++) {
      const u = (t * 1.8 + i / 3) % 1;
      oval(584 + i * 9, 281 - u * 37, 2.8, 2.8, "rgba(9,182,156," + Math.sin(u * Math.PI) + ")");
    }
    ctx.restore();
  }
}
function arm(p, t) {
  // The distal arm rotates under the shoulder housing.
  fill(
    "M275 301 Q296 287 320 271 L389 231 L397 302 L392 311 L354 332 Q296 361 275 326 Z",
    "#101514",
  );
  part(
    "M272 306 L321 266 L393 216 L406 227 L408 225 L386 280 Q394 308 394 317 L355 341 L300 355 L265 343Z",
  );
  pivot(392, 254, p.twist, () => tool(p, t));
  // Circular wrist cap covers the grip pivot
  oval(394, 254, 21.5, 23, "#101212");
  part("M373 248 Q378 229 397 232 Q414 234 414 255 Q414 279 392 276 Q370 272 373 248Z");
}
function frame(state, t, bg) {
  const p = pose(state, t);
  ctx.clearRect(0, 0, 640, 640);
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 640);
  }
  // Fixed base and rotating shoulder
  part("M88 430 L201 432 L211 389 L239 365 L304 366 L359 393 L355 425 L460 437 V635 H88Z");
  // Housing fills the pivot overlap at the limits of travel.
  fill("M216 394 Q229 343 283 357 Q310 362 324 377 L269 377 L254 376 Z", "#131716");
  fill("M241 369 Q279 344 316 374 L270 375 Z", "#227144");
  part("M187 420 L208 397 Q223 358 261 372 L309 368 L337 385 L338 442 L199 439 Z");
  pivot(229, 414, p.lean, () => {
    fill("M219 154 Q279 151 286 227 L249 232 L206 192 Z", "#131716");
    part("M223 172 L253 185 L268 184 L286 211 L286 232 L238 230Z");
    pivot(244, 202, p.tilt, () => head(p));
    oval(290, 306, 39, 42, "#171a19");
    oval(307, 294, 25, 28, "#0e1111");
    pivot(276, 313, p.reach, () => arm(p, t));
    stroke("M318 271 Q303 276 310 294", "#121414", 2.4);
    part(
      "M94 150 L163 145 L205 161 L228 184 L243 211 Q258 229 281 219 L324 266 L320 271 Q311 315 328 330 Q320 347 303 348 L300 349 L309 365 L290 380 L242 373 L217 384 L198 367 L92 349Z",
    );
    if (p.state) accent(p);
  });
  part("M183 411 L209 387 Q220 369 243 372 Q274 374 283 432 L282 449 L196 446 Z");
  // Base light follows the activity level.
  if (p.state) stroke("M142 515 C165 554 380 556 412 515", p.led, 9.3);
  ctx.save();
  ctx.globalAlpha = p.light;
  glow(p.led || "#10fbe4", 14, () =>
    stroke("M142 515 C166 555 380 557 412 515", p.led || "#9cfff2", 5),
  );
  ctx.restore();
  if (state === "happy") {
    const stars = [
      [89, 140, 21, 0.29],
      [458, 62, 18, 0.38],
      [560, 131, 12, 0.48],
      [80, 257, 12, 0.56],
      [495, 405, 20, 0.62],
      [139, 76, 10, 0.64],
      [574, 358, 13, 0.75],
      [451, 110, 11, 0.89],
    ];
    stars.forEach(([x, y, r, delay], i) => {
      const u = sat((t - delay) / 0.86),
        s = Math.sin(Math.PI * u);
      if (s > 0)
        spark(
          x + (i % 2 ? 1 : -1) * u * 19,
          y + 26 - 65 * u,
          r * s,
          (u - 0.5) * 0.8,
          i % 3 ? "#1acaa3" : "#ffb327",
        );
    });
  }
  if (p.state) finish(p);
  return out;
}
// Extended set. Angles are relative to the parent joint, not the canvas.
function extraPose(state, t) {
  const k = (...keysAtTime) => keys(t, ...keysAtTime);
  const wave = (period, offset = 0) => Math.sin(tau * (t / period + offset));
  const p = {
    state,
    t,
    lean: 0,
    tilt: 0,
    reach: 0,
    twist: 0,
    gaze: 0,
    look: 0,
    blink: 1,
    smile: 0,
    scan: 0,
    light: 0.65,
    signal: 1,
    ink: "#abfff3",
    led: "#28efc3",
  };
  function blink(...times) {
    for (const at of times) p.blink *= ease(Math.abs(t - at) / 0.11);
  }
  switch (state) {
    case "thinking": {
      const up = k([0, 0], [0.55, 1], [1.84, 1], [2.43, 0], [3, 0]);
      p.lean = -1.8 * up;
      p.tilt = -6 * up;
      p.gaze = -9 * up;
      p.look = -7 * up;
      p.reach = 2 + 5 * up;
      p.twist = -7 * up;
      blink(0.23, 2.17);
      p.ink = "#e2ceff";
      p.led = "#ae77ff";
      p.light = 0.62 + 0.24 * wave(1);
      break;
    }
    case "waiting": {
      const side = k([0, 0], [0.57, -1], [1.43, -1], [1.9, 1], [2.8, 1], [3.3, 0], [5, 0]);
      p.lean = 1.2 * side;
      p.tilt = 3 * side;
      p.gaze = side * 9;
      p.look = Math.max(0, side) * 6;
      p.reach = 7 + 1.5 * wave(5) - 6 * Math.max(0, side);
      p.twist = -p.reach;
      blink(1.63, 3.54, 3.88);
      p.ink = "#bbebff";
      p.led = "#50b6ff";
      p.light = 0.52 + 0.26 * wave(2.5);
      break;
    }
    case "attention": {
      const lift = k(
        [0, 0],
        [0.3, 0.22],
        [0.72, 1],
        [1.1, 0.64],
        [1.46, 1],
        [1.83, 0.77],
        [2.1, 0.77],
        [2.83, 0],
        [3, 0],
      );
      p.lean = -3 * lift;
      p.tilt = 5 * lift;
      p.reach = -14 * lift;
      p.twist = 16 * lift;
      p.signal = 0.42 + 0.58 * lift;
      p.light = p.signal;
      p.ink = "#ffe6a0";
      p.led = "#ffaf31";
      blink(0.25, 2.45);
      break;
    }
    case "warning": {
      const turn = k([0, 0], [0.44, 1], [1.28, 1], [1.8, 0], [3, 0]);
      p.lean = 2 * turn;
      p.tilt = 6 * turn;
      p.reach = 3 + wave(3) * 2;
      p.twist = -p.reach;
      p.gaze = turn * 7;
      p.look = turn * 5;
      p.ink = "#fff59c";
      p.led = "#ffce2c";
      p.light = 0.64 + 0.32 * wave(1.5);
      blink(0.23, 1.7);
      break;
    }
    case "blocked": {
      const tug = k(
        [0, 0],
        [0.55, 0],
        [0.99, 1],
        [1.16, 0.71],
        [1.37, 0.96],
        [1.6, 0.7],
        [1.83, 0.91],
        [2.14, 0],
        [4, 0],
      );
      const sigh = k([0, 0], [2.03, 0], [2.6, 1], [3.1, 1], [4, 0]);
      p.lean = 1.6 * sigh - 2.7 * tug;
      p.tilt = 7 * sigh - 3 * tug;
      p.reach = 3 + 5 * sigh - 6 * tug;
      p.twist = -p.reach + 3 * tug;
      p.gaze = tug * 6;
      p.look = 5 * tug + 3 * sigh;
      p.light = 0.57 + 0.38 * tug;
      p.ink = "#ffbf8f";
      p.led = "#ff762f";
      blink(0.62, 2.56);
      break;
    }
    case "error": {
      const shock = k([0, 0], [0.21, 1], [0.42, 0.45], [0.62, 0.65], [0.97, 0], [2, 0]);
      const shake = wave(0.25) * shock;
      p.lean = -5 * shock;
      p.tilt = -5 * shock + 4 * shake;
      p.reach = 9 * shock;
      p.twist = -10 * shock;
      p.ink = "#ff9893";
      p.led = "#ff4349";
      p.light = 0.6 + 0.4 * shock;
      p.signal = ease(t / 0.18);
      break;
    }
    case "celebrating": {
      const lift = k(
        [0, 0],
        [0.26, -0.64],
        [0.64, 1],
        [0.94, 0.72],
        [1.26, 0.98],
        [1.62, 0.56],
        [1.95, 0.87],
        [2.63, -0.12],
        [3, 0],
      );
      p.lean = -5 * lift;
      p.tilt = -4 * lift + 2 * wave(1) * lift;
      p.reach = -18 * lift;
      p.twist = 11 * lift;
      p.signal = k([0, 0], [0.26, 0], [0.47, 1], [2.12, 1], [2.61, 0], [3, 0]);
      p.light = 0.3 + 0.65 * p.signal;
      p.led = "#37ffac";
      p.ink = "#c1ffe1";
      p.smile = p.signal;
      blink(0.26, 2.57);
      break;
    }
    case "sleeping": {
      const breath = 0.5 + 0.5 * wave(3);
      p.lean = 2.2 + breath * 1.1;
      p.tilt = 8 + 2.6 * breath;
      p.reach = 13 + breath;
      p.twist = -7;
      p.light = 0.12 + 0.21 * breath;
      p.ink = "#85bbd3";
      p.led = "#4b9eb6";
      break;
    }
    case "disconnected": {
      const drop = k([0, 0], [0.25, 0], [1.05, 1], [1.26, 0.9], [1.6, 1], [4, 1]);
      const ping = k([0, 0], [1.4, 0], [1.62, 0.8], [1.94, 0], [2.28, 0.6], [2.58, 0], [4, 0]);
      p.signal = ease(t / 0.45);
      p.light = 0.7 * (1 - drop) + 0.06 + 0.24 * ping;
      p.ink = "#b0fff7";
      p.led = "#4de0ce";
      p.lean = 2.8 * drop;
      p.tilt = 9 * drop;
      p.reach = 15 * drop;
      p.twist = -5 * drop;
      p.ping = ping;
      p.drop = drop;
      break;
    }
    case "welcome": {
      const waveArm = k(
        [0, 0],
        [0.32, 0.42],
        [0.73, 1],
        [1.12, 0.33],
        [1.51, 1],
        [1.89, 0.36],
        [2.2, 0.82],
        [2.8, -0.08],
        [3, 0],
      );
      p.lean = -3.6 * waveArm;
      p.tilt = 5 * waveArm;
      p.reach = -15 * waveArm;
      p.twist = waveArm * 11 + wave(0.78, 0.28) * 13 * waveArm;
      p.signal = k([0, 0], [0.24, 0], [0.5, 1], [2.22, 1], [2.76, 0], [3, 0]);
      p.light = 0.28 + 0.64 * p.signal;
      p.smile = 0;
      blink(0.31, 2.41);
      break;
    }
    default:
      throw new Error("Unknown motion " + state);
  }
  return p;
}
function expression(p) {
  const { state, t, ink, blink, gaze, look, signal } = p;
  if (state === "welcome" || state === "celebrating") return false;
  glow(p.led, state === "disconnected" ? 0 : 9, () => {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(339 + side * 42 + gaze, 117 + side * 3 + look);
      ctx.rotate(0.065);
      if (state === "sleeping") {
        stroke("M-12 0 Q0 11 12 0", ink, 4.6);
      } else if (state === "disconnected") {
        oval(
          0,
          4 * p.drop,
          11,
          Math.max(1.6, 13 * (1 - p.drop)),
          "rgba(177,255,247," + (1 - 0.65 * p.drop) + ")",
        );
      } else if (state === "error" && signal > 0.35) {
        stroke("M-10 -10 L10 10 M10 -10 L-10 10", ink, 6);
      } else if (state === "attention") {
        const s = 1 + 0.2 * signal;
        oval(0, 0, 12 * s, Math.max(1.5, 14 * blink * s), ink);
        if (blink > 0.5) oval(-3, -4, 3.8, 4, "#fff");
      } else if (state === "warning" || state === "blocked") {
        ctx.scale(side, 1);
        oval(0, 2, 9, Math.max(1.5, 10 * blink), ink);
        stroke(state === "warning" ? "M-13 -15 Q-6 -9 11 -9" : "M-12 -9 L9 -15", ink, 4);
      } else {
        oval(0, 0, 11, Math.max(1.5, 12 * blink), ink);
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(338 + gaze * 0.6, 134 + look * 0.33);
    ctx.rotate(0.06);
    if (state === "thinking") {
      for (let j = 0; j < 3; j++) oval(j * 11 - 11, -2.8 * Math.sin(t * tau - j), 3.2, 3.2, ink);
    } else if (state === "sleeping") {
      oval(0, 0, 4, 3.5 + 1.8 * Math.sin((t * tau) / 3), ink);
    } else if (state === "attention") {
      stroke("M-6 0 Q0 5 6 0", ink, 3.6);
    } else if (state === "error") {
      stroke("M-13 3 L-7 -3 L0 2 L7 -3 L13 3", ink, 3.6);
    } else if (state === "warning" || state === "blocked") {
      stroke("M-10 3 Q0 -7 10 3", ink, 3.5);
    } else if (state !== "disconnected") {
      stroke("M-8 0 H8", ink, 3.5);
    }
    ctx.restore();
  });
  return true;
}

// Paint a symbol on the cube in the gripper's local coordinate system.
function cube(p) {
  const { state, t, signal } = p;
  if (!signal || state === "sleeping") return;
  ctx.save();
  ctx.globalAlpha = signal;
  const g = ctx.createLinearGradient(0, 250, 0, 316);
  g.addColorStop(0, "#edf1ee");
  g.addColorStop(1, "#c7cecb");
  fill("M487 248 H553 V315 H487 V297 H480 V269 H487Z", g);
  ctx.translate(519, 283);
  switch (state) {
    case "attention":
      ctx.rotate(0.27 * Math.sin(t * tau * 2.7) * signal);
      fill(
        "M-20 10 C-11 0 -21 -16 -4 -19 L-4 -21 Q0 -27 4 -21 L4 -19 C21 -16 11 0 20 10 Q22 14 18 14 H-18 Q-22 14 -20 10",
        "#975207",
      );
      stroke("M-4 18 Q0 25 4 18", "#975207", 4.5);
      stroke("M-20 -17 Q-26 -13 -26 -4 M20 -17 Q26 -13 26 -4", "#da8310", 3.3);
      break;
    case "thinking":
      for (let j = 0; j < 3; j++) {
        const s = (1 + Math.sin(t * tau - j * 1.35)) / 2;
        oval(16 * j - 16, 3 - 8 * s, 4 + 2 * s, 4 + 2 * s, "#7044a5");
      }
      break;
    case "waiting":
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, tau);
      ctx.strokeStyle = "#266394";
      ctx.lineWidth = 4.5;
      ctx.stroke();
      stroke("M0 0 L-8 -7", "#266394", 4);
      ctx.rotate((t * tau) / 5);
      stroke("M0 0 V-15", "#257ab9", 4);
      oval(0, 0, 3.8, 3.8, "#143653");
      break;
    case "warning":
      fill("M-4 -21Q0 -27 4 -21L24 15Q27 21 20 21H-20Q-27 21 -24 15Z", "#ffcb2c");
      stroke("M-4 -21Q0 -27 4 -21L24 15Q27 21 20 21H-20Q-27 21 -24 15Z", "#705017", 3);
      stroke("M0 -9 V4", "#47300a", 5.5);
      oval(0, 13, 3, 3, "#47300a");
      break;
    case "blocked":
      stroke("M-11 0 V-10 C-11 -26 11 -26 11 -10 V0", "#763b1b", 6);
      fill(
        "M-18 -1 Q-18 -5 -14 -5 H14 Q18 -5 18 -1 V16 Q18 20 14 20 H-14 Q-18 20 -18 16Z",
        "#bd531c",
      );
      oval(0, 5, 4, 4, "#fff5df");
      stroke("M0 6 V12", "#fff5df", 4);
      break;
    case "error":
      oval(0, 0, 23, 23, "#c73340");
      stroke("M-9 -9 L9 9 M-9 9 L9 -9", "#fff", 6);
      break;
    case "disconnected":
      stroke(
        "M-23 -8 Q-17 -13 -12 -14 M-3 -17 Q12 -18 23 -8 M-15 1 Q-7 -5 0 -4 M9 -2 L15 1 M-7 9 Q0 4 7 9 M-20 -21 L20 20",
        "#46555b",
        4.6,
      );
      oval(0, 17, 3.4, 3.4, "#46555b");
      break;
    case "celebrating":
      oval(0, 0, 23, 23, "#018261");
      stroke("M-12 0 L-3 9 L13 -9", "#fff", 5.8);
      break;
    case "welcome":
      fill(
        "M0 19 C-10 10 -30 -4 -19 -15 Q-10 -24 0 -11 Q10 -24 19 -15 C30 -4 10 10 0 19",
        "#039876",
      );
      break;
  }
  ctx.restore();
}

function signals(p) {
  const { state, t, signal } = p;
  if (state === "thinking") {
    for (let i = 0; i < 3; i++) {
      const s = 0.68 + 0.28 * Math.sin(t * tau - i * 1.23);
      const r = (7 + i * 4) * s;
      oval(449 + i * 36, 98 - i * 24, r, r, "#9866da");
      oval(449 + i * 36 - r * 0.28, 98 - i * 24 - r * 0.32, r * 0.25, r * 0.22, "#efe5ff");
    }
  } else if (state === "sleeping") {
    for (let i = 0; i < 3; i++) {
      const u = (t / 3 + i / 3) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(u * Math.PI);
      ctx.translate(458 + 62 * u, 166 - 116 * u);
      ctx.rotate(0.2 - u * 0.5);
      ctx.scale(0.5 + u, 0.5 + u);
      stroke("M-10 -10 H10 L-10 10 H10", "#6592b1", 4.5);
      ctx.restore();
    }
  } else if (state === "welcome" || state === "attention") {
    ctx.save();
    ctx.globalAlpha = signal;
    const x = state === "welcome" ? 481 : 463,
      y = state === "welcome" ? 154 : 101;
    ctx.translate(x, y);
    const s = 0.7 + 0.3 * signal;
    ctx.scale(s, s);
    if (state === "welcome") {
      const u = Math.cos((t * tau) / 0.78);
      stroke("M29 -22 Q43 -4 35 17", "#00a987", 6);
      ctx.translate(9 + u * 5, -3);
      stroke("M38 -36 Q57 -10 47 23", "#00a987", 5);
    } else {
      ctx.rotate(0.2);
      stroke("M-1 -33 V-7 M0 6v1", "#de8814", 9);
      stroke("M20 -25 L16 -7 M13 5v1", "#de8814", 6);
    }
    ctx.restore();
  } else if (state === "celebrating") {
    const colors = ["#ffaf31", "#13cfa1", "#8b65fc", "#ff637d", "#258cf6"];
    for (let j = 0; j < 58; j++) {
      const side = j % 2 === 0 ? -1 : 1,
        b = ((j * 31) % 59) / 59,
        r = ((j * 17) % 61) / 61;
      const u = (t - 0.23 - r * 0.81) / 1.96;
      if (u <= 0 || u >= 1) continue;
      const x = 320 + side * (122 + b * 105 + (60 + r * 72) * Math.sin(u * Math.PI * 0.85));
      const y = 212 + 137 * b - (865 + 240 * r) * u + 1410 * u * u;
      if (y < 12 || y > 591 || x < 15 || x > 625) continue;
      ctx.save();
      ctx.globalAlpha =
        ease(u * 8) *
        ease((1 - u) * 5) *
        ease((y - 12) / 32) *
        ease((591 - y) / 60) *
        ease((300 - Math.abs(x - 320)) / 25);
      ctx.translate(x, y);
      ctx.rotate((j + u * 14) * side);
      ctx.fillStyle = colors[j % 5];
      if (j % 4 === 0) spark(0, 0, 13, 0, ctx.fillStyle);
      else ctx.fillRect(-3, -8, 6 * Math.cos(u * 15 + j), 16);
      ctx.restore();
    }
  }
}

function accent(p) {
  ctx.save();
  ctx.globalAlpha = 0.72 + 0.25 * p.light;
  glow(p.led, 8 * p.light, () => {
    ctx.beginPath();
    ctx.ellipse(151, 222, 21, 27, 0.02, 0, tau);
    ctx.lineWidth = 4.7;
    ctx.strokeStyle = p.led;
    ctx.stroke();
  });
  ctx.restore();
}
const dimmed = make();
function finish(p) {
  if (p.state === "disconnected") {
    const c = dimmed.getContext("2d");
    c.clearRect(0, 0, 640, 640);
    c.filter = "grayscale(" + p.drop * 92 + "%) brightness(" + (100 - 30 * p.drop) + "%)";
    c.drawImage(out, 0, 0);
    c.filter = "none";
    ctx.clearRect(0, 0, 640, 640);
    ctx.drawImage(dimmed, 0, 0);
    if (p.ping > 0.05) {
      ctx.save();
      ctx.globalAlpha = p.ping;
      stroke("M235 544 Q277 548 319 544", "#b9dee0", 4);
      ctx.restore();
    }
  }
  signals(p);
}
