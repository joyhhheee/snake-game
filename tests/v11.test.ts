import { expect, test, vi } from "vitest";
import {
  initial,
  interval,
  step,
  foods,
  events,
  type Game,
} from "../src/core/game";
import { Session } from "../src/app/session";

const advance = (g: Game) =>
  step(g, () => {
    throw Error("unexpected draw");
  }).game;
const bomb = { cell: [10, 9] as const, until: 5000 };

test("加速比、减速并存及最快间隔", () => {
  const g = { ...initial(), boosting: true };
  expect(interval(g)).toBe(120);
  expect(interval({ ...g, slow: 4000 })).toBe(150);
  expect(interval({ ...g, eaten: 40, lightning: 3000 })).toBe(80);
});
test("耗尽自动停，恢复封顶", () => {
  let g: Game = { ...initial(), boosting: true };
  for (let i = 0; i < 25; i++) g = advance({ ...g, snake: initial().snake });
  expect(g).toMatchObject({ energy: 0, boosting: false, elapsed: 3000 });
  for (let i = 0; i < 51; i++) g = advance({ ...g, snake: initial().snake });
  expect(g.energy).toBe(3000);
});
test("闪电果回满，刷新不叠速，截止恢复", () => {
  const g = step(
    {
      ...initial(),
      apple: [10, 9],
      food: foods[6],
      energy: 500,
      boosting: true,
      lightning: 10,
    },
    () => 0,
  ).game;
  expect(g).toMatchObject({
    energy: 3000,
    boosting: false,
    lightning: 3120,
    score: 20,
    coins: 2,
  });
  expect(interval(g)).toBe(120);
  expect(interval(advance({ ...g, elapsed: 3000 }))).toBe(180);
});
test("暂停、恢复、重开", () => {
  const s = new Session(0, vi.fn(), () => 0);
  s.start(0);
  s.toggleBoost();
  s.frame(120);
  s.pause();
  expect(s.game.boosting).toBe(false);
  s.game = { ...s.game, lightning: 3000, bomb: { ...bomb, cell: [0, 0] } };
  const frozen = structuredClone(s.game);
  s.frame(10000);
  s.toggleBoost();
  expect(s.game).toEqual(frozen);
  s.resume(10000);
  s.frame(10120);
  expect(s.game.elapsed).toBe(240);
  s.start(10121);
  expect(s.game).toEqual(initial());
});
test.each([3, 4, 5, 6])("炸弹只结算一次，长度 %i", (length) => {
  const save = vi.fn(),
    s = new Session(99, save, () => 0);
  s.start(0);
  s.game = {
    ...s.game,
    bomb,
    score: 7,
    coins: 4,
    eaten: 5,
    combo: 2,
    until: 3000,
    shield: true,
    double: 2000,
    event: { name: events[1], until: 4000 },
    snake: Array.from({ length }, (_, i) => [9 - i, 9]),
  };
  s.frame(170);
  s.frame(340);
  expect(s.game).toMatchObject({
    score: length === 3 ? 0 : 7,
    bomb: null,
    coins: 4,
    eaten: 5,
    combo: 2,
    shield: true,
  });
  expect(s.game.snake.length).toBe(Math.max(3, length - 2));
  expect(s.best).toBe(99);
  expect(save).not.toHaveBeenCalled();
});
test("到期先消失，最低长度正常扣分", () => {
  expect(
    advance({ ...initial(), score: 35, bomb: { ...bomb, until: 180 } }).score,
  ).toBe(35);
  expect(advance({ ...initial(), score: 35, bomb }).score).toBe(25);
});
test("幸运星先补生，炸弹避开食物、身体和头部", () => {
  const g = step(
    {
      ...initial(),
      apple: [10, 9],
      eaten: 2,
      event: { name: events[2], until: 9000 },
    },
    () => 0,
  ).game;
  expect(g).toMatchObject({
    food: foods[4],
    apple: [0, 0],
    bomb: { cell: [1, 0], until: 5180 },
  });
  const h = step({ ...g, apple: [11, 9] }, () => 0.003).game;
  expect(h.apple).toEqual([2, 0]);
});
test("最后一格让给食物", () => {
  const snake: Game["snake"] = Array.from(
    { length: 398 },
    (_, i) => [i % 20, Math.floor(i / 20)] as const,
  ).reverse();
  const g = step(
    { ...initial(), snake, apple: [18, 19], bomb: { ...bomb, cell: [19, 19] } },
    () => 0,
  ).game;
  expect(g).toMatchObject({ bomb: null, apple: [19, 19] });
  expect(step(g, () => 0).effects).toEqual(["进食", "填满棋盘"]);
});
