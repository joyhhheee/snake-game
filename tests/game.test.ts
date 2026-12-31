import { test, expect, vi } from "vitest";
import { initial, step, turn, interval } from "../src/core/game";
import { Session } from "../src/app/session";
import { profile } from "../src/ports/profile";

const first = () => 0;
const eaten = () => [1, 2, 3].reduce((g) => step(g, first).game, initial());
test("开局和第 3 步", () => {
  expect(initial().snake).toEqual([
    [9, 9],
    [8, 9],
    [7, 9],
  ]);
  expect(eaten()).toMatchObject({
    score: 10,
    apple: [0, 0],
    snake: [
      [12, 9],
      [11, 9],
      [10, 9],
      [9, 9],
    ],
  });
});
test("方向以末项为准，容量二，每步一转", () => {
  const g = turn(
    turn(turn(turn(turn(initial(), "左"), "上"), "下"), "左"),
    "下",
  );
  expect(g.queue).toEqual(["上", "左"]);
  expect(step(g, first).game.queue).toEqual(["左"]);
});
test("旧尾合法", () => {
  const g = step(turn(eaten(), "上"), first).game;
  const h = step(turn(g, "左"), first).game;
  expect(step(turn(h, "下"), first).effects).toEqual([]);
});
test("自撞", () => {
  const g = step(turn({ ...eaten(), apple: [12, 8] }, "上"), first).game;
  const h = step(turn(g, "左"), first).game;
  expect(step(turn(h, "下"), first).effects).toEqual(["撞到自己"]);
});
test("满盘不用抽取", () => {
  const s = new Session(0, vi.fn(), () => {
    throw Error();
  });
  s.start(0);
  s.game.eaten = 396;
  s.game.snake = Array.from({ length: 399 }, (_, i) => {
    const y = Math.floor((i + 1) / 20);
    return [y % 2 ? (i + 1) % 20 : 19 - ((i + 1) % 20), y];
  });
  s.game.apple = [19, 0];
  expect(interval(s.game)).toBe(100);
  s.frame(250);
  expect([s.phase, s.game.snake.length, s.game.apple]).toEqual([
    "WON",
    400,
    null,
  ]);
});
test("暂停清队列保留余量，无后台追赶", () => {
  const s = new Session(0, vi.fn(), first);
  s.start(0);
  s.frame(170);
  s.steer("上");
  s.pause();
  s.steer("左");
  s.frame(10170);
  expect(s.game).toEqual(initial());
  s.resume(10170);
  s.frame(10180);
  expect(s.game.elapsed).toBe(180);
});
test("撞墙停止，单次存档，重开保留纪录", () => {
  const save = vi.fn();
  const s = new Session(0, save, first);
  s.start(0);
  for (let i = 1; i <= 15; i++) s.frame(i * 180);
  expect([s.phase, s.reason, s.game.elapsed]).toEqual(["LOST", "撞墙", 1980]);
  expect(save).toHaveBeenCalledExactlyOnceWith(10, 1);
  s.start(3000);
  expect(s.game).toEqual(initial());
  expect(s.openingBest).toBe(10);
});
test("重新读取最高分", () => {
  let raw: string | null = null;
  const storage = () => ({
    getItem: () => raw,
    setItem: (_: string, v: string) => {
      raw = v;
    },
  });
  profile(storage).save(30);
  expect(profile(storage).best).toBe(30);
});
test.each(["{", '{"v":2}'])("不覆盖异常档 %s", (raw) => {
  const setItem = vi.fn();
  const p = profile(() => ({ getItem: () => raw, setItem }));
  p.save(10);
  expect(p.available()).toBe(false);
  expect(setItem).not.toHaveBeenCalled();
});
