import type { Session } from "../src/app/session";
import { skins } from "../src/core/skins";
import { capacity, foods, vectors } from "../src/core/game";
import type { Button, Layout, Confirm } from "./layout";
import type { record } from "./ports";

const ink = "#194737",
  green = "#10614a",
  cream = "#fff9e9";
export function paint(
  c: CanvasRenderingContext2D,
  l: Layout,
  s: Session,
  profile: typeof record,
  confirm: Confirm,
  controls: Button[],
) {
  const { w, h, mid, top, width, board } = l;
  const { x, y, w: size } = board;
  const g = s.game,
    home = s.phase === "HOME",
    running = s.phase === "RUNNING";
  const skin = skins.find((a) => a[0] === profile.data.equipped) ?? skins[0];
  function label(
    text: string,
    a: number,
    b: number,
    font = 16,
    color = ink,
    max = width,
  ) {
    c.fillStyle = color;
    c.font = "bold " + font + "px Noto Sans CJK SC, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, a, b, max);
  }
  function disk(a: number, b: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(a, b, r, 0, Math.PI * 2);
    c.fill();
  }
  function panel(
    a: number,
    b: number,
    u: number,
    v: number,
    r: number,
    color: string,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(a + r, b);
    c.arcTo(a + u, b, a + u, b + v, r);
    c.arcTo(a + u, b + v, a, b + v, r);
    c.arcTo(a, b + v, a, b, r);
    c.arcTo(a, b, a + u, b, r);
    c.closePath();
    c.fill();
  }
  function apple(a: number, b: number, r: number, color: string) {
    disk(a - r * 0.27, b, r * 0.74, color);
    disk(a + r * 0.27, b, r * 0.74, color);
    disk(a + r * 0.28, b - r * 0.8, r * 0.24, green);
    disk(a - r * 0.42, b - r * 0.22, r * 0.16, "white");
  }
  function face(a: number, b: number, r: number) {
    disk(a, b, r, ink);
    disk(a, b, r * 0.92, skin[3]);
    for (const d of [-1, 1]) {
      disk(a + d * r * 0.4, b - r * 0.12, r * 0.27, "white");
      disk(a + d * r * 0.4 + r * 0.04, b - r * 0.1, r * 0.15, ink);
      disk(a + d * r * 0.64, b + r * 0.26, r * 0.13, "#ff987c");
    }
    c.beginPath();
    c.arc(a, b + r * 0.15, r * 0.27, 0.25, Math.PI - 0.25);
    c.lineWidth = Math.max(1, r * 0.07);
    c.strokeStyle = ink;
    c.stroke();
  }
  c.fillStyle = cream;
  c.fillRect(0, 0, w, h);
  if (!l.valid) {
    label("请竖屏打开", mid, h / 2, 16, ink, Math.max(1, width));
    return;
  }
  const stats = "最高 " + s.best + " · " + profile.data.coins + " 币";
  label(stats, mid, top + 14, 16);
  label(
    home ? "小蛇吃吃吃" : "得分 " + g.score + "   ·   长度 " + g.snake.length,
    mid,
    top + 48,
    home ? 32 : 23,
  );
  const rescue = s.phase === "PAUSED" && g.safe.length > 0 && !confirm;
  const hint = rescue
    ? "护身生效 · 选择下方方向继续"
    : !profile.available()
      ? "存档不可用 · 仅本次有效"
      : home
        ? skin[1] + "  ·  今天也要吃饱呀"
        : g.hit?.text ||
          [
            g.food.name,
            g.shield ? "护身 ×1" : "",
            g.combo > 1 ? g.combo + " 连击" : "",
            g.bomb ? "避开炸弹" : "",
          ]
            .filter(Boolean)
            .join("  ");
  label(hint, mid, top + 78, 14);
  panel(x - 3, y + 2, size + 6, size + 6, 14, "#9acba1");
  panel(x - 3, y - 3, size + 6, size + 6, 14, green);
  panel(x, y, size, size, 11, "#e4f3d9");
  const unit = size / 20;
  if (home) {
    for (const [i, j] of [
      [3, 4],
      [14, 16],
      [17, 6],
      [6, 12],
      [11, 4],
      [3, 14],
      [17, 13],
    ]) {
      disk(x + unit * i, y + unit * j, unit * 0.58, "#fffdf0");
      disk(x + unit * i, y + unit * j, unit * 0.26, "#f7c243");
    }
    for (let i = 0; i < 9; i++) {
      const a = x + unit * (3 + i * 1.22),
        b = y + unit * (12 - Math.sin(i * 0.85) * 1.5 - i * 0.36);
      disk(a, b, unit * (1.05 + i * 0.1), ink);
      disk(a, b, unit * (0.93 + i * 0.1), skin[3]);
    }
    face(x + unit * 12.8, y + unit * 8.2, unit * 3);
    apple(x + unit * 16.4, y + unit * 10.9, unit * 1.24, "#f55755");
  } else {
    c.fillStyle = "#daedce";
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 20; j++)
        if ((i + j) % 2 && !((i === 0 || i === 19) && (j === 0 || j === 19)))
          c.fillRect(x + i * unit, y + j * unit, unit, unit);
    if (g.apple)
      apple(
        x + (g.apple[0] + 0.5) * unit,
        y + (g.apple[1] + 0.5) * unit,
        unit * 0.46,
        [
          "#ee474b",
          "#c53966",
          "#399657",
          "#884ea0",
          "#e99518",
          "#f6bb22",
          "#24b2bf",
        ][foods.indexOf(g.food)],
      );
    if (g.bomb) {
      const a = x + (g.bomb.cell[0] + 0.5) * unit,
        b = y + (g.bomb.cell[1] + 0.5) * unit;
      disk(a, b, unit * 0.48, "#381b3b");
      label("!", a, b, unit * 0.8, "white");
    }
    for (let i = g.snake.length - 1; i >= 0; i--) {
      const [col, row] = g.snake[i],
        a = x + (col + 0.5) * unit,
        b = y + (row + 0.5) * unit;
      if (i) {
        disk(a, b, unit * 0.5, ink);
        disk(a, b, unit * 0.4, skin[3]);
      } else {
        const [dx, dy] = vectors[g.direction];
        disk(a, b, unit * 0.5, green);
        for (const sign of [-1, 1])
          disk(
            a + unit * (dx * 0.16 + dy * sign * 0.22),
            b + unit * (dy * 0.16 + dx * sign * 0.22),
            unit * 0.12,
            "white",
          );
      }
    }
  }
  if (!home && !running && !rescue) {
    const paused = s.phase === "PAUSED";
    const title = confirm
      ? confirm + "？"
      : paused
        ? g.safe.length
          ? "护身生效"
          : "休息一下"
        : s.phase === "WON"
          ? "填满棋盘！"
          : s.reason;
    const sub = confirm
      ? "放弃本局，已得金币保留"
      : paused
        ? g.safe.length
          ? "点选下方方向继续"
          : "准备好再出发"
        : "得分 " + g.score + " · 本局 +" + g.coins + " 币";
    const cy = y + size / 2;
    panel(x + 8, cy - 62, size - 16, 124, 20, "#fffdf6");
    label(title, mid, cy - 26, 23, ink, size - 30);
    label(sub, mid, cy + 7, 15, green, size - 28);
    label(
      paused
        ? "已暂停"
        : s.best > s.openingBest
          ? "新纪录！"
          : "最高 " + s.best,
      mid,
      cy + 37,
      15,
      "#9e441b",
      size - 30,
    );
  }
  if (home || running || confirm) {
    const line = home
      ? "在棋盘滑动转向"
      : confirm
        ? "确认后无法继续本局"
        : g.event?.name || "滑动转向 · 点按加速";
    label(line, mid, l.bottom - 87, 16);
  }
  for (const b of controls) {
    const warm = b.action === "加速" || b.action === "确认";
    const value =
      b.action === "加速"
        ? (g.lightning ? "闪电" : g.boosting ? "加速中" : "加速") +
          Math.floor((g.energy / capacity) * 100) +
          "%"
        : b.action;
    panel(b.x, b.y + 3, b.w, b.h, 16, "#a2c8a4");
    panel(
      b.x,
      b.y,
      b.w,
      b.h,
      16,
      warm ? "#ffd470" : b.primary ? green : "#e0efda",
    );
    label(
      value,
      b.x + b.w / 2,
      b.y + b.h / 2,
      17,
      warm || !b.primary ? ink : "white",
      b.w - 12,
    );
  }
}
