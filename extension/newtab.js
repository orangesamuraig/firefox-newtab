import { $ } from "./common.js";
import { loadMail } from "./mail.js";
import { loadCanvas } from "./canvas.js";
import { startCalendar, loadCalendar } from "./calendar.js";
import "./scene.js";

const main = $("main");
for (const [id, load, minutes] of [["week", loadCalendar, 5], ["work", loadCanvas, 10], ["inbox", loadMail, 1]]) {
  const pane = $(id), expand = pane.querySelector(".expand"), label = expand.title;
  pane.querySelector(".reload").onclick = load;
  setInterval(load, minutes * 60000);
  expand.onclick = () => {
    const big = pane.classList.toggle("big");
    main.classList.toggle("one", big);
    expand.title = big ? "Show all" : label;
    expand.setAttribute("aria-label", expand.title);
  };
}
// Point at a class or assignment to see everything else for that course.
function light(e) {
  const code = e?.target.closest?.("[data-course]")?.dataset.course;
  main.classList.toggle("lit", !!code);
  for (const x of main.querySelectorAll("[data-course]")) x.classList.toggle("same", x.dataset.course === code);
}
for (const t of ["pointerover", "focusin"]) main.addEventListener(t, light);
for (const t of ["pointerleave", "focusout"]) main.addEventListener(t, () => light());

startCalendar();
loadMail();
loadCanvas();
