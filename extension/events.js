// Turns an iCalendar feed into a flat list of events between two dates.
import ICAL from "./ical.js";
import { ymd } from "./common.js";
const CLAY = "#d97757", BLUE = "#6a9bcc", GREEN = "#9cb380";

export function parseEvents(text, from, to, email, holiday) {
  const cal = new ICAL.Component(ICAL.parse(text));
  for (const z of cal.getAllSubcomponents("vtimezone")) ICAL.TimezoneService.register(z);
  const all = cal.getAllSubcomponents("vevent"), out = [];
  const main = all.filter(c => !c.hasProperty("recurrence-id"));
  const changed = all.filter(c => c.hasProperty("recurrence-id"));
  function push(ev, start, end, repeats) {
    const c = ev.component;
    if (c.getFirstPropertyValue("status") === "CANCELLED") return;
    const me = c.getAllProperties("attendee").find(a => String(a.getFirstValue()).toLowerCase() === "mailto:" + email);
    const reply = me && me.getParameter("partstat");
    if (reply === "DECLINED") return;
    const allDay = start.isDate, s = start.toJSDate(), e = end.toJSDate();
    if (e <= from || s >= to) return;
    out.push({
      title: ev.summary || "(No title)", allDay,
      start: allDay ? ymd(s) : s.getTime(), end: allDay ? ymd(e) : e.getTime(),
      color: holiday ? GREEN : repeats ? CLAY : BLUE, stripe: holiday ? GREEN : BLUE,
      pending: reply === "NEEDS-ACTION"
    });
  }
  for (const c of main) {
    const uid = c.getFirstPropertyValue("uid");
    const ev = new ICAL.Event(c, { exceptions: changed.filter(x => x.getFirstPropertyValue("uid") === uid) });
    if (!ev.startDate) continue;
    if (!ev.isRecurring()) { push(ev, ev.startDate, ev.endDate, false); continue; }
    const it = ev.iterator();
    for (let n = 0, next; n < 5000 && (next = it.next()); n++) {
      if (next.toJSDate() >= to) break;
      const o = ev.getOccurrenceDetails(next);
      push(o.item, o.startDate, o.endDate, true);
    }
  }
  return out;
}
