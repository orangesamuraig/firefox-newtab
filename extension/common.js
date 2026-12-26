export const $ = id => document.getElementById(id);
export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
export const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fmt = (d, o) => new Date(d).toLocaleDateString("en-US", o);
export const time = d => new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
// Only follow links that stay on the site they came from.
export function safeUrl(href, origin) {
  try { const u = new URL(href, origin); return u.origin === origin ? u.href : origin; } catch { return origin; }
}
