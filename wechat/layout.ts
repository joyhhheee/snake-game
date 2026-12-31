import type { Session } from "../src/app/session";
import type { Direction } from "../src/core/game";
export type Confirm = "重新开始" | "返回首页" | null;
export type Action =
  | Direction
  | "开始游戏"
  | "再来一局"
  | "暂停"
  | "继续"
  | "加速"
  | "取消"
  | "确认"
  | "重新开始"
  | "返回首页";
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Button = Rect & { action: Action; primary: boolean };
export function layout(
  info: {
    windowWidth: number;
    windowHeight: number;
    pixelRatio: number;
    safeArea?: { left: number; right: number; top: number; bottom: number };
  },
  menuBottom: number,
) {
  const { windowWidth: w, windowHeight: h, pixelRatio, safeArea: s } = info;
  const start = Math.max(0, s?.left ?? 0) + 12,
    end = Math.min(w, s?.right ?? w) - 12;
  const width = Math.min(500, end - start),
    mid = (start + end) / 2;
  const top = Math.max(s?.top ?? 0, menuBottom) + 12;
  const bottom = Math.min(h, s?.bottom ?? h) - 12;
  const size = Math.floor(Math.min(width, bottom - top - 220));
  const board = {
    x: mid - size / 2,
    y: top + 92 + (bottom - top - 220 - size) / 2,
    w: size,
    h: size,
  };
  return {
    w,
    h,
    ratio: Math.min(3, Math.max(1, pixelRatio)),
    top,
    bottom,
    width,
    mid,
    board,
    valid: size >= 180 && width >= 216 && h >= w,
  };
}
export type Layout = ReturnType<typeof layout>;
export function buttons(box: Layout, s: Session, confirm: Confirm): Button[] {
  if (!box.valid) return [];
  const result: Button[] = [];
  function row(actions: Action[], upper = false) {
    const w = (box.width - 10 * (actions.length - 1)) / actions.length;
    actions.forEach((action, i) =>
      result.push({
        action,
        primary: !upper,
        x: box.mid - box.width / 2 + i * (w + 10),
        y: box.bottom - 50 - (upper ? 60 : 0),
        w,
        h: 50,
      }),
    );
  }
  if (confirm) row(["取消", "确认"]);
  else if (s.phase === "HOME") row(["开始游戏"]);
  else if (s.phase === "RUNNING") row(["暂停", "加速"]);
  else if (s.phase === "PAUSED") {
    row(["返回首页", "重新开始"], true);
    row(s.game.safe.length ? s.game.safe : ["继续"]);
  } else {
    row(["返回首页"], true);
    row(["再来一局"]);
  }
  return result;
}
