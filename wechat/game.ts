import { Session } from "../src/app/session";
import { bite, record, stop } from "./ports";
import { buttons, type Layout, type Confirm, type Action } from "./layout";
import { gestures } from "./touch";
import { lifecycle } from "./lifecycle";
import { paint } from "./paint";

const session = new Session(record.best, record.save, Math.random);
function playing() {
  return session.phase === "RUNNING";
}
const canvas = wx.createCanvas();
const ctx = canvas.getContext("2d");
let box: Layout;
let confirm: Confirm = null;
function draw() {
  paint(ctx, box, session, record, confirm, buttons(box, session, confirm));
}
function suspend() {
  cancel();
  confirm = null;
  session.pause();
  stop();
}
function activate(action: Action) {
  switch (action) {
    case "暂停":
      suspend();
      break;
    case "继续":
      session.resume(Date.now());
      break;
    case "开始游戏":
    case "再来一局":
      session.start(Date.now());
      break;
    case "加速":
      session.toggleBoost();
      break;
    case "重新开始":
    case "返回首页":
      if (session.phase === "PAUSED") confirm = action;
      else session.home();
      break;
    case "取消":
      confirm = null;
      break;
    case "确认":
      if (confirm === "重新开始") session.start(Date.now());
      if (confirm === "返回首页") session.home();
      confirm = null;
      break;
    default:
      session.rescue(action, Date.now());
  }
  draw();
}
const cancel = gestures(
  () => ({
    buttons: visible() ? buttons(box, session, confirm) : [],
    board:
      visible() &&
      box.valid &&
      !confirm &&
      (session.phase === "RUNNING" ||
        (session.game.safe.length && session.phase === "PAUSED"))
        ? box.board
        : null,
  }),
  activate,
  (d) => {
    if (session.phase === "PAUSED") activate(d);
    else session.steer(d);
  },
);
const visible: () => boolean = lifecycle(
  canvas,
  ctx,
  suspend,
  (next) => {
    cancel();
    box = next;
    draw();
  },
  () => {
    if (session.phase !== "RUNNING") return;
    const before = session.game;
    session.frame(Date.now());
    if (before !== session.game) {
      if (session.game.coins > before.coins) bite();
      if (!playing()) {
        cancel();
        stop();
      }
      draw();
    }
  },
);
