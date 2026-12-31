import "./style.css";
import type { Session } from "../app/session";
import { initial, vectors, size, type Game } from "../core/game";
const ctx = document.querySelector("canvas")!.getContext("2d")!;
let current = initial();
new ResizeObserver(resize).observe(ctx.canvas);
function resize() {
  const side = Math.round(ctx.canvas.getBoundingClientRect().width * Math.min(devicePixelRatio, 3));
  if (side && side !== ctx.canvas.width) {
    ctx.canvas.width = ctx.canvas.height = side;
    draw(current);
  }
}
function watchDensity() {
  resize();
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", watchDensity, { once: true });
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
  function dot(x: number, y: number, r: number, color: string) {
    ctx.beginPath();
    ctx.arc((x + 0.5) * cell, (y + 0.5) * cell, r * cell, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (g.apple) dot(...g.apple, 0.38, "#d23b27");
  g.snake.forEach(([x, y], i) => {
    dot(x, y, 0.49, "#113d31");
    dot(x, y, 0.42, i ? "#7fe1af" : "#39c38d");
    if (!i) {
      const [a, b] = vectors[g.direction];
      for (const side of [-0.19, 0.19])
        dot(x + a * 0.14 + b * side, y + b * 0.14 + a * side, 0.085, "#113d31");
    }
  });
}
const element = (id: string) => document.getElementById(id)!;
let previous = "";
export function render(s: Session, available: boolean, changed: boolean) {
  const g = s.game;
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
        (g.apple ? " · 苹果 (" + g.apple + ")" : "");
  if (previous === s.phase) return;
  previous = s.phase;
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
  element(panel).querySelector("button")!.focus({ preventScroll: true });
}
const initialBoard = initial();
