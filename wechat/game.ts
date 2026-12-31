import { Session } from "../src/app/session";
import { swipe } from "../src/input/touch";
import { record, bite, stop } from "./ports";

const session = new Session(record.best, record.save, Math.random);
const canvas = wx.createCanvas();
const c: CanvasRenderingContext2D = canvas.getContext("2d");
let hidden = false;
let finger: WechatMinigame.Touch | undefined;

function layout() {
  const {
    windowWidth: w,
    windowHeight: h,
    safeArea: s,
    pixelRatio,
  } = wx.getWindowInfo();
  const ratio = Math.min(3, pixelRatio);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  c.scale(ratio, ratio);
  const left = (s?.left ?? 0) + 10,
    right = Math.min(w, s?.right ?? w) - 10;
  const top =
    Math.max(s?.top ?? 0, wx.getMenuButtonBoundingClientRect?.()?.bottom ?? 0) +
    12;
  const bottom = Math.min(h, s?.bottom ?? h) - 12;
  const size = Math.max(0, Math.min(right - left, bottom - top - 126));
  return {
    w,
    h,
    size,
    x: (left + right - size) / 2,
    y: top + 64,
    left,
    right,
    bar: bottom - 50,
  };
}
let box = layout();
function draw() {
  const { w, h, size, x, y, left, right, bar } = box;
  const g = session.game,
    phase = session.phase;
  const mid = (left + right) / 2;
  const rect = (
    color: string,
    a: number,
    b: number,
    width: number,
    height: number,
  ) => {
    c.fillStyle = color;
    c.fillRect(a, b, width, height);
  };
  function label(text: string, a: number, b: number, color = "#153c31") {
    c.fillStyle = color;
    c.font = "16px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, a, b);
  }
  rect("#fff8e8", 0, 0, w, h);
  if (size < 120) {
    label("请竖屏打开", mid, h / 2);
    return;
  }
  label(
    "小蛇吃吃吃 · " +
      g.score +
      " 分 · 最高 " +
      session.best +
      " · " +
      record.data.coins +
      " 币",
    mid,
    y - 44,
  );
  label(
    !record.available()
      ? "仅本次有效"
      : phase === "HOME"
        ? "滑动转向 · 避开炸弹"
        : phase === "PAUSED"
          ? g.safe.length
            ? "护身 · 滑向安全方向 " + g.safe.join("")
            : "已暂停"
          : session.reason ||
            g.hit?.text ||
            g.food.name + (g.bomb ? " · 避开炸弹" : ""),
    mid,
    y - 17,
  );
  rect("#e1efd9", x, y, size, size);
  const unit = size / 20;
  function tile(cell: readonly number[], color: string) {
    rect(
      color,
      x + cell[0] * unit + 0.5,
      y + cell[1] * unit + 0.5,
      unit - 1,
      unit - 1,
    );
  }
  g.snake.forEach((cell, i) => tile(cell, i ? "#62b78d" : "#105940"));
  if (g.apple) tile(g.apple, g.food.name === "闪电果" ? "#df9200" : "#de435a");
  if (g.bomb) tile(g.bomb.cell, "#302340");
  rect("#146249", left, bar, right - left, 50);
  if (phase === "RUNNING") {
    rect("#ffdf87", mid + 4, bar, right - mid - 4, 50);
    rect("#fff8e8", mid - 4, bar, 8, 50);
    label("暂停", (left + mid) / 2, bar + 25, "white");
    label(
      (g.lightning ? "闪电" : g.boosting ? "加速中" : "加速") +
        Math.floor(g.energy / 30) +
        "%",
      (mid + right) / 2,
      bar + 25,
    );
  } else
    label(
      phase === "HOME"
        ? "开始游戏"
        : phase === "PAUSED"
          ? g.safe.length
            ? "滑动选择方向"
            : "继续"
          : "再来一局",
      mid,
      bar + 25,
      "white",
    );
}

wx.onTouchStart((e) => {
  finger = !hidden && e.touches.length === 1 ? e.touches[0] : undefined;
});
wx.onTouchCancel(() => {
  finger = undefined;
});
wx.onTouchEnd((e) => {
  const a = finger,
    b = e.changedTouches[0];
  finger = undefined;
  if (
    hidden ||
    !a ||
    !b ||
    a.identifier !== b.identifier ||
    e.touches.length ||
    box.size < 120
  )
    return;
  const dx = b.clientX - a.clientX,
    dy = b.clientY - a.clientY;
  const d = swipe(dx, dy);
  const { x, y, size, left, right, bar } = box;
  if (
    d &&
    a.clientX >= x &&
    a.clientX <= x + size &&
    a.clientY >= y &&
    a.clientY <= y + size
  ) {
    if (session.phase === "PAUSED") session.rescue(d, Date.now());
    else session.steer(d);
  } else if (
    Math.hypot(dx, dy) < 12 &&
    [a, b].every(
      (p) =>
        p.clientY >= bar &&
        p.clientY <= bar + 50 &&
        p.clientX >= left &&
        p.clientX <= right,
    )
  ) {
    if (session.phase === "RUNNING") {
      const mid = (left + right) / 2;
      if (Math.max(a.clientX, b.clientX) <= mid - 4) {
        session.pause();
        stop();
      } else if (Math.min(a.clientX, b.clientX) >= mid + 4)
        session.toggleBoost();
    } else if (session.phase === "PAUSED") session.resume(Date.now());
    else session.start(Date.now());
  }
  draw();
});
function suspend() {
  finger = undefined;
  session.pause();
  stop();
}
wx.onHide(() => {
  hidden = true;
  suspend();
});
wx.onShow(() => {
  hidden = false;
  box = layout();
  draw();
});
wx.onWindowResize(() => {
  suspend();
  box = layout();
  draw();
});
function frame() {
  if (!hidden && session.phase === "RUNNING") {
    const before = session.game;
    session.frame(Date.now());
    if (before !== session.game) {
      if (session.game.coins > before.coins) bite();
      draw();
    }
  }
  requestAnimationFrame(frame);
}
draw();
requestAnimationFrame(frame);
