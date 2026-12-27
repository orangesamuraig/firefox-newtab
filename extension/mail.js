// Unread mail in the Primary tab, from Gmail's own feed and existing sign-in.
import { $, el, fmt, time, gap, safeUrl, note } from "./common.js";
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
  const a = el("a", "mail"), d = new Date(get(n, "issued")), top = el("div");
  a.href = safeUrl(n.getElementsByTagName("link")[0]?.getAttribute("href") || "", GMAIL);
  top.append(el("b", "", get(n, "name")), el("time", "", gap(d) ? fmt(d, { month: "short", day: "numeric" }) : time(d)));
  a.append(top, el("p", "sub", get(n, "title") || "(No subject)"), el("p", "", get(n, "summary")));
  return a;
}
export async function loadMail() {
  try {
    let xml = await feed(FEEDS[0]);
    if (!xml.getElementsByTagName("entry").length) xml = await feed(FEEDS[1]);
    const rows = [...xml.getElementsByTagName("entry")].map(row);
    $("mails").replaceChildren(...(rows.length ? rows : [el("p", "none", "No unread mail in Primary.")]));
    note("mailnote", `${get(xml, "fullcount") || rows.length} unread in Primary`);
  } catch (e) { note("mailnote", "Could not load: " + e.message, true); }
}
