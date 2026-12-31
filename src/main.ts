import { bindTouch } from "./input/touch";
import { Session } from "./app/session";
import { profile, key } from "./ports/profile";
import { command } from "./input/keyboard";
import { render } from "./view/page";

const record = profile(() => localStorage);
const session = new Session(record.best, record.save, Math.random);
let changed = false;
const cancelGesture = bindTouch(() => session.phase === "RUNNING", d => session.steer(d));
const refresh = () => {
  if (session.phase !== "RUNNING") cancelGesture();
  render(session, record.available(), changed);
};
const start = () => session.start(performance.now());
const pause = () => {
  session.pause();
  refresh();
};
const resume = () => session.resume(performance.now());
const home = () => session.home();
const actions = {
  start,
  pause,
  resume,
  home,
  again: start,
  restart() {
    if (confirm("放弃本局并重新开始？")) start();
  },
  leave() {
    if (confirm("放弃本局并返回首页？")) home();
  },
};
for (const [id, action] of Object.entries(actions)) {
  document.getElementById(id)!.onclick = () => {
    action();
    refresh();
  };
}
window.addEventListener("keydown", (e) => {
  const input = command(e);
  if (!input) return;
  if (input === "pause" && session.phase === "PAUSED") resume();
  else if (session.phase !== "RUNNING") return;
  else if (input === "pause") session.pause();
  else session.steer(input);
  e.preventDefault();
  refresh();
});
window.addEventListener("blur", pause);
window.addEventListener("pagehide", pause);
document.addEventListener("freeze", pause);
screen.orientation?.addEventListener("change", pause);
matchMedia("(orientation: portrait)").addEventListener("change", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) {
    changed = true;
    record.disable();
    pause();
  }
});
function frame(now: number) {
  const before = session.game;
  session.frame(now);
  if (before !== session.game) refresh();
  requestAnimationFrame(frame);
}
refresh();
requestAnimationFrame(frame);
