// Canvas planner items, read with the ELMS sign-in Firefox already has. Read-only.
import { $, el, add, ymd, fmt, time, gap, safeUrl, course, paint, note, ready } from "./common.js";
import { setDeadlines } from "./calendar.js";
const ELMS = "https://umd.instructure.com";
const TASKS = ["assignment", "quiz", "discussion_topic"];
const KINDS = { announcement: "announcement", calendar_event: "event", planner_note: "to do", wiki_page: "page", discussion_topic: "discussion" };

async function api(path) {
  const r = await fetch(ELMS + path, { credentials: "include", cache: "no-store", headers: { Accept: "application/json" } });
  const text = (await r.text()).replace(/^while\(1\);/, "");
  if (r.status === 401 || text.startsWith("<")) throw new Error("sign in to ELMS in a normal tab, then press Reload");
  if (!r.ok) throw new Error("Canvas answered " + r.status);
  return { data: JSON.parse(text), next: (r.headers.get("link") || "").match(/<([^>]+)>;\s*rel="next"/)?.[1] };
}
function read(i) {
  const p = i.plannable || {}, s = i.submissions || {};
  const name = String(i.context_name || "Canvas");
  return {
    name: p.title || p.name || "Untitled", course: name.split(/[-:]/)[0].trim(), code: course(name), due: new Date(i.plannable_date),
    task: TASKS.includes(i.plannable_type) && !(i.plannable_type === "discussion_topic" && !p.points_possible),
    kind: KINDS[i.plannable_type], points: p.points_possible, url: safeUrl(i.html_url || "", ELMS),
    state: s.excused ? "Excused" : s.missing ? "Missing" : s.graded ? "Graded" : s.submitted ? "Submitted" : s.late ? "Late" : i.planner_override?.marked_complete ? "Done" : ""
  };
}
function row(w) {
  const a = paint(el("a", "due"), w.code);
  a.href = w.url;
  const g = gap(w.due), day = { "-1": "Yesterday", 0: "Today", 1: "Tomorrow" }[g] || fmt(w.due, g > 0 && g < 7 ? { weekday: "long" } : { month: "short", day: "numeric" });
  const small = el("small");
  const extra = w.points ? `${w.points} ${w.points === 1 ? "point" : "points"}` : w.kind;
  small.append(el("i", "", w.code || w.course), extra ? ", " + extra : "");
  a.append(el("h3", "", w.name), el("span", "when", day), small, el("small", "state" + (/Missing|Late/.test(w.state) ? " bad" : w.state ? " good" : ""), w.state || time(w.due)));
  return a;
}
export async function loadCanvas() {
  await ready;
  try {
    const items = [];
    let path = `/api/v1/planner/items?per_page=75&start_date=${ymd(add(new Date(), -14))}&end_date=${ymd(add(new Date(), 28))}`;
    for (let page = 0; path && page < 4; page++) {
      const r = await api(path);
      items.push(...r.data);
      const next = r.next && new URL(r.next);
      path = next && next.origin === ELMS ? next.pathname + next.search : null;
    }
    const now = new Date(), all = items.filter(i => i.plannable_date).map(read).sort((a, b) => a.due - b.due);
    const open = all.filter(w => w.due > now);
    const past = all.filter(w => w.due <= now).reverse().sort((a, b) => (b.state === "Missing") - (a.state === "Missing"));
    const box = $("dues"), kept = box.scrollTop;
    box.replaceChildren();
    if (!open.length) box.append(el("p", "none", "Nothing coming up in the next four weeks."));
    for (const [name, list] of [["This week", open.filter(w => gap(w.due) < 7)], ["Later", open.filter(w => gap(w.due) >= 7)], ["Past two weeks", past]])
      if (list.length) box.append(el("p", "label", name), ...list.map(row));
    box.scrollTop = kept;
    note("worknote", `${open.filter(w => w.task && !w.state).length} to do`);
    setDeadlines(all.filter(w => w.task));
  } catch (e) { note("worknote", "Could not load: " + e.message, true); }
}
