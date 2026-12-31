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
function boot(storage = new Map(), ratio = 4) {
  const events = {},
    labels = [],
    calls = [],
    frames = [];
  let now = 0;
  const ctx = {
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
