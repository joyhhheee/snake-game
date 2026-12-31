import { expect, test, vi } from "vitest";
import {
  step,
  initial,
  interval,
  foods,
  events,
  type Game,
} from "../src/core/game";
import { profile } from "../src/ports/profile";
import { Session } from "../src/app/session";
import { skins } from "../src/core/skins";

function eat(
  i: number,
  now = 0,
  overrides: Partial<Game> = {},
  draws = [0, 0],
) {
  const g: Game = {
    ...initial(),
    ...overrides,
    food: foods[i],
    apple: [10, 9],
  };
  g.elapsed = now - 180;
  g.elapsed = now - interval(g);
  return step(g, () => {
    if (!draws.length) throw Error("多抽");
    return draws.shift()!;
  }).game;
}
test("权重半开区间、七档奖励", () => {
  const bounds = [0, 0.322, 0.506, 0.644, 0.7544, 0.8464, 0.92, 1];
  for (let i = 0; i < 7; i++) {
    for (const r of [bounds[i], bounds[i + 1] - Number.EPSILON])
      expect(eat(0, 180, {}, [0.99999, r])).toMatchObject({
        apple: [19, 19],
        food: foods[i],
      });
    expect(eat(i, 180)).toMatchObject({
      score: [10, 15, 20, 25, 30, 40, 20][i],
      coins: [1, 1, 2, 2, 5, 3, 2][i],
    });
  }
});
test("PRD 重放及奖励封顶", () => {
  let g = initial();
  for (const [i, t] of [
    [0, 0],
    [3, 4000],
    [0, 8000],
  ]) {
    g = step(
      { ...g, elapsed: t - 180, food: foods[i], apple: [g.snake[0][0] + 1, 9] },
      () => 0,
    ).game;
  }
  expect(g).toMatchObject({ score: 70, coins: 4, combo: 3 });
  expect(eat(0, 180, { combo: 9, until: 180 })).toMatchObject({
    combo: 10,
    score: 30,
  });
});
test.each([-1, 0, 1])("窗口与截止偏移 %i ms", (offset) => {
  for (const i of [0, 1]) {
    const first = eat(i, 1000);
    expect(first.until).toBe(i ? 7000 : 5000);
    expect(
      eat(0, first.until + offset, { until: first.until, combo: 1 }),
    ).toMatchObject({
      combo: offset > 0 ? 1 : 2,
      until: first.until + offset + 4000,
    });
  }
  const g = eat(0, 6000 + offset, {
    double: 6000,
    slow: 6000,
    event: { name: events[1], until: 6000 },
  });
  expect(g.score).toBe(offset < 0 ? 30 : 10);
  expect(interval(g)).toBe(offset < 0 ? 225 : 180);
  expect(g.event !== null).toBe(offset < 0);
});
test("效果刷新、并存、护身不叠加", () => {
  expect(eat(2, 1000, { slow: 3000, double: 4000 })).toMatchObject({
    slow: 5000,
    double: 4000,
    score: 40,
  });
  expect(eat(3, 1000, { slow: 3000, double: 4000 })).toMatchObject({
    slow: 3000,
    double: 6000,
    score: 50,
  });
  expect(eat(5, 1000, { shield: true })).toMatchObject({ shield: true });
});
const fifth: Partial<Game> = {
  eaten: 4,
  snake: Array.from({ length: 7 }, (_, i) => [9 - i, 9]),
};
test("触发边界，三种事件下一颗生效，幸运星不追换", () => {
  expect(eat(0, 180, fifth, [0.4, 0, 0]).event).toBeNull();
  for (const [i, r] of [0, 1 / 3, 2 / 3].entries()) {
    const g = eat(0, 180, fifth, [0.39, r, 0, ...(i === 2 ? [] : [0])]);
    expect(g).toMatchObject({
      event: { name: events[i], until: 8180 },
      food: foods[i === 2 ? 4 : 0],
      coins: 1,
      score: 10,
    });
    expect(interval(g)).toBe(170);
    const h = eat(
      4,
      500,
      { ...fifth, event: g.event, double: 2000 },
      i === 2 ? [0] : [0, 0],
    );
    expect(h).toMatchObject({
      event: g.event,
      coins: i === 0 ? 10 : 5,
      score: i === 1 ? 70 : 60,
    });
    const expired = step({ ...g, elapsed: 8010 }, () => {
      throw Error();
    }).game;
    expect(expired).toMatchObject({ event: null, food: g.food });
  }
  expect(
    eat(
      0,
      500,
      { ...fifth, event: { name: events[0], until: 500 } },
      [0, 0, 0, 0],
    ).event?.until,
  ).toBe(8500);
});
test("护身暂停冻结，忽略非法方向，安全选择后移动", () => {
  const s = new Session(100, vi.fn(), () => 0);
  s.start(0);
  s.game = {
    ...initial(),
    snake: [
      [19, 1],
      [18, 1],
      [17, 1],
    ],
    shield: true,
    event: { name: events[2], until: 8000 },
    double: 5000,
  };
  s.frame(200);
  expect(s.phase).toBe("PAUSED");
  expect(s.game).toMatchObject({
    shield: false,
    safe: ["上", "下"],
    queue: [],
    elapsed: 180,
  });
  const frozen = structuredClone(s.game);
  s.resume(500);
  s.rescue("左", 600);
  s.frame(10000);
  expect(s.game).toEqual(frozen);
  s.rescue("上", 10000);
  s.frame(10180);
  expect(s.game.snake[0]).toEqual([19, 0]);
});
test("困死消耗护身，旧尾可救", () => {
  const g: Game = {
    ...initial(),
    snake: [
      [19, 0],
      [18, 0],
      [18, 1],
      [19, 1],
      [19, 2],
    ],
    shield: true,
  };
  expect(step(g, () => 0)).toMatchObject({
    effects: ["撞墙"],
    game: { shield: false },
  });
  expect(
    step({ ...g, snake: g.snake.slice(0, -1) }, () => 0).game.safe,
  ).toEqual(["下"]);
});
test("低于纪录照常入账且重开不重复", () => {
  const save = vi.fn(),
    s = new Session(500, save, () => 0);
  s.start(0);
  for (let t = 180; t < 2500; t += 180) s.frame(t);
  s.start(3000);
  expect(save).toHaveBeenCalledExactlyOnceWith(500, 1);
  expect(s.game.coins).toBe(0);
});
test("档案校验、饱和、跨标签重读", () => {
  let raw = JSON.stringify({
    v: 1,
    best: -1,
    coins: 1.2,
    owned: ["cow", "cow", "fake"],
    equipped: "berry",
    muted: 1,
    reduceMotion: "no",
  });
  const p = profile(
    () => ({ getItem: () => raw, setItem: (_, v) => (raw = v) }),
    true,
  );
  expect(p.data).toEqual({
    v: 1,
    best: 0,
    coins: 0,
    owned: ["mint", "cow"],
    equipped: "mint",
    muted: false,
    reduceMotion: true,
  });
  p.save(1, Number.MAX_SAFE_INTEGER);
  p.save(0, 20);
  expect(p.data.coins).toBe(Number.MAX_SAFE_INTEGER);
  raw = "external";
  p.select(skins[1], true);
  p.save(30, 1);
  expect(raw).toBe("external");
  expect(p.changed()).toBe(true);
  expect(p.data.equipped).toBe("mint");
});
test.each([true, false])("拒读或拒写仍可本局购买 %s", (read) => {
  const p = profile(() => ({
    getItem() {
      if (read) throw Error();
      return null;
    },
    setItem() {
      throw Error();
    },
  }));
  expect(p.data.owned).toEqual(["mint"]);
  p.save(0, 29);
  p.select(skins[1], true);
  expect(p.data.coins).toBe(29);
  p.save(0, 1);
  p.select(skins[1]);
  expect(p.data.coins).toBe(30);
  p.select(skins[1], true);
  p.select(skins[1], true);
  expect(p.data).toMatchObject({
    coins: 0,
    equipped: "peach",
    owned: ["mint", "peach"],
  });
  expect(p.available()).toBe(false);
});
