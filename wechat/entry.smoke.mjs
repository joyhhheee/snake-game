import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";

const root = "release/wechat/";
const project = JSON.parse(readFileSync(root + "project.config.json"));
const path = root + project.miniprogramRoot;
const js = readFileSync(path + "game.js", "utf8");
test("小游戏入口和资源清单", () => {
  assert.equal(project.compileType, "game");
  assert.equal(project.miniprogramRoot, "game/");
  assert.equal(
    JSON.parse(readFileSync(path + "game.json")).deviceOrientation,
    "portrait",
  );
  assert.deepEqual(readdirSync(path).sort(), [
    "bite.wav",
    "game.js",
    "game.json",
  ]);
  assert.equal(readFileSync(path + "bite.wav").toString("ascii", 0, 4), "RIFF");
  assert.doesNotMatch(
    js,
    /\b(document|window|localStorage|AudioContext|require)\b/,
  );
});
function boot(storage = new Map(), ratio = 4, rolls = []) {
  const events = {},
    labels = [],
    calls = [],
    frames = [];
  let now = 0;
  const ctx = {
    beginPath() {},
    moveTo() {},
    arcTo() {},
    arc() {},
    fill() {},
    stroke() {},
    closePath() {},
    fillRect() {},
    scale(x, y) {
      calls.push([x, y]);
    },
    fillText(...args) {
      labels.push(args);
    },
  };
  const canvas = {
    getContext(kind) {
      assert.equal(kind, "2d");
      return ctx;
    },
  };
  const info = {
    windowWidth: 375,
    windowHeight: 812,
    pixelRatio: ratio,
    safeArea: { left: 0, right: 375, top: 44, bottom: 778 },
  };
  const wx = {
    createCanvas() {
      calls.push("canvas");
      return canvas;
    },
    getMenuButtonBoundingClientRect: () => ({ bottom: 80 }),
    getWindowInfo: () => info,
    getStorageSync: (key) => storage.get(key) ?? "",
    setStorageSync: (key, value) => storage.set(key, value),
    createInnerAudioContext: () => ({
      onError() {},
      play() {
        calls.push(this.src);
      },
      stop() {
        calls.push("stop");
      },
    }),
  };
  for (const name of [
    "TouchStart",
    "TouchMove",
    "TouchEnd",
    "TouchCancel",
    "Hide",
    "Show",
    "WindowResize",
  ]) {
    wx["on" + name] = (fn) => {
      assert.ok(!events[name]);
      events[name] = fn;
    };
  }
  runInNewContext(js, {
    wx,
    Math: Object.assign(Object.create(Math), {
      random: () => rolls.shift() ?? 0,
    }),
    Date: { now: () => now },
    requestAnimationFrame: (fn) => frames.push(fn),
  });
  function advance(ms) {
    now += ms;
    assert.equal(frames.length, 1);
    frames.shift()();
  }
  function touch(x, y = 752, dx = 0, dy = 0, cancel = false) {
    const a = { identifier: 5, clientX: x, clientY: y };
    events.TouchStart({ touches: [a] });
    if (cancel) events.TouchCancel();
    events.TouchEnd({
      touches: [],
      changedTouches: [{ ...a, clientX: x + dx, clientY: y + dy }],
    });
  }
  return {
    info,
    canvas,
    events,
    labels,
    calls,
    advance,
    touch,
    storage,
    last: () => labels.at(-1)[0],
  };
}
test("DPR、安全区、取消、滑动、旋转", () => {
  const p = boot();
  assert.equal(p.canvas.width, 1125);
  assert.equal(p.canvas.height, 2436);
  assert.deepEqual(p.calls, ["canvas", [3, 3]]);
  assert.ok(
    p.labels.every(([, x, y]) => x > 0 && x < 375 && y > 80 && y < 778),
  );
  p.touch(100, 752, 0, 0, true);
  assert.equal(p.last(), "开始游戏");
  p.touch(100);
  p.touch(150, 260, 0, -60);
  for (let i = 0; i < 4; i++) p.advance(180);
  assert.equal(p.storage.size, 0);
  p.info.windowWidth = 320;
  delete p.info.safeArea;
  p.events.WindowResize();
  assert.equal(p.canvas.width, 960);
  assert.equal(p.last(), "继续");
});
test("开始、首苹果、加速、后台冻结、恢复、存档重读", () => {
  const p = boot();
  p.touch(90);
  p.touch(300);
  for (let i = 0; i < 3; i++) p.advance(120);
  assert.equal(p.last(), "加速中88%");
  assert.deepEqual(p.calls.at(-1), "bite.wav");
  const data = JSON.parse(p.storage.get("snake-game:profile"));
  assert.equal(data.best, 10);
  assert.equal(data.coins, 1);
  p.events.Hide();
  assert.equal(p.calls.at(-1), "stop");
  p.advance(9000);
  p.events.Show();
  p.advance(9000);
  assert.equal(p.last(), "继续");
  p.touch(80);
  assert.equal(p.last(), "加速88%");
  p.touch(80);
  assert.equal(p.last(), "继续");
  assert.match(boot(p.storage, 1).labels[0][0], /最高 10 · 1 币/);
});
test("异常档案不覆盖、碰墙后重开", () => {
  const p = boot(new Map([["snake-game:profile", "{"]]));
  p.touch(90);
  for (let i = 0; i < 11; i++) p.advance(180);
  assert.equal(p.last(), "再来一局");
  assert.equal(p.storage.get("snake-game:profile"), "{");
  p.touch(90);
  assert.equal(p.last(), "加速100%");
});
test("重开和退出须确认，取消保持暂停，收益只入账一次", () => {
  const p = boot();
  p.touch(90);
  for (let i = 0; i < 3; i++) p.advance(180);
  p.touch(80);
  p.touch(270, 680);
  assert.equal(p.last(), "确认");
  p.touch(80);
  assert.equal(p.last(), "继续");
  p.touch(270, 680);
  p.touch(270);
  assert.equal(p.last(), "加速100%");
  assert.ok(p.labels.slice(-6).some(([t]) => t === "得分 0   ·   长度 3"));
  p.touch(80);
  p.touch(80, 680);
  p.touch(270);
  assert.equal(p.last(), "开始游戏");
  assert.equal(JSON.parse(p.storage.get("snake-game:profile")).coins, 1);
});
test("多指、拖离再返回、边缘、跨界与失焦取消", () => {
  const p = boot();
  const a = { clientX: 55, clientY: 740, identifier: 0 };
  const down = () => p.events.TouchStart({ touches: [a] });
  const up = () => p.events.TouchEnd({ touches: [], changedTouches: [a] });
  down();
  p.events.TouchStart({ touches: [a, { ...a, identifier: 1 }] });
  up();
  assert.equal(p.last(), "开始游戏");
  down();
  p.events.TouchMove({ touches: [{ ...a, clientY: 650 }] });
  up();
  assert.equal(p.last(), "开始游戏");
  down();
  p.events.Hide();
  p.events.Show();
  up();
  assert.equal(p.last(), "开始游戏");
  p.touch(11, 716);
  p.touch(12, 716, -1);
  p.touch(363, 716);
  assert.equal(p.last(), "开始游戏");
  p.touch(12, 716);
  p.touch(187, 730);
  p.touch(300, 730, -15);
  assert.equal(p.last(), "加速100%");
  p.touch(362, 765);
  assert.equal(p.last(), "加速中100%");
});
test("金桃心撞墙后护身，禁止向左，点向上继续", () => {
  const p = boot(new Map(), 2, [0.478, 0.89]);
  p.touch(90);
  for (let i = 0; i < 11; i++) p.advance(180);
  assert.deepEqual(
    p.labels.slice(-2).map(([t]) => t),
    ["上", "下"],
  );
  assert.equal(JSON.parse(p.storage.get("snake-game:profile")).coins, 4);
  p.touch(200, 340, -50);
  p.advance(9000);
  assert.equal(p.last(), "下");
  p.touch(75);
  p.advance(180);
  assert.equal(p.last(), "加速100%");
});
test("结算后返回首页保留记录，过小窗口不可误开局", () => {
  const p = boot();
  p.touch(90);
  for (let i = 0; i < 11; i++) p.advance(180);
  assert.ok(p.labels.slice(-8).some(([t]) => t === "新纪录！"));
  p.touch(80, 680);
  assert.equal(p.last(), "开始游戏");
  p.info.windowHeight = 300;
  p.events.WindowResize();
  p.touch(90);
  assert.equal(p.last(), "请竖屏打开");
  p.info.windowHeight = 812;
  p.events.WindowResize();
  assert.equal(p.last(), "开始游戏");
});

test("从入口滑动走满 400 格，胜利后重开", () => {
  // A cycle through every cell, with deterministic apples on the next square.
  const route = [];
  for (let y = 19; y >= 0; y--)
    for (let i = 1; i < 20; i++) route.push(y * 20 + (y % 2 ? i : 20 - i));
  for (let y = 0; y < 20; y++) route.push(y * 20);
  route.push(...route.splice(0, route.indexOf(189)));
  const occupied = new Set(route.slice(0, 4)),
    rolls = [];
  for (let i = 1; i <= 396; i++) {
    occupied.add(route[i + 2]);
    if (i % 5 === 0) rolls.push(0.99);
    const free = Array.from({ length: 400 }, (_, n) => n).filter(
      (n) => !occupied.has(n),
    );
    rolls.push((free.indexOf(route[i + 3]) + 0.5) / free.length, 0);
    if (i % 3 === 0) rolls.push(0.99);
  }
  const p = boot(new Map(), 2, rolls);
  p.touch(80);
  let dir = 1;
  for (let i = 1; i < 400; i++) {
    const d = route[i] - route[i - 1];
    if (d !== dir)
      p.touch(
        160,
        310,
        Math.abs(d) === 1 ? d * 40 : 0,
        Math.abs(d) === 20 ? d * 2 : 0,
      );
    dir = d;
    p.advance(Math.max(100, 180 - 10 * Math.floor(Math.max(0, i - 3) / 5)));
  }
  assert.equal(rolls.length, 0);
  assert.ok(p.labels.slice(-8).some(([t]) => t === "填满棋盘！"));
  assert.ok(
    p.labels.slice(-8).some(([t]) => t === "得分 11860   ·   长度 400"),
  );
  assert.equal(JSON.parse(p.storage.get("snake-game:profile")).coins, 397);
  p.touch(100);
  assert.equal(p.last(), "加速100%");
});
