import type { Session } from "../src/app/session";
import { skins } from "../src/core/skins";
import { capacity, vectors } from "../src/core/game";
import type { Button, Layout, Confirm } from "./layout";
import type { record } from "./ports";

import { treat } from "./treats";
import { status, type Reward } from "./feedback";
import type {Menu} from "./menu"
import {paintMenu} from "./menuPaint"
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
  receipt?: Reward,menu?:Menu,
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
  function segment(a: number, b: number, r: number, index: number,skinColor=skin) {
    disk(a, b, r, ink);
    const color =
      skinColor[0] === "aurora"
        ? ["#5cdeed", "#8ee6bb", "#b9a6f7"][index % 3]
        : skinColor[3];
    disk(a, b, r * 0.83, color);
    if (skinColor[0] === "cow") disk(a + r * 0.26, b - r * 0.23, r * 0.4, "#373744");
    if (skinColor[0] === "night") disk(a, b, r * 0.22, "#fff3a2");
    if (skinColor[0] === "berry")
      disk(a - r * 0.23, b - r * 0.23, r * 0.19, "#d9e0ff");
  }
  function face(a: number, b: number, r: number,skinColor=skin) {
    disk(a, b, r, ink);
    disk(a, b, r * 0.92, skinColor[3]);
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
    h < w
      ? label("请竖屏打开", mid, h / 2, 16, ink, Math.max(1, width))
      : label("请扩大游戏窗口", mid, h / 2, 16, ink, Math.max(1, width));
    return;
  }
  if(home&&menu?.page){
 paintMenu(c,l,menu,profile,controls,{label,panel,preview:(look,a,b,r)=>{
 for(let i=0;i<4;i++)segment(a+(i-3)*r*.95,b+Math.sin(i*1.6)*r*.22,r*.68,i,look)
 face(a+r*1.38,b,r,look)
 }})
 return
 }
 const details = status(g);
  const motion = !profile.data.reduceMotion;
  const stats = "最高 " + s.best + " · " + profile.data.coins + " 币";
  label(
    !home && !profile.available() ? "仅本次有效 · " + stats : stats,
    mid,
    top + 14,
    16,
  );
  label(
    home ? "小蛇吃吃吃" : "得分 " + g.score + "   ·   长度 " + g.snake.length,
    mid,
    top + 48,
    home ? 32 : 23,
  );
  const rescue = s.phase === "PAUSED" && g.safe.length > 0 && !confirm;
  const hint = rescue
    ? "护身生效 · 选择下方方向继续"
    : home
      ? !profile.available()
        ? "存档不可用 · 仅本次有效"
        : skin[1] + "  ·  在棋盘滑动转向"
      : details.headline;
  label(hint, mid, top + 78, 14);
  panel(x - 3, y + 2, size + 6, size + 6, 14, "#9acba1");
  panel(x - 3, y - 3, size + 6, size + 6, 14, green);
  panel(x, y, size, size, 11, "#e4f3d9");
  const unit = size / 20;
  if (home) {
    for (const [i, j, name] of [
      [3, 4, "樱桃"],
      [8, 3, "星形糖"],
      [17, 4, "闪电果"],
      [5, 16, "西瓜"],
      [11, 16, "葡萄"],
      [16, 15, "金桃心"],
    ] as const) {
      treat(c, name, x + unit * i, y + unit * j, unit * 1.16);
    }
    for (let i = 0; i < 9; i++) {
      const a = x + unit * (3 + i * 1.22),
        b = y + unit * (12 - Math.sin(i * 0.85) * 1.5 - i * 0.36);
      segment(a, b, unit * (1.05 + i * 0.1), i);
    }
    face(x + unit * 12.8, y + unit * 8.2, unit * 3);
    treat(c, "苹果", x + unit * 16.6, y + unit * 10.6, unit * 1.35);
  } else {
    c.fillStyle = "#daedce";
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 20; j++)
        if ((i + j) % 2 && !((i === 0 || i === 19) && (j === 0 || j === 19)))
          c.fillRect(x + i * unit, y + j * unit, unit, unit);
    if (g.apple)
      treat(
        c,
        g.food.name,
        x + (g.apple[0] + 0.5) * unit,
        y + (g.apple[1] + 0.5) * unit,
        unit * (motion ? 0.465 + 0.022 * Math.sin(g.elapsed / 260) : 0.465),
      );
    if (g.bomb)
      treat(
        c,
        "炸弹",
        x + (g.bomb.cell[0] + 0.5) * unit,
        y + (g.bomb.cell[1] + 0.5) * unit,
        unit * 0.47,
      );
    for (let i = g.snake.length - 1; i >= 0; i--) {
      const [col, row] = g.snake[i],
        a = x + (col + 0.5) * unit,
        b = y + (row + 0.5) * unit;
      if (i) {
        segment(a, b, unit * 0.5, i);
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
  if(confirm) label("确认后无法继续本局",mid,l.bottom-87);
  if (running) {
    const age = receipt ? g.elapsed - receipt.at : Infinity;
    const gain = age < 1000 ? receipt?.text : "";
    const warning = [details.hazard, g.hit?.text].filter(Boolean).join(" · ");
    const split = Boolean(warning && gain);
    const offset = split ? width / 4 : 0;
    const limit = split ? width / 2 - 4 : width;
    if (details.event) {
      panel(mid - width / 2, l.bottom - 117, width, 20, 10, "#ffedb4");
      label(details.event, mid, l.bottom - 107, 14, "#734309");
    }
    if (details.effects) label(details.effects, mid, l.bottom - 87, 14, green);
    if (warning)
      label(warning, mid - offset, l.bottom - 67, 14, "#992e2b", limit);
    if (gain)
      label(
        gain,
        mid + offset,
        l.bottom - 67 - (motion ? Math.min(age / 220, 3) : 0),
        14,
        green,
        limit,
      );
    if (!warning && !gain && !details.effects)
      label("滑动转向 · 点按加速", mid, l.bottom - 79, 15);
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
    if (b.action === "加速") {
      const w = b.w - 28;
      panel(b.x + 14, b.y + 39, w, 4, 2, "#fff5d5");
      const fill = (w * g.energy) / capacity;
      if (fill > 0)
        panel(b.x + 14, b.y + 39, fill, 4, Math.min(2, fill / 2), green);
    }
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
