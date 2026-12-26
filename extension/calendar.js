// Week and day grid, laid out like Google Calendar.
import { $, el, add, ymd, fmt, time } from "./common.js";
import { parseEvents } from "./events.js";
var placed = false, H = 48, view = 'week', offset = 0, events = [], feeds = [];
const PREFIX = "https://calendar.google.com/calendar/ical/";
const HOLIDAYS = PREFIX + "en.usa%23holiday%40group.v.calendar.google.com/public/basic.ics";

function span(a, b) {
  function f(t) { var d = new Date(t), m = d.getMinutes(); return (d.getHours() % 12 || 12) + (m ? ':' + ('0' + m).slice(-2) : ''); }
  function ap(t) { return new Date(t).getHours() < 12 ? 'am' : 'pm'; }
  return f(a) + (ap(a) === ap(b) ? '' : ap(a)) + '\u2013' + f(b) + ap(b);
}
function calUrl(d) { return 'https://calendar.google.com/calendar/r/day/' + d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(); }
function range() {
  var t = add(new Date(), 0);
  if (view === 'day') return { from: add(t, offset), n: 1 };
  return { from: add(t, -t.getDay() + 7 * offset), n: 7 };
}
function on(e, d) {
  if (e.allDay) return ymd(d) >= e.start && ymd(d) < e.end;
  return e.start < add(d, 1).getTime() && e.end > d.getTime();
}

export function draw() {
  var r = range(), today = ymd(new Date()), days = [];
  for (var i = 0; i < r.n; i++) days.push(add(r.from, i));
  $('week').className = view === 'week' ? 'on' : ''; $('day').className = view === 'day' ? 'on' : '';
  $('range').textContent = r.n === 1 ? fmt(r.from, { weekday: 'long', month: 'long', day: 'numeric' })
    : fmt(r.from, { month: 'short', day: 'numeric' }) + ' to ' + fmt(days[6], { month: 'short', day: 'numeric' });
  var kept = $('scroll').scrollTop;
  var head = $('dayhead'), ad = $('allday'), grid = $('grid');
  [head, ad, grid].forEach(function (x) { x.textContent = ''; x.style.setProperty('--n', r.n); });
  head.append(el('div')); ad.append(el('div'));
  var lo = 7, hi = 20;
  days.forEach(function (d) {
    events.forEach(function (e) {
      if (e.allDay || !on(e, d)) return;
      lo = Math.min(lo, e.start < d.getTime() ? 0 : new Date(e.start).getHours());
      hi = Math.max(hi, Math.ceil((Math.min(e.end, add(d, 1).getTime()) - d.getTime()) / 36e5));
    });
  });
  hi = Math.min(hi, 24);
  days.forEach(function (d) {
    var isToday = ymd(d) === today;
    var dh = el('div', 'dh' + (isToday ? ' today' : ''), fmt(d, { weekday: 'short' }).toUpperCase()); dh.append(el('b', '', String(d.getDate()))); head.append(dh);
    var a = el('div', 'ad');
    events.filter(function (e) { return e.allDay && on(e, d); }).forEach(function (e) {
      var x = el('a', '', e.title); x.style.background = e.color; x.href = calUrl(d); a.append(x);
    });
    ad.append(a);
  });
  H = Math.max(46, ($('scroll').clientHeight - 10) / (hi - lo));
  var gutter = el('div');
  for (var h = lo; h < hi; h++) { var c = el('div', 'hr', (h % 12 || 12) + (h < 12 ? ' AM' : ' PM')); c.style.height = H + 'px'; gutter.append(c); }
  grid.append(gutter);
  days.forEach(function (d) {
    var isToday = ymd(d) === today;
    var col = el('div', 'col'); col.style.height = (hi - lo) * H + 'px'; col.style.setProperty('--h', H + 'px');
    var list = events.filter(function (e) { return !e.allDay && on(e, d); }).sort(function (a, b) { return a.start - b.start; });
    // Events that overlap share the column width.
    var group = [], ends = [], max = 0;
    function flush() {
      group.forEach(function (g) {
        var e = g.e, s = Math.max(e.start, d.getTime()), f = Math.min(e.end, add(d, 1).getTime());
        var top = ((s - d.getTime()) / 36e5 - lo) * H, w = 100 / ends.length;
        var x = el('a', 'ev' + (e.pending ? ' pending' : '')); x.href = calUrl(d);
        x.style.cssText = 'top:' + top + 'px;height:' + Math.max((f - s) / 36e5 * H - 2, 18) + 'px;left:calc(' + g.lane * w + '% + 2px);width:calc(' + w + '% - 4px)';
        x.style.setProperty('--stripe', e.stripe);
        if (!e.pending) x.style.background = e.color;
        x.title = e.title + ', ' + time(e.start) + ' to ' + time(e.end);
        x.append(el('b', '', e.title), el('span', '', span(e.start, e.end)));
        col.append(x);
      });
      group = []; ends = [];
    }
    list.forEach(function (e) {
      if (group.length && e.start >= max) flush();
      var lane = 0; while (lane < ends.length && ends[lane] > e.start) lane++;
      ends[lane] = e.end; max = Math.max(max, e.end); group.push({ e: e, lane: lane });
    });
    flush();
    if (isToday) {
      var y = ((new Date() - d) / 36e5 - lo) * H;
      if (y >= 0 && y <= (hi - lo) * H) { var n = el('div', 'now'); n.style.top = y + 'px'; col.append(n); }
    }
    grid.append(col);
  });
  if (!placed && events.length) { placed = true; $('scroll').scrollTop = (9 - lo) * H; } else $('scroll').scrollTop = kept;
}


function rebuild() {
  const r = range(), to = add(r.from, r.n);
  events = feeds.flatMap(f => parseEvents(f.text, r.from, to, f.email, f.holiday));
  draw();
}
async function text(url) {
  const r = await fetch(url, { credentials: "omit", cache: "no-store" });
  if (!r.ok) throw new Error("Google answered " + r.status);
  const t = await r.text();
  if (!t.startsWith("BEGIN:VCALENDAR")) throw new Error("that link is not a calendar feed");
  return t;
}
export async function loadCalendar() {
  const { calendarLink } = await browser.storage.local.get("calendarLink");
  $("setup").hidden = !!calendarLink;
  $("calbody").hidden = !calendarLink;
  if (!calendarLink) { $("calnote").textContent = "needs your calendar link"; return; }
  try {
    const email = decodeURIComponent(calendarLink.slice(PREFIX.length).split("/")[0]).toLowerCase();
    const mine = { text: await text(calendarLink), email };
    const days = await text(HOLIDAYS).then(t => [{ text: t, email: "", holiday: true }], () => []);
    feeds = [mine, ...days];
    rebuild();
    $("calnote").textContent = "updated " + time(new Date());
  } catch (e) { $("calnote").textContent = "Could not load: " + e.message; }
}
function change(v, o) { view = v; offset = o; rebuild(); }
export function startCalendar() {
  $("prev").onclick = () => change(view, offset - 1);
  $("next").onclick = () => change(view, offset + 1);
  $("today").onclick = () => change(view, 0);
  $("week").onclick = () => change("week", 0);
  $("day").onclick = () => change("day", 0);
  $("setup").onsubmit = async e => {
    e.preventDefault();
    const link = $("link").value.trim();
    if (!link.startsWith(PREFIX) || !link.endsWith(".ics")) { $("linkerror").textContent = "That should start with " + PREFIX + " and end in .ics"; return; }
    await browser.storage.local.set({ calendarLink: link });
    $("link").value = ""; $("linkerror").textContent = "";
    loadCalendar();
  };
  $("forget").onclick = async () => { await browser.storage.local.remove("calendarLink"); feeds = []; loadCalendar(); };
  window.addEventListener("resize", () => { if (feeds.length) draw(); });
  setInterval(() => { if (feeds.length) draw(); }, 60000);
  loadCalendar();
}
