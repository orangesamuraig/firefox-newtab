// Canvas planner items, read with the ELMS sign-in Firefox already has. Read-only.
import { $, el, add, ymd, fmt, time, safeUrl } from "./common.js";
const ELMS = "https://umd.instructure.com";
const PALETTE = ["#d97757", "#6a9bcc", "#9cb380", "#d4a27f", "#b39ac7", "#c2c0b6"];
const TYPES = { assignment: "Assignment", quiz: "Quiz", announcement: "Announcement", discussion_topic: "Discussion", calendar_event: "Event", planner_note: "To do", wiki_page: "Page" };

async function api(path) {
  const r = await fetch(ELMS + path, { credentials: "include", cache: "no-store", headers: { Accept: "application/json" } });
  const text = (await r.text()).replace(/^while\(1\);/, "");
  if (r.status === 401 || text.startsWith("<")) throw new Error("sign in to ELMS in a normal tab, then press Reload");
  if (!r.ok) throw new Error("Canvas answered " + r.status);
  return { data: JSON.parse(text), next: (r.headers.get("link") || "").match(/<([^>]+)>;\s*rel="next"/)?.[1] };
}
const code = name => (name || "Canvas").split(/[-:]/)[0].trim();

function row(i, color) {
  const a = el("a", "ci");
  a.href = safeUrl(i.html_url || "", ELMS);
  a.style.setProperty("--c", color);
  const p = i.plannable || {}, s = i.submissions || {};
  const mid = el("span", "cmid");
  mid.append(el("small", "", `${code(i.context_name)} ${TYPES[i.plannable_type] || "Item"}`), el("b", "", p.title || p.name || "Untitled"));
  const badge = s.excused ? "Excused" : s.missing ? "Missing" : s.graded ? "Graded" : s.submitted ? "Submitted" : s.late ? "Late" : "";
  const due = ["assignment", "quiz"].includes(i.plannable_type);
  const right = el("span", "cright");
  if (p.points_possible) right.append(el("b", "", `${p.points_possible} pts`));
  right.append(el("small", "", (due ? "Due " : "") + time(i.plannable_date)));
  a.append(mid, el("span", badge ? "badge " + badge.toLowerCase() : "", badge), right);
  return a;
}
export async function loadCanvas() {
  try {
    const now = add(new Date(), 0);
    let items = [], path = `/api/v1/planner/items?per_page=75&start_date=${ymd(add(now, -14))}&end_date=${ymd(add(now, 28))}`;
    for (let page = 0; path && page < 4; page++) {
      const r = await api(path);
      items.push(...r.data);
      const next = r.next && new URL(r.next);
      path = next && next.origin === ELMS ? next.pathname + next.search : null;
    }
    const mine = await api("/api/v1/users/self/colors").then(r => r.data.custom_colors || {}, () => ({}));
    const names = [...new Set(items.map(i => i.course_id))];
    const color = i => /^#[0-9a-f]{3,6}$/i.test(mine["course_" + i.course_id] || "") ? mine["course_" + i.course_id] : PALETTE[names.indexOf(i.course_id) % 6];
    const days = new Map([[ymd(now), []]]);
    for (const i of items.filter(i => i.plannable_date)) {
      const k = ymd(new Date(i.plannable_date));
      if (!days.has(k)) days.set(k, []);
      days.get(k).push(i);
    }
    const box = $("canvaslist"), first = !box.dataset.ready, kept = box.scrollTop;
    box.replaceChildren();
    let today;
    for (const k of [...days.keys()].sort()) {
      const [y, m, d] = k.split("-").map(Number), date = new Date(y, m - 1, d);
      const h = el("h3", "", (k === ymd(now) ? "Today, " : fmt(date, { weekday: "long" }) + ", ") + fmt(date, { month: "long", day: "numeric" }));
      if (k === ymd(now)) today = h;
      box.append(h);
      const list = days.get(k).sort((a, b) => new Date(a.plannable_date) - new Date(b.plannable_date));
      list.length ? box.append(...list.map(i => row(i, color(i)))) : box.append(el("p", "empty", "Nothing planned"));
    }
    if (![...days.keys()].some(k => k > ymd(now))) box.append(el("p", "empty", "Nothing coming up in the next 4 weeks."));
    // Open on today the first time; afterwards leave the scroll position alone.
    box.scrollTop = first ? today.offsetTop - box.offsetTop : kept;
    box.dataset.ready = "1";
    $("canvasnote").textContent = "updated " + time(new Date());
  } catch (e) { $("canvasnote").textContent = "Could not load: " + e.message; }
}
