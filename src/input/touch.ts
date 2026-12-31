import type { Direction } from "../core/game";

export function swipe(dx: number, dy: number): Direction | undefined {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  if (x >= 18 && x >= 1.3 * y) return dx > 0 ? "右" : "左";
  if (y >= 18 && y >= 1.3 * x) return dy > 0 ? "下" : "上";
}

export function bindTouch(playing: () => boolean, steer: (d: Direction) => void) {
  const board = document.querySelector("canvas")!;
  const active = new Set<number>();
  let origin: PointerEvent | undefined;
  const cancel = () => { origin = undefined; };

  // Track contacts outside the board too, including after capture loss.
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    active.add(e.pointerId);
    cancel();
    if (active.size === 1 && e.isPrimary && playing() && e.target === board) {
      board.setPointerCapture(e.pointerId);
      origin = e;
    }
  }, true);
  board.addEventListener("lostpointercapture", cancel);
  window.addEventListener("pointercancel", (e) => {
    if (active.delete(e.pointerId)) cancel();
  }, true);
  window.addEventListener("pointerup", (e) => {
    if (!active.delete(e.pointerId) || e.pointerId !== origin?.pointerId) return;
    const direction = swipe(e.clientX - origin.clientX, e.clientY - origin.clientY);
    cancel();
    if (playing() && direction) steer(direction);
  }, true);

  for (const direction of ["上", "左", "右", "下"] as const) {
    document.getElementById(direction)!.onclick = () => {
      if (!active.size && playing()) steer(direction);
    };
  }
  return cancel;
}
