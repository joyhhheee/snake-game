import { test, expect, vi } from "vitest";
import { layout, buttons } from "../wechat/layout";
import { Session } from "../src/app/session";

test.each([
  [320, 568, 24, 64, 2],
  [375, 812, 44, 80, 4],
  [430, 932, 59, 95, 3],
  [768, 1024, 30, 70, 2],
  [260, 500, 18, 48, 1],
])("安全区与所有操作目标 %i × %i", (w, h, top, menu, pixelRatio) => {
  const safeArea = { left: 6, right: w - 8, top, bottom: h - 24 };
  const box = layout(
    { windowWidth: w, windowHeight: h, pixelRatio, safeArea },
    menu,
  );
  expect(box.valid).toBe(true);
  expect(box.ratio).toBe(Math.min(3, pixelRatio));
  const s = new Session(0, vi.fn(), () => 0);
  for (const phase of ["HOME", "RUNNING", "PAUSED", "WON", "LOST"] as const) {
    s.phase = phase;
    for (const actions of [
      buttons(box, s, null),
      buttons(box, s, "返回首页"),
    ]) {
      expect(actions.length).toBeGreaterThan(0);
      for (const a of actions) {
        expect(Math.min(a.w, a.h)).toBeGreaterThanOrEqual(48);
        expect(a.x).toBeGreaterThanOrEqual(safeArea.left);
        expect(a.x + a.w).toBeLessThanOrEqual(safeArea.right);
        expect(a.y + a.h).toBeLessThanOrEqual(safeArea.bottom);
        expect(a.y).toBeGreaterThanOrEqual(box.board.y + box.board.h + 8);
        for (const b of actions)
          if (a !== b)
            expect(
              Math.max(
                a.x - b.x - b.w,
                b.x - a.x - a.w,
                a.y - b.y - b.h,
                b.y - a.y - a.h,
              ),
            ).toBeGreaterThanOrEqual(8);
      }
    }
  }
  expect(box.board.y).toBeGreaterThan(menu);
  s.phase = "PAUSED";
  s.game.safe = ["上", "下", "右"];
  const choices = buttons(box, s, null).slice(2);
  expect(choices.map((a) => a.action)).toEqual(s.game.safe);
  expect(Math.min(...choices.map((a) => a.w))).toBeGreaterThanOrEqual(48);
});
test("暂停期间触摸和帧不能改变时间，重开保留最高分", () => {
  const save = vi.fn();
  const s = new Session(0, save, () => 0);
  s.start(0);
  s.frame(180);
  s.frame(360);
  s.frame(540);
  s.toggleBoost();
  s.pause();
  const before = structuredClone(s.game);
  s.steer("上");
  s.toggleBoost();
  s.frame(50000);
  expect(s.game).toEqual(before);
  s.start(51000);
  expect([
    s.best,
    s.game.score,
    s.game.coins,
    s.game.energy,
    s.game.snake.length,
  ]).toEqual([10, 0, 0, 3000, 3]);
  expect(save).toHaveBeenCalledExactlyOnceWith(10, 1);
});
