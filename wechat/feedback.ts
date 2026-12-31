import type { Game } from "../src/core/game";
export interface Reward {
  at: number;
  text: string;
}
export function reward(previous: Game, next: Game): Reward | undefined {
  if (next.coins <= previous.coins) return;
  return {
    at: next.elapsed,
    text:
      "+" +
      (next.score - previous.score) +
      " 分  +" +
      (next.coins - previous.coins) +
      " 币",
  };
}
export function status(g: Game) {
  const left = (end: number) => Math.ceil((end - g.elapsed) / 100) / 10 + "秒";
  return {
    headline: [
      g.food.name,
      g.combo
        ? g.combo +
          "连击 +" +
          Math.min(20, (g.combo - 1) * 5) +
          " " +
          left(g.until)
        : "",
      g.shield ? "护身×1" : "",
    ]
      .filter(Boolean)
      .join(" · "),
    event: g.event ? g.event.name + " " + left(g.event.until) : "",
    effects: [
      g.lightning ? "闪电 " + left(g.lightning) : "",
      g.slow ? "减速 " + left(g.slow) : "",
      g.double ? "双倍 " + left(g.double) : "",
    ]
      .filter(Boolean)
      .join("  "),
    hazard: g.bomb ? "躲开炸弹 " + left(g.bomb.until) : "",
  };
}
