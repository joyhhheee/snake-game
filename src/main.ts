import { bindTouch } from "./input/touch";
import { Session } from "./app/session";
import { profile, key } from "./ports/profile";
import { command } from "./input/keyboard";
import { skins } from "./core/skins";
import { silence, sound, unlock } from "./ports/audio";
import { bite, render, wardrobe } from "./view/page";

const record = profile(
  () => localStorage,
  matchMedia("(prefers-reduced-motion: reduce)").matches,
);
const session = new Session(record.best, record.save, Math.random);
const dialog = document.querySelector("dialog")!;
const cancelGesture = bindTouch(
  () => session.phase === "RUNNING",
  (d) => session.steer(d),
);
const refresh = () => {
  if (session.phase !== "RUNNING") cancelGesture();
  if (record.changed()) session.pause();
  render(session, record);
  if (session.phase === "PAUSED" || record.data.muted) silence();
  if (dialog.open && !byId("shop").hidden) wardrobe(record);
};
const start = () => session.start(performance.now());
const pause = () => {
  silence();
  session.pause();
  refresh();
};
const resume = () => session.resume(performance.now());
const home = () => session.home();
const byId = (id: string) => document.getElementById(id)!;
document.addEventListener(
  "click",
  () => {
    if (!record.data.muted) unlock();
  },
  true,
);
const preferences = ["muted", "reduceMotion"] as const;
function sync() {
  for (const key of preferences)
    byId(key).setAttribute("aria-pressed", String(record.data[key]));
  byId("saveState").textContent = record.available() ? "" : "仅本次有效";
}
for (const key of preferences)
  byId(key).onclick = () => {
    record.toggle(key);
    sync();
    refresh();
  };
for (const [id, content, title] of [
  ["closet", "shop", "衣橱"],
  ["guide", "legend", "玩法"],
  ["settings", "options", "设置"],
]) {
  byId(id).onclick = () => {
    if (session.phase !== "HOME") return;
    for (const panel of ["shop", "legend", "options"])
      byId(panel).hidden = panel !== content;
    dialog.setAttribute("aria-label", title);
    byId("balance").textContent = title;
    byId("receipt").textContent = "";
    if (content === "shop") wardrobe(record);
    sync();
    // Native modal restoration uses the focused opener, even after touch.
    byId(id).focus();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}
document.getElementById("cards")!.onclick = (e) => {
  const id = (e.target as Element).closest("button")?.id;
  const skin = skins.find((s) => s[0] === id);
  if (!skin || session.phase !== "HOME" || record.changed()) return;
  const [key, name, cost] = skin;
  if (
    !record.data.owned.includes(key) &&
    (record.data.coins < cost ||
      !confirm("花 " + cost + " 金币购买并装备" + name + "？"))
  )
    return;
  const buying = !record.data.owned.includes(key);
  record.select(skin, true);
  if (record.data.equipped === key) {
    if (buying && !record.data.muted) sound("buy");
    byId("receipt").textContent =
      "已装备" + name + "，余额 " + record.data.coins + " 币";
    dialog.querySelector("button")!.focus();
  }
  if (record.changed()) dialog.close();
  refresh();
};
document.getElementById("rescue")!.onclick = (e) => {
  const d = session.game.safe.find(
    (d) => d === (e.target as HTMLElement).dataset.direction,
  );
  if (d && !record.changed()) session.rescue(d, performance.now());
  refresh();
};
function boost() {
  if (!record.changed()) session.toggleBoost();
  refresh();
}
byId("boost").onclick = boost;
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
    if (!record.changed() || id === "leave" || id === "home") action();
    refresh();
  };
}
window.addEventListener("keydown", (e) => {
  if (
    e.code === "Space" &&
    !e.altKey &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.isComposing &&
    (session.phase === "RUNNING" || e.repeat)
  ) {
    e.preventDefault();
    if (!e.repeat) boost();
    return;
  }
  const input = command(e);
  if (!input || record.changed()) return;
  if (
    session.phase === "PAUSED" &&
    input !== "pause" &&
    session.game.safe.length
  )
    session.rescue(input, performance.now());
  else if (input === "pause" && session.phase === "PAUSED") resume();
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
    dialog.close();
    record.disable();
    pause();
  }
});
function frame(now: number) {
  const before = session.game;
  session.frame(now);
  if (before !== session.game) {
    if (session.game.coins > before.coins) {
      if (!record.data.muted) sound("eat");
      if (!record.data.reduceMotion) bite(session.game.combo);
    }
    if (session.phase === "LOST" && !record.data.muted) sound("loss");
    refresh();
  }
  requestAnimationFrame(frame);
}
refresh();
requestAnimationFrame(frame);
