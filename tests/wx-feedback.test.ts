/// <reference types="minigame-api-typings" />
import { expect, test, vi } from "vitest";
import { initial, step } from "../src/core/game";
import { reward, status } from "../wechat/feedback";

test.each([0.35, 0.35 - Number.EPSILON])("炸弹概率半开边界 %f", (roll) => {
  const draws = [0, 0, roll, 0.5];
  const g = step(
    { ...initial(), apple: [10, 9], eaten: 2 },
    () => draws.shift()!,
  ).game;
  expect(Boolean(g.bomb)).toBe(roll < 0.35);
  expect(draws.length).toBe(roll < 0.35 ? 0 : 1);
});
test("最短蛇炸弹扣分不会显示进食奖励或负分", () => {
  const before = {
    ...initial(),
    score: 6,
    bomb: { cell: [10, 9] as const, until: 1000 },
  };
  const { game } = step(before, () => 0);
  expect(game.hit?.text).toBe("炸弹 · −6 分");
  expect(reward(before, game)).toBeUndefined();
  expect(status(game).hazard).toBe("");
});
test("购买音效端口，静音、异步报错和停止", async () => {
  const create = vi.fn(() => ({
    src: "",
    play: vi.fn(),
    stop: vi.fn(),
    destroy: vi.fn(),
    onError: vi.fn<(cb: () => void) => void>(),
  }));
  vi.stubGlobal("wx", {
    getStorageSync: () => "",
    createInnerAudioContext: create,
  });
  try {
    const { sound, record, stop } = await import("../wechat/ports");
    sound("buy");
    const node = create.mock.results[0].value;
    expect(node.src).toBe("buy.wav");
    expect(node.play).toHaveBeenCalledOnce();
    node.onError.mock.calls[0][0]();
    expect(node.destroy).toHaveBeenCalledOnce();
    sound("buy");
    stop();
    expect(create.mock.results[1].value.stop).toHaveBeenCalledOnce();
    record.data.muted = true;
    sound("loss");
    expect(create).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});
