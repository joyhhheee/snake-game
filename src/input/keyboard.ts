import type { Direction } from "../core/game";
const keys = new Map<string, Direction>([
  ["arrowup", "上"],
  ["arrowdown", "下"],
  ["arrowleft", "左"],
  ["arrowright", "右"],
  ["w", "上"],
  ["s", "下"],
  ["a", "左"],
  ["d", "右"],
]);
export function command(e: KeyboardEvent) {
  if (
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.shiftKey ||
    e.isComposing ||
    (e.target instanceof HTMLElement &&
      (e.target.isContentEditable || e.target.matches("input,textarea,select")))
  )
    return;
  const key = e.key.toLowerCase();
  return key === "p" ? "pause" : keys.get(key);
}
