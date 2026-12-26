// Unread mail in the Primary tab, from Gmail's own feed and existing sign-in.
import { $, el, fmt, time, safeUrl } from "./common.js";
const GMAIL = "https://mail.google.com";
// First: Primary messages still in the inbox. Second: the older Primary label.
const FEEDS = ["%5Esq_ig_i_personal", "%5Esmartlabel_personal"];

async function feed(label) {
  const r = await fetch(`${GMAIL}/mail/u/0/feed/atom/${label}`, { credentials: "include", cache: "no-store" });
  const signIn = "sign in to Gmail in a normal tab, then press Reload";
  if (!r.ok) throw new Error(r.status === 401 ? signIn : `Gmail answered ${r.status}`);
  const xml = new DOMParser().parseFromString(await r.text(), "text/xml");
  if (xml.documentElement?.localName !== "feed") throw new Error(signIn);
  return xml;
}
const get = (n, tag) => n.getElementsByTagName(tag)[0]?.textContent.trim() || "";

function row(n) {
  const a = el("a", "m");
  a.href = safeUrl(n.getElementsByTagName("link")[0]?.getAttribute("href") || "", GMAIL);
  const d = new Date(get(n, "issued"));
  const today = d.toDateString() === new Date().toDateString();
  const top = el("div");
  top.append(el("b", "", get(n, "name")), el("time", "", today ? time(d) : fmt(d, { month: "short", day: "numeric" })));
  a.append(top, el("strong", "", get(n, "title") || "(No subject)"), el("p", "", get(n, "summary")));
  return a;
}
export async function loadMail() {
  try {
    let xml = await feed(FEEDS[0]);
    if (!xml.getElementsByTagName("entry").length) xml = await feed(FEEDS[1]);
    const rows = [...xml.getElementsByTagName("entry")].map(row);
    $("mail").replaceChildren(...(rows.length ? rows : [el("p", "empty", "No unread mail in Primary.")]));
    $("mailnote").textContent = `${get(xml, "fullcount") || rows.length} unread in Primary, updated ${time(new Date())}`;
  } catch (e) { $("mailnote").textContent = "Could not load: " + e.message; }
}
