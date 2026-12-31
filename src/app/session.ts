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
    private save: (best: number) => void,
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
  pause() {
    if (this.phase !== "RUNNING") return;
    this.phase = "PAUSED";
    this.game = { ...this.game, queue: [] };
  }
  resume(now: number) {
    if (this.phase !== "PAUSED") return;
    this.last = now;
    this.phase = "RUNNING";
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
      const { game, effects } = step(this.game, this.rng);
      this.game = game;
      for (const effect of effects) {
        if (effect === "apple") {
          if (game.score > this.best) {
            this.best = game.score;
            this.save(this.best);
          }
        } else {
          this.reason = effect;
          this.phase = effect === "填满棋盘" ? "WON" : "LOST";
        }
      }
    }
  }
}
