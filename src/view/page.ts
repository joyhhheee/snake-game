import "./style.css";
import { fruit, snake } from "./art";
import { foods } from "../core/game";

import type { Session } from "../app/session";
import { initial, size, type Game } from "../core/game";
const ctx = document.querySelector("canvas")!.getContext("2d")!;
import { skins, type Skin } from "../core/skins";
import type { profile } from "../ports/profile";
type RecordPort = ReturnType<typeof profile>;
const looks = skins.map(snake);
let skin: Skin = skins[0];
const initialBoard = initial();
let current = initialBoard;
new ResizeObserver(resize).observe(ctx.canvas);
function resize() {
  const side = Math.round(
    ctx.canvas.getBoundingClientRect().width * Math.min(devicePixelRatio, 3),
  );
  if (side && side !== ctx.canvas.width) {
    ctx.canvas.width = ctx.canvas.height = side;
    draw(current);
  }
}
function watchDensity() {
  resize();
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener(
    "change",
    watchDensity,
    { once: true },
  );
}
watchDensity();
function draw(g: Game) {
  current = g;
  const cell = ctx.canvas.width / size;
  for (let i = 0; i < size * size; i++) {
    const row = Math.floor(i / size);
    ctx.fillStyle = (row + i) % 2 ? "#e3efd9" : "#eff7e7";
    ctx.fillRect((i % size) * cell, row * cell, cell, cell);
  }
  const look = looks[skins.indexOf(skin)];
  if (g === initialBoard) {
    // Oversized cover art uses the equipped skin without changing the first turn.
    ctx.save();
    ctx.scale(cell, cell);
    ctx.shadowColor = "#215b4536";
    ctx.shadowOffsetY = cell * 0.18;
    const curve = [
      [4, 12],
      [6, 13],
      [8, 12],
      [9, 10],
      [10, 8],
      [12, 7],
    ];
    curve.forEach(([x, y], i) => {
      const r = 1 + i * 0.07;
      ctx.drawImage(look.body, x - r, y - r, r * 2, r * 2);
    });
    ctx.drawImage(look.右, 12.1, 5.4, 3.9, 3.9);
    const treats = [
      [17.4, 7.2],
      [4, 5],
      [15, 15],
      [7, 17],
      [9, 3],
      [12, 12],
    ];
    treats.forEach(([x, y], i) => ctx.drawImage(fruit[i], x - 1, y - 1, 2, 2));
    ctx.restore();
    return;
  }
  if (g.apple)
    ctx.drawImage(
      fruit[foods.indexOf(g.food)],
      g.apple[0] * cell,
      g.apple[1] * cell,
      cell,
      cell,
    );
  g.snake.forEach(([x, y], i) =>
    ctx.drawImage(
      i ? look.body : look[g.direction],
      x * cell,
      y * cell,
      cell,
      cell,
    ),
  );
}
const element = (id: string) => document.getElementById(id)!;
const notes = [
  "稳定补给",
  "下次连击窗口 6 秒",
  "减速 4 秒",
  "基础分翻倍 5 秒",
  "高额金币",
  "护身一次，最多一次",
];
foods.forEach(({ name, points, coins }, i) => {
  const row = document.createElement("p");
  row.innerHTML =
    '<img alt="" src="' +
    fruit[i].toDataURL() +
    '"><span>' +
    name +
    " · " +
    points +
    " 分 · " +
    coins +
    " 币<br>" +
    notes[i] +
    "</span>";
  element("legend").append(row);
});
let previous = "";
let eventName = "";
export function bite(combo: number) {
  element("score").animate?.(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.06)" },
      { transform: "scale(1)" },
    ],
    220,
  );
  if (combo < 2) return;
  const label = document.createElement("b");
  label.className = "float";
  label.ariaHidden = "true";
  label.textContent = combo + " 连击！";
  document.body.append(label);
  setTimeout(() => label.remove(), 660);
}
export function celebrate() {
  for (let i = 0; i < 28; i++) {
    const bit = document.createElement("i");
    bit.className = "paper";
    bit.style.left = ((i * 37) % 98) + "%";
    bit.style.background = ["#359776", "#fc9076", "#ffc14a", "#9972de"][i % 4];
    bit.style.animationDelay = i * 17 + "ms";
    document.body.append(bit);
    setTimeout(() => bit.remove(), 2100);
  }
}
export function wardrobe(record: RecordPort) {
  const { coins, owned, equipped } = record.data;
  element("balance").textContent =
    "衣橱 · " + coins + " 币" + (record.available() ? "" : " · 仅本次有效");
  const cards = element("cards");
  for (const [id, name, cost] of skins) {
    let button = document.getElementById(id) as HTMLButtonElement | null;
    if (!button) {
      button = document.createElement("button");
      button.id = id;
      cards.append(button);
    }
    const have = owned.includes(id);
    button.disabled =
      record.changed() || id === equipped || (!have && coins < cost);
    button.innerHTML =
      '<img alt="" src="' +
      looks[skins.findIndex((x) => x[0] === id)].body.toDataURL() +
      '">' +
      name +
      " · " +
      cost +
      " 币 · " +
      (id === equipped
        ? "已装备"
        : have
          ? "装备"
          : coins < cost
            ? "差 " + (cost - coins) + " 币"
            : "购买");
  }
}
export function render(s: Session, record: RecordPort) {
  const available = record.available(),
    changed = record.changed();
  skin = skins.find((x) => x[0] === record.data.equipped)!;
  element("closet").textContent = "衣橱 · " + skin[1];
  element("wallet").textContent = record.data.coins + " 币";
  for (const id of ["start", "closet", "resume", "restart"])
    (element(id) as HTMLButtonElement).disabled = changed;

  const g = s.game;
  const time = (end: number) => Math.ceil((end - g.elapsed) / 100) / 10 + "秒";
  element("round").textContent = "本局 +" + g.coins + " 币";
  element("effects").textContent =
    s.phase === "HOME"
      ? ""
      : [
          g.combo
            ? "连击 " +
              g.combo +
              " +" +
              Math.min(20, (g.combo - 1) * 5) +
              " / 上限20 " +
              time(g.until)
            : "",
          g.slow ? "减速 " + time(g.slow) : "",
          g.double ? "双倍 " + time(g.double) : "",
          g.shield ? "护身×1" : "",
        ]
          .filter(Boolean)
          .join(" · ");
  element("banner").textContent =
    s.phase !== "HOME" && g.event
      ? g.event.name + " " + time(g.event.until)
      : "";
  draw(s.phase === "HOME" ? initialBoard : g);
  element("best").textContent = String(s.best);
  element("score").textContent =
    s.phase === "HOME" ? "" : "得分 " + g.score + " · 长度 " + g.snake.length;
  const notice = changed
    ? "其他标签已改档，仅本次有效，请刷新"
    : available
      ? ""
      : "仅本次有效";
  if (element("notice").textContent !== notice)
    element("notice").textContent = notice;
  ctx.canvas.setAttribute(
    "aria-label",
    s.phase === "HOME"
      ? skin[1] + "与六种食物"
      : "20 × 20 棋盘，左上角为 (0,0)",
  );
  element("position").textContent =
    s.phase === "HOME"
      ? ""
      : "蛇头 (" +
        g.snake[0] +
        ") 向" +
        g.direction +
        (g.apple ? " · " + g.food.name + " (" + g.apple + ")" : "");
  const event = g.event?.name ?? "";
  if (previous === s.phase) {
    if (event !== eventName) element("live").textContent = event || "事件结束";
    eventName = event;
    return;
  }
  eventName = event;
  document.querySelectorAll(".paper,.float").forEach((el) => el.remove());
  if (s.phase === "WON" && !record.data.reduceMotion) celebrate();

  previous = s.phase;
  element("resume").hidden = !!g.safe.length;
  element("rescue").textContent = g.safe.length ? "护身已消耗，选方向继续" : "";
  for (const d of g.safe) {
    const btn = document.createElement("button");
    btn.dataset.direction = d;
    btn.textContent = "向" + d;
    element("rescue").append(btn);
  }

  ctx.canvas.style.touchAction = s.phase === "RUNNING" ? "none" : "auto";
  document.querySelector<HTMLElement>(".pad")!.hidden = s.phase !== "RUNNING";
  const panel = s.phase === "WON" || s.phase === "LOST" ? "end" : s.phase;
  document
    .querySelectorAll("section")
    .forEach((el) => (el.hidden = el.id !== panel));
  element("reason").textContent =
    s.reason +
    (s.phase === "WON" ? "，胜利！" : "") +
    (g.score > s.openingBest ? " · 新纪录" : "");
  element("live").textContent =
    panel === "end"
      ? element("reason").textContent + "，得分 " + g.score
      : s.phase === "PAUSED"
        ? "已暂停"
        : s.phase === "RUNNING"
          ? "游戏中 " + event
          : "首页";
  element(panel)
    .querySelector<HTMLButtonElement>("button:not([hidden]):enabled")
    ?.focus();
}
