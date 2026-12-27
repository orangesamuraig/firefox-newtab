// A tiny pixel campsite. The sun and moon follow the real time of day in the
// Washington, DC area, and the weather follows the season. Click the sky or the fox.
import { time } from "./common.js";
let CELL = 3;
const LAT = 38.9, LON = -77.04, RAD = Math.PI / 180;
const cv = document.getElementById("scene"), g = cv.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const tall = () => H > W * 2, roof = () => tall() ? 130 : 0;
const camp = () => Math.max(0, Math.floor((W - 27) / 2));
// The narrow strip pulls the fire and fox in closer to the tent.
const tuck = () => W < 27 ? 3 : 0;
let W = 0, H = 0, tick = 0, flyers = [], hop = 0, hearts = [];

const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = c => `rgb(${c.join(",")})`;
const clamp = x => Math.max(0, Math.min(1, x));
const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

// Sunrise and sunset, accurate to a couple of minutes.
function sunTimes(day) {
  const noonUtc = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), 12);
  const n = (noonUtc - Date.UTC(day.getFullYear(), 0, 0, 12)) / 864e5;
  const b = 2 * Math.PI * (n - 81) / 365;
  const eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const dec = 23.45 * Math.sin(b) * RAD;
  const half = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(LAT * RAD) * Math.sin(dec)) / (Math.cos(LAT * RAD) * Math.cos(dec))) / RAD * 4;
  const noon = noonUtc - (LON * 4 + eq) * 60000;
  return [noon - half * 60000, noon + half * 60000];
}
function sky(now) {
  const at = n => sunTimes(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  const [rise, set] = at(0), t = now.getTime();
  const isDay = t >= rise && t < set;
  const from = isDay ? rise : t < rise ? at(-1)[1] : set, to = isDay ? set : t < rise ? rise : at(1)[0];
  const edge = Math.min(Math.abs(t - rise), Math.abs(t - set)) / 60000;
  // light: 0 at night, 1 by day. glow: strongest right at sunrise and sunset.
  const light = clamp(0.5 + (isDay ? edge : -edge) / 90);
  return { isDay, f: (t - from) / (to - from), light, glow: clamp(1 - edge / 75), next: to };
}

const FOX = ["o.....o.", "oo...oo.", "ooooooo.", "okookoo.", ".owwwo.t", ".ooooott", ".o.o.ott"];
const NAP = ["........", ".o.o....", "oooooo..", "okookootw", "wwoooootw"];
const TENT = [".....a.....", "....abA....", "....abA....", "...aabAA...", "...aabAA...", "..aaakAAA..", "..aakkkAA..", ".aaakkkAAA.", ".aakkkkkAA.", "aaakkkkkAAA"];
const INK = { o: "#d97757", w: "#f0eee6", k: "#2a2522", t: "#b85c3f", a: "#d4a27f", A: "#a87a5a", b: "#8a6248" };
const sprite = (rows, x, y) => rows.forEach((r, j) => [...r].forEach((c, i) => c !== "." && px(x + i, y + j, INK[c])));

function pine(x, base, tall, color, snow) {
  px(x, base - 2, "#4a3a30", 1, 2);
  for (let j = 0; j < tall; j++) {
    const half = Math.floor((j % 5) * 0.7 + j * 0.16);
    px(x - half, base - 2 - tall + j, color, half * 2 + 1);
    if (snow && j % 5 === 0) px(x - half, base - 2 - tall + j, snow, half * 2 + 1);
  }
}
function draw() {
  const now = new Date(), s = sky(now), month = now.getMonth(), L = s.light;
  const season = month < 2 || month === 11 ? "winter" : month < 5 ? "spring" : month < 8 ? "summer" : "autumn";
  const base = H - 5, night = 1 - L;

  let top = mix([20, 20, 28], [48, 76, 104], L), low = mix([40, 42, 60], [140, 162, 166], L);
  top = mix(top, [66, 52, 84], s.glow * 0.7); low = mix(low, [222, 130, 92], s.glow * 0.9);
  const bands = Math.max(5, Math.round(H / 14)), size = base / bands;
  for (let i = 0; i < bands; i++) {
    const c = css(mix(top, low, i / (bands - 1))), y = Math.floor(i * size);
    px(0, y, c, W, Math.ceil(size) + 1);
    // One dithered row softens each band.
    if (i) for (let x = i % 2; x < W; x += 2) px(x, y - 1, c);
  }
  for (let i = 0; i < W * H / 150; i++) {
    const shine = night * (rnd(i + 0.5) > 0.7 ? 0.5 + 0.5 * Math.sin(tick / 6 + i) : 0.75);
    if (shine > 0.05) px(rnd(i) * W, rnd(i + 99) * base * 0.8, `rgba(240,238,230,${shine * 0.8})`);
  }
  const side = Math.min(56, W * 0.24), ox = side + s.f * (W - 2 * side), oy = base - 8 - Math.sin(Math.PI * s.f) * (base - 13 - roof());
  const disc = s.isDay ? "#f3c98b" : "#e8e6dc";
  px(ox - 1, oy - 2, disc, 3, 5); px(ox - 2, oy - 1, disc, 5, 3);
  if (!s.isDay) px(ox + 1, oy - 1, "#bdbab0");
  for (let i = 0; i < Math.max(2, H * W / 2600); i++) {
    const x = (rnd(i + 7) * (W + 20) + tick * (0.02 + rnd(i) * 0.03)) % (W + 20) - 12, y = 3 + roof() + rnd(i + 40) * base * (tall() ? 0.35 : 0.4);
    const c = `rgba(240,238,230,${0.12 + L * 0.35})`;
    px(x, y, c, 9); px(x + 2, y - 1, c, 5);
  }

  const snow = season === "winter" ? css(mix([120, 126, 148], [236, 238, 236], L)) : null;
  const room = Math.min(tall() ? 30 : 34, base * 0.5);
  const far = css(mix([34, 42, 46], [92, 118, 108], L)), near = css(mix([30, 48, 42], [74, 104, 78], L));
  for (let x = 0; x < W; x++) px(x, base - 9 - Math.round(2 * Math.sin(x / 9 + 1)), far, 1, 12);
  for (let i = 0; i * 7 < W + 4; i++) if (tall() || i * 7 < camp() - 5 || i * 7 > camp() + 31) pine(i * 7 + Math.round(rnd(i) * 3), base - 2, Math.round(room * (0.62 + rnd(i + 3) * 0.3) * (0.7 + 0.4 * Math.abs(i * 14 / W - 1))), i % 2 ? far : near, snow);
  px(0, base, snow || css(mix([44, 50, 38], season === "autumn" ? [150, 116, 74] : [104, 124, 80], L)), W, H - base);
  for (let x = 0; x < W; x++) px(x, H - 1 - Math.round(rnd(x >> 2)), "#1f1e1d", 1, 2);

  // Camp: tent, fire, fox. Centred when there is room.
  const cx = camp();
  sprite(TENT, cx, base - 8);
  const fx = cx + 14 - tuck(), fy = base + 1, lit = s.light < 0.75;
  if (lit) {
    for (let r = 9; r > 2; r -= 2) { g.fillStyle = "rgba(217,119,87,.07)"; g.beginPath(); g.arc(fx + 1.5, fy, r + (tick % 3) * 0.4, 0, 7); g.fill(); }
    const k = tick % 4;
    px(fx, fy - 2, "#d97757", 3, 3); px(fx + (k < 2 ? 0 : 1), fy - 4, "#d97757", 2, 2); px(fx + 1, fy - 1 - (k % 2), "#f3c98b", 1, 2);
    if (k === 1) px(fx + 1 + (tick % 8 > 3), fy - 7 - tick % 5, "#f3c98b");
  } else for (let i = 0; i < 3; i++) px(fx + 1 + Math.sin((tick + i * 9) / 7), fy - 3 - ((tick / 3 + i * 5) % 14), "rgba(240,238,230,.3)");
  px(fx - 1, fy + 1, "#6b4a38", 5);
  const asleep = !s.isDay && !hop;
  const jump = hop ? Math.round(Math.sin(Math.PI * hop / 8) * 5) : 0;
  sprite(asleep ? NAP : FOX, cx + 18 - tuck(), base + 3 - (asleep ? NAP : FOX).length - jump + (asleep ? 0 : 0));
  if (asleep && tick % 24 < 14) px(cx + 25 - 2 * tuck() + (tick % 24 > 7), base - 6 - Math.floor(tick % 24 / 5), "rgba(240,238,230,.8)", 2);
  if (hop) hop--;

  const falling = { winter: "#f0eee6", spring: "#e6b3b3", autumn: "#d4905f" }[season];
  if (falling) for (let i = 0; i < W * H / 420; i++) {
    const y = (rnd(i + 200) * H + tick * (0.25 + rnd(i + 5) * 0.35)) % H;
    px((rnd(i + 300) * W + Math.sin(tick / 14 + i) * 2 + W) % W, y, falling);
  } else if (night > 0.4) for (let i = 0; i < W / 5; i++)
    if (Math.sin(tick / 5 + i * 2) > 0) px((rnd(i) * W + Math.sin(tick / 20 + i) * 4 + W) % W, base - 3 - rnd(i + 8) * 16, "#e3d27a");

  flyers = flyers.filter(f => f.x < W + 8 && f.y < base);
  for (const f of flyers) {
    if (f.star) { for (let i = 0; i < 6; i++) px(f.x - i, f.y - i, `rgba(255,250,235,${1 - i / 6})`); f.x += 1.6; f.y += 1.6; }
    else { const up = tick % 4 < 2; px(f.x, f.y, "#2a2522"); px(f.x - 1, f.y - (up ? 1 : 0), "#2a2522"); px(f.x + 1, f.y - (up ? 1 : 0), "#2a2522"); f.x += 0.8; f.y -= 0.15; }
  }
  hearts = hearts.filter(h => h.life-- > 0);
  for (const h of hearts) { const y = h.y - (12 - h.life) * 0.6; px(h.x, y, "#e8705f"); px(h.x + 2, y, "#e8705f"); px(h.x, y + 1, "#e8705f", 3); px(h.x + 1, y + 2, "#e8705f"); }
  cv.title = `${s.isDay ? "Sunset" : "Sunrise"} at ${time(s.next)}`;
}
function fit() {
  CELL = cv.clientHeight > cv.clientWidth * 2 ? 2 : 3;
  W = Math.floor(cv.clientWidth / CELL); H = Math.floor(cv.clientHeight / CELL);
  if (W < 1 || H < 1) return;
  cv.width = W; cv.height = H;
  draw();
}
cv.onclick = e => {
  const x = e.offsetX / CELL, y = e.offsetY / CELL, cx = camp();
  if (x > cx + 16 - tuck() && y > H - 18) { hop = 8; hearts.push({ x: cx + 20, y: H - 18, life: 12 }); }
  else flyers.push(sky(new Date()).isDay ? { x: -2, y: Math.min(y, H - 24) } : { star: true, x: 0, y: Math.max(2, y - x) });
  if (calm) { flyers = []; draw(); }
};
new ResizeObserver(fit).observe(cv);
setInterval(() => { if (W && H && !document.hidden && (!calm || !(tick % 480))) draw(); tick++; }, 125);

