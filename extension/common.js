export const $ = id => document.getElementById(id);
export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
export const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fmt = (d, o) => new Date(d).toLocaleDateString("en-US", o);
export const time = d => new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "");
// Whole days from today: 0 today, 1 tomorrow, -1 yesterday.
export const gap = d => Math.round((add(new Date(d), 0) - add(new Date(), 0)) / 864e5);
// Only follow links that stay on the site they came from.
export function safeUrl(href, origin) {
  try { const u = new URL(href, origin); return u.origin === origin ? u.href : origin; } catch { return origin; }
}
export function note(id, text, bad) {
  $(id).textContent = text;
  $(id).classList.toggle("bad", !!bad);
  $(id).title = bad ? text : "Updated " + time(new Date());
}

// One color per course, shared by the calendar and coursework and remembered.
const COLORS = ["clay", "blue", "green", "sand", "plum", "teal", "rose", "slate"];
let saved = {};
export const ready = browser.storage.local.get("colors").then(r => { saved = r.colors || {}; }, () => {});
export const course = name => (String(name || "").toUpperCase().match(/\b([A-Z]{4})\s?(\d{3}[A-Z]{0,2})\b/) || []).slice(1).join("");
export function paint(e, code) {
  if (!code) { e.style.setProperty("--c", "var(--plain)"); return e; }
  if (!saved[code]) {
    const used = Object.values(saved);
    const count = c => used.filter(u => u === c).length;
    saved[code] = COLORS.reduce((best, c) => count(c) < count(best) ? c : best);
    browser.storage.local.set({ colors: saved });
  }
  e.style.setProperty("--c", `var(--${COLORS.includes(saved[code]) ? saved[code] : "plain"})`);
  e.dataset.course = code;
  return e;
}
