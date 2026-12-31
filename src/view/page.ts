import "./style.css";
import type { Session } from "../app/session";
import { initial, vectors, size, type Game } from "../core/game";
const ctx = document.querySelector("canvas")!.getContext("2d")!;
import { skins, type Skin } from "../core/skins";
import type { profile } from "../ports/profile";
type RecordPort = ReturnType<typeof profile>;
let skin: Skin = skins[0];
let current = initial();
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
  function dot(
    x: number,
    y: number,
    r: number,
    color: string | CanvasGradient,
  ) {
    ctx.beginPath();
    ctx.arc((x + 0.5) * cell, (y + 0.5) * cell, r * cell, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (g.apple) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = cell * 0.8 + "px system-ui";
    ctx.fillText(
      g.food.icon,
      (g.apple[0] + 0.5) * cell,
      (g.apple[1] + 0.52) * cell,
    );
  }
  const gradient = ctx.createLinearGradient(0, 0, cell, 0);
  gradient.addColorStop(0, "#16e6e6");
  gradient.addColorStop(1, "#8545dc");
  g.snake.forEach(([x, y], i) => {
    dot(x, y, 0.49, "#113d31");
    ctx.save();
    ctx.translate(x * cell, y * cell);
    dot(
      0,
      0,
      0.42,
      skin[0] === "aurora" ? gradient : skin[2] && !i ? "#ffefd0" : skin[3],
    );
    if (i && skin[0] === "cow") dot(0.1, -0.1, 0.2, "#222");
    if (i && (skin[0] === "night" || skin[0] === "aurora")) {
      ctx.fillStyle = "white";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = cell * 0.6 + "px system-ui";
      ctx.fillText("★", cell * 0.5, cell * 0.52);
    }
    ctx.restore();
    if (!i) {
      const [a, b] = vectors[g.direction];
      for (const side of [-0.19, 0.19])
        dot(x + a * 0.14 + b * side, y + b * 0.14 + a * side, 0.085, "#113d31");
    }
  });
}
const element = (id: string) => document.getElementById(id)!;
let previous = "";
export function wardrobe(record: RecordPort) {
  const { coins, owned, equipped } = record.data;
  element("balance").textContent =
    "衣橱 · " + coins + " 币" + (record.available() ? "" : " · 仅本次有效");
  const cards = element("cards");
  for (const [id, name, cost, color] of skins) {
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
      '<span style="background:' +
      (id === "aurora" ? "linear-gradient(90deg,cyan,#8545dc)" : color) +
      '">' +
      (id === "aurora" || id === "night" ? "★" : id === "cow" ? "●" : "") +
      "</span>" +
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
  element("notice").textContent = changed
    ? "其他标签已改档，仅本次有效，请刷新"
    : available
      ? ""
      : "仅本次有效";
  element("position").textContent =
    s.phase === "HOME"
      ? ""
      : "蛇头 (" +
        g.snake[0] +
        ") 向" +
        g.direction +
        (g.apple ? " · " + g.food.name + " (" + g.apple + ")" : "");
  if (previous === s.phase) return;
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
  element(panel)
    .querySelector<HTMLButtonElement>("button:not([hidden])")!
    .focus({ preventScroll: true });
}
const initialBoard = initial();
