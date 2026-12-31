import type { Direction } from "../src/core/game";
import { swipe } from "../src/input/touch";
import type { Action, Button, Rect } from "./layout";
type Point = Pick<WechatMinigame.Touch, "identifier" | "clientX" | "clientY">;
function inside(p: Point, r: Rect) {
  return (
    p.clientX >= r.x &&
    p.clientX < r.x + r.w &&
    p.clientY >= r.y &&
    p.clientY < r.y + r.h
  );
}
export function gestures(
  surface: () => { buttons: Button[]; board: Rect | null },
  tap: (action: Action) => void,
  steer: (d: Direction) => void,
) {
  let origin: Point | undefined;
  function cancel() {
    origin = undefined;
  }
  wx.onTouchStart(({ touches }) => {
    cancel();
    if (touches.length === 1) {
      const { identifier, clientX, clientY } = touches[0];
      origin = { identifier, clientX, clientY };
    }
  });
  wx.onTouchCancel(cancel);
  wx.onTouchMove(({ touches }) => {
    if (!origin) return;
    const p = touches[0];
    if (touches.length !== 1 || p.identifier !== origin.identifier)
      return cancel();
    const button = surface().buttons.find((b) => inside(origin!, b));
    if (
      button &&
      (!inside(p, button) ||
        Math.hypot(p.clientX - origin.clientX, p.clientY - origin.clientY) >=
          12)
    )
      cancel();
  });
  wx.onTouchEnd(({ touches, changedTouches }) => {
    const a = origin,
      b = changedTouches[0];
    cancel();
    if (
      !a ||
      touches.length ||
      changedTouches.length !== 1 ||
      a.identifier !== b.identifier
    )
      return;
    const ui = surface();
    const dx = b.clientX - a.clientX,
      dy = b.clientY - a.clientY;
    if (ui.board && inside(a, ui.board)) {
      const d = swipe(dx, dy);
      if (d) steer(d);
      return;
    }
    const button = ui.buttons.find((r) => inside(a, r) && inside(b, r));
    if (button && Math.hypot(dx, dy) < 12) tap(button.action);
  });
  return cancel;
}
