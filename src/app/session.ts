import { initial, interval, step, turn, type Direction } from "../core/game";

export class Session {
  phase: "HOME" | "RUNNING" | "PAUSED" | "LOST" | "WON" = "HOME";
  game = initial();
  reason = "";
  openingBest = 0;
  private remainder = 0;
  private last = 0;

  constructor(
    public best: number,
    private save: (best: number, coins: number) => void,
    private rng: () => number,
  ) {}

  start(now: number) {
    this.game = initial();
    this.openingBest = this.best;
    this.reason = "";
    this.remainder = 0;
    this.last = now;
    this.phase = "RUNNING";
  }
  home() {
    this.phase = "HOME";
  }
  toggleBoost() {
    if (this.phase !== "RUNNING" || this.game.lightning || !this.game.energy)
      return;
    const duration = interval(this.game);
    this.game = { ...this.game, boosting: !this.game.boosting };
    this.remainder *= interval(this.game) / duration;
  }
  pause() {
    if (this.phase !== "RUNNING") return;
    if (this.game.boosting) this.toggleBoost();
    this.phase = "PAUSED";
    this.game = { ...this.game, queue: [] };
  }
  resume(now: number) {
    if (this.phase !== "PAUSED" || this.game.safe.length) return;
    this.last = now;
    this.phase = "RUNNING";
  }
  rescue(d: Direction, now: number) {
    if (this.phase !== "PAUSED" || !this.game.safe.includes(d)) return;
    this.game = { ...this.game, queue: [d], safe: [] };
    this.resume(now);
  }
  steer(d: Direction) {
    if (this.phase === "RUNNING") this.game = turn(this.game, d);
  }
  frame(now: number) {
    if (this.phase !== "RUNNING" || now <= this.last) return;
    this.remainder += Math.min(250, now - this.last);
    this.last = now;
    for (let i = 0; i < 3 && this.phase === "RUNNING"; i++) {
      const duration = interval(this.game);
      if (this.remainder < duration) break;
      this.remainder -= duration;
      const previousCoins = this.game.coins;
      const { game, effects } = step(this.game, this.rng);
      this.game = game;
      for (const effect of effects) {
        if (effect === "护身") {
          this.remainder = 0;
          this.pause();
        } else if (effect === "进食") {
          this.best = Math.max(this.best, game.score);
          this.save(this.best, game.coins - previousCoins);
        } else {
          this.reason = effect;
          this.phase = effect === "填满棋盘" ? "WON" : "LOST";
        }
      }
    }
  }
}
