import { Session } from "../src/app/session";
import { reward, type Reward } from "./feedback";
import { sound, record, stop } from "./ports";
import { buttons, type Layout, type Confirm, type Action } from "./layout";
import { gestures } from "./touch";
import { lifecycle } from "./lifecycle";
import { paint } from "./paint";

import {menu,navigate} from "./menu"
const session = new Session(record.best, record.save, Math.random);
function playing() {
  return session.phase === "RUNNING";
}
const canvas = wx.createCanvas();
const ctx = canvas.getContext("2d");
let box: Layout;
let confirm: Confirm = null;
let receipt: Reward | undefined;
function draw() {
  paint(
    ctx,
    box,
    session,
    record,
    confirm,
    buttons(box, session, confirm,menu),
    receipt,menu,
  );
}
function suspend() {
  cancel();
  confirm = null;
  menu.pending=null;
  session.pause();
  stop();
}
function activate(action: Action) {
  if (
    action === "开始游戏" ||
    action === "再来一局" ||
    action === "确认" ||
    action === "返回首页"
  ) {
    receipt = undefined;
    stop();
  }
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
    case "上":case "下":case "左":case "右":session.rescue(action,Date.now());break
    default:if(session.phase==="HOME")navigate(action);
  }
  draw();
}
const cancel = gestures(
  () => ({
    buttons: visible() ? buttons(box, session, confirm,menu) : [],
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
      const gain = reward(before, session.game);
      if (session.game.hit && session.game.hit !== before.hit)
        receipt = undefined;
      if (gain) {
        receipt = gain;
        sound("bite");
      }
      if (!playing()) {
        cancel();
        if (session.reason && session.reason !== "填满棋盘") {
          stop();
          sound("loss");
        } else if (!session.reason) stop();
      }
      draw();
    }
  },
);
