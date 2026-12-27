// The next seven days, starting today, with coursework deadlines above each day.
import { $, el, add, ymd, fmt, time, course, paint, note, ready } from "./common.js";
import { parseEvents } from "./events.js";
const PREFIX = "https://calendar.google.com/calendar/ical/";
const HOLIDAYS = PREFIX + "en.usa%23holiday%40group.v.calendar.google.com/public/basic.ics";
let days = 7, offset = 0, feeds = [], events = [], deadlines = [];

const dayUrl = d => `https://calendar.google.com/calendar/r/day/${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
const first = () => add(new Date(), offset * days);
const on = (e, d) => e.allDay ? ymd(d) >= e.start && ymd(d) < e.end : e.start < add(d, 1).getTime() && e.end > d.getTime();

// Overlapping events share the width of their day.
function lanes(list) {
  const out = [];
  let group = [], ends = [], max = 0;
  const flush = () => { for (const g of group) out.push({ ...g, of: ends.length }); group = []; ends = []; max = 0; };
  for (const e of list) {
    if (group.length && e.start >= max) flush();
    let lane = 0;
    while (lane < ends.length && ends[lane] > e.start) lane++;
    ends[lane] = e.end; max = Math.max(max, e.end); group.push({ e, lane });
  }
  flush();
  return out;
}
function marks(d) {
  const box = el("div"); box.style.minWidth = 0;
  const all = [
    ...events.filter(e => e.allDay && on(e, d)).map(e => ({ name: e.title, code: course(e.title), url: dayUrl(d), tip: e.title })),
    ...deadlines.filter(w => ymd(w.due) === ymd(d)).map(w => ({ name: w.name, code: w.code, url: w.url, tip: `${w.name}, ${w.code || w.course}, due ${time(w.due)}` }))
  ];
  const shown = all.length > 3 ? all.slice(0, 2) : all;
  for (const m of shown) { const a = paint(el("a", "mark", m.name), m.code); a.href = m.url; a.title = m.tip; box.append(a); }
  if (shown.length < all.length) { const s = el("span", "mark", `${all.length - shown.length} more`); s.title = all.slice(2).map(m => m.tip).join("\n"); box.append(s); }
  return box;
}
export function draw() {
  if (!feeds.length) return;
  const now = new Date(), from = first(), list = [...Array(days)].map((_, i) => add(from, i));
  const timed = d => events.filter(e => !e.allDay && on(e, d)).sort((a, b) => a.start - b.start || b.end - a.end);
  const next = offset === 0 && events.filter(e => !e.allDay && e.start > now).sort((a, b) => a.start - b.start)[0];
  let A = 8, B = 20;
  const hour = (t, d) => (t - d) / 36e5;
  for (const d of list) for (const e of timed(d)) { A = Math.min(A, Math.floor(Math.max(0, hour(e.start, d)))); B = Math.max(B, Math.ceil(Math.min(24, hour(e.end, d)))); }
  const pct = h => (h - A) / (B - A) * 100 + "%", long = { month: "long", day: "numeric" };
  $("range").textContent = days === 1 ? fmt(from, { weekday: "long", ...long }) : `${fmt(from, long)} to ${fmt(list[days - 1], long)}`;
  $("today").hidden = offset === 0;
  $("view").textContent = days === 1 ? "Week" : "Day";
  for (const id of ["days", "marks", "grid"]) $(id).style.setProperty("--n", days);
  $("grid").style.setProperty("--hours", B - A);
  const hours = el("div", "hours");
  for (let h = Math.ceil((A + 1) / 3) * 3; h < B; h += 3) { const s = el("span", "", `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`); s.style.top = pct(h); hours.append(s); }
  $("days").replaceChildren(el("span")); $("marks").replaceChildren(el("span")); $("grid").replaceChildren(hours);
  for (const d of list) {
    const today = ymd(d) === ymd(now) ? "now-day" : "";
    const h = el("div", today, fmt(d, { weekday: "short" })); h.append(el("b", "", d.getDate())); $("days").append(h);
    $("marks").append(marks(d));
    const col = el("div", "col " + today);
    for (const { e, lane, of } of lanes(timed(d))) {
      const s = Math.max(A, hour(e.start, d)), f = Math.min(B, hour(e.end, d));
      const a = paint(el("a", "block" + (e === next ? " soon" : e.end < now ? " past" : "") + (e.pending ? " pending" : "")), course(e.title));
      a.href = dayUrl(d); a.title = `${e.title}, ${time(e.start)} to ${time(e.end)}${e.pending ? ", not answered yet" : ""}`;
      a.style.cssText += `;top:${pct(s)};height:max(26px,${(f - s) / (B - A) * 100}%);left:calc(${lane / of * 100}% + 3px);right:calc(${(of - lane - 1) / of * 100}% + 3px)`;
      a.append(el("b", "", e.title));
      if (f - s >= 1) a.append(time(e.start));
      col.append(a);
    }
    const n = now.getHours() + now.getMinutes() / 60;
    if (today && n > A && n < B) { const l = el("div", "line"); l.style.top = pct(n); col.append(l); }
    $("grid").append(col);
  }
}
function rebuild() {
  const from = first(), to = add(from, days);
  events = feeds.flatMap(f => parseEvents(f.text, from, to, f.email, f.holiday));
  draw();
}
async function text(url) {
  const r = await fetch(url, { credentials: "omit", cache: "no-store" });
  if (!r.ok) throw new Error("Google answered " + r.status);
  const t = await r.text();
  if (!t.startsWith("BEGIN:VCALENDAR")) throw new Error("that link is not a calendar feed");
  return t;
}
const stored = async () => (await browser.storage.local.get("calendarLink")).calendarLink;
function ask(open, haveLink) {
  $("setup").hidden = !open; $("calbody").hidden = open; $("keep").hidden = !haveLink; $("linkerror").textContent = "";
  if (open) $("range").textContent = "";
}
export async function loadCalendar(saved) {
  await ready;
  const link = await stored();
  // A background refresh must not close the form while a new link is being pasted.
  if (link && saved !== true && !$("setup").hidden) return;
  ask(!link, false);
  if (!link) return;
  try {
    const email = decodeURIComponent(link.slice(PREFIX.length).split("/")[0]).toLowerCase();
    const mine = { text: await text(link), email };
    const holidays = await text(HOLIDAYS).then(t => [{ text: t, email: "", holiday: true }], () => []);
    feeds = [mine, ...holidays];
    $("range").classList.remove("bad");
    rebuild();
  } catch (e) { note("range", "Could not load: " + e.message, true); }
}
export function setDeadlines(list) { deadlines = list; draw(); }
export function startCalendar() {
  const go = (d, o) => { days = d; offset = o; if (feeds.length) rebuild(); };
  $("prev").onclick = () => go(days, offset - 1);
  $("next").onclick = () => go(days, offset + 1);
  $("today").onclick = () => { go(days, 0); $("view").focus(); };
  $("view").onclick = () => go(days === 1 ? 7 : 1, 0);
  $("change").onclick = async () => { ask(true, !!await stored()); $("link").focus(); };
  $("keep").onclick = () => { ask(false); draw(); $("change").focus(); };
  $("setup").onsubmit = async e => {
    e.preventDefault();
    const link = $("link").value.trim();
    if (!link.startsWith(PREFIX) || !link.endsWith(".ics")) { $("linkerror").textContent = `The link should start with ${PREFIX} and end in .ics`; return; }
    await browser.storage.local.set({ calendarLink: link });
    $("link").value = "";
    loadCalendar(true);
  };
  setInterval(draw, 60000);
  loadCalendar();
}
