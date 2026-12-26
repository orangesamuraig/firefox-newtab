import { $ } from "./common.js";
import { loadMail } from "./mail.js";
import { loadCanvas } from "./canvas.js";
import "./scene.js";
import { startCalendar, loadCalendar } from "./calendar.js";

const main = document.querySelector("main");
for (const pane of document.querySelectorAll(".pane")) {
  const expand = pane.querySelector(".expand");
  expand.onclick = () => {
    const big = pane.classList.toggle("big");
    main.classList.toggle("focus", big);
    expand.title = big ? "Shrink" : "Expand";
    expand.setAttribute("aria-label", expand.title);
    window.dispatchEvent(new Event("resize"));
  };
}
for (const [id, load, minutes] of [["calendar", loadCalendar, 5], ["gmail", loadMail, 1], ["canvas", loadCanvas, 10]]) {
  $(id).querySelector(".reload").onclick = load;
  setInterval(load, minutes * 60000);
}
startCalendar();
loadMail();
loadCanvas();
