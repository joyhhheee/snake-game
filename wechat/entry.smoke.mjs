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
    "buy.wav",
    "game.js",
    "game.json",
    "loss.wav",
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
    frames = [],
    arcs = [];
  let now = 0;
  const ctx = {
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arcTo() {},
    arc(...args) {
      arcs.push(args);
    },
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
    arcs,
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
test("三种本地提示音均为独立 PCM，长度与头一致", () => {
  const tracks = ["bite", "buy", "loss"].map((name) =>
    readFileSync(path + name + ".wav"),
  );
  for (const track of tracks) {
    assert.equal(track.toString("ascii", 8, 12), "WAVE");
    assert.equal(track.readUInt32LE(24), 16000);
    assert.equal(track.readUInt32LE(40), track.length - 44);
    assert.ok(track.subarray(44).some((n) => n !== 0));
  }
  assert.equal(new Set(tracks.map((t) => t.toString("base64"))).size, 3);
});
function playScene(reduceMotion, muted) {
  const free = Array.from({ length: 400 }, (_, i) => i).filter(
    (i) =>
      !(i >= 189 && i <= 195) &&
      Math.abs((i % 20) - 14) + Math.abs(Math.floor(i / 20) - 9) >= 4,
  );
  const rolls = [
    189.5 / 396,
    0.55,
    189.5 / 395,
    0.7,
    189.5 / 394,
    0.95,
    0,
    (free.indexOf(198) + 0.5) / free.length,
    189.5 / 392,
    0.9,
    0,
    0.1,
    189.5 / 391,
    0.4,
    0,
    0,
  ];
  const p = boot(
    new Map([
      ["snake-game:profile", JSON.stringify({ v: 1, reduceMotion, muted })],
    ]),
    2,
    rolls,
  );
  p.touch(80);
  for (const dt of [180, 180, 180, 180, 225, 225, 150]) p.advance(dt);
  return p;
}
for (const reduced of [true, false])
  test("组合计时、暂停冻结与炸弹只结算一次，减动=" + reduced, () => {
    const p = playScene(reduced, reduced);
    const snapshot = () => p.labels.slice(-9).map(([text]) => text);
    const initial = snapshot();
    assert.deepEqual(initial, [
      "最高 225 · 10 币",
      "得分 225   ·   长度 8",
      "樱桃 · 5连击 +20 4秒 · 护身×1",
      "丰收 · 金币翻倍 8秒",
      "闪电 2.9秒  减速 3.4秒  双倍 4.7秒",
      "躲开炸弹 4.7秒",
      "+100 分  +3 币",
      "暂停",
      "闪电100%",
    ]);
    assert.equal(
      p.calls.filter((x) => x === "bite.wav").length,
      reduced ? 0 : 5,
    );
    p.touch(80);
    p.advance(10000);
    p.touch(80);
    assert.deepEqual(snapshot(), initial);
    p.events.Hide();
    p.advance(8000);
    p.events.Show();
    p.advance(8000);
    assert.equal(p.last(), "继续");
    p.touch(80);
    assert.deepEqual(snapshot(), initial);
    p.advance(142);
    assert.ok(snapshot().some((t) => t.includes("+50 分  +2 币")));
    p.advance(142);
    assert.ok(snapshot().includes("炸弹 · 尾巴 −2 格"));
    assert.ok(snapshot().includes("得分 275   ·   长度 7"));
    assert.ok(snapshot().some((t) => t.includes("护身×1")));
    p.advance(142);
    assert.ok(snapshot().includes("得分 275   ·   长度 7"));
    const data = JSON.parse(p.storage.get("snake-game:profile"));
    assert.deepEqual([data.best, data.coins], [275, 12]);
    assert.equal(
      p.calls.filter((x) => x === "bite.wav").length,
      reduced ? 0 : 6,
    );
  });
test("减动独立于静音，苹果呼吸动画按逻辑步推进，失败单次播放", () => {
  for (const reduceMotion of [true, false])
    for (const muted of [true, false]) {
      const p = boot(
        new Map([
          ["snake-game:profile", JSON.stringify({ v: 1, reduceMotion, muted })],
        ]),
      );
      p.arcs.length = 0;
      p.touch(90);
      const radius = p.arcs[0][2];
      p.arcs.length = 0;
      p.advance(90);
      assert.equal(p.arcs.length, 0);
      p.advance(90);
      assert.equal(radius === p.arcs[0][2], reduceMotion);
      for (let i = 0; i < 12; i++) p.advance(180);
      assert.deepEqual(
        p.calls.filter((x) => typeof x === "string" && x.endsWith(".wav")),
        muted ? [] : ["bite.wav", "loss.wav"],
      );
    }
});
test("幸运星与花雨，固定第五颗事件，逐步显示奖励", () => {
  for (const [roll, name, amount] of [
    [0.4, "花雨", 40],
    [0.8, "幸运星", 50],
  ]) {
    const seq = [];
    for (let i = 1; i <= 5; i++) {
      if (i === 5) seq.push(0, roll);
      seq.push(189.5 / (397 - i));
      if (i !== 5 || roll < 0.66) seq.push(0);
      if (i === 3) seq.push(0.35);
    }
    const p = boot(new Map(), 1, seq);
    p.touch(90);
    for (let i = 0; i < 7; i++) p.advance(180);
    assert.ok(p.labels.slice(-7).some(([t]) => t.includes(name)));
    if (roll > 0.66)
      assert.ok(p.labels.slice(-7).some(([t]) => t.includes("星形糖")));
    p.advance(170);
    assert.ok(
      p.labels.slice(-7).some(([t]) => t.includes("+" + amount + " 分")),
    );
  }
});
test("组合状态文本限定在安全区，警告和得分独立排版", () => {
  const p = playScene(false, false);
  Object.assign(p.info, {
    windowWidth: 260,
    windowHeight: 520,
    safeArea: { top: 24, left: 6, right: 252, bottom: 496 },
  });
  p.events.WindowResize();
  assert.equal(p.last(), "请扩大游戏窗口");
  p.touch(130, 460);
  assert.equal(p.last(), "请扩大游戏窗口");
  for (const [w, h] of [
    [260, 540],
    [320, 568],
    [375, 812],
    [430, 932],
    [768, 1024],
  ]) {
    Object.assign(p.info, {
      windowWidth: w,
      windowHeight: h,
      safeArea: { top: 24, left: 6, right: w - 8, bottom: h - 24 },
    });
    p.events.WindowResize();

    p.labels.length = 0;
    p.touch(w / 2, h - 60);
    assert.equal(p.labels.length, 9);
    for (const [text, x, y, max] of p.labels) {
      assert.ok(
        x - max / 2 >= 6 && x + max / 2 <= w - 8 && y > 80 && y < h - 24,
        text,
      );
    }
    const [, x1, , width1] = p.labels[5],
      [, x2, , width2] = p.labels[6];
    assert.ok(x1 + width1 / 2 < x2 - width2 / 2);
  }
});

const profileKey="snake-game:profile"
function seed(coins,extra={}){
 return new Map([[profileKey,JSON.stringify({v:1,coins,best:740,...extra})]])
}
function tapText(p,name,cancel=false){
 const found=p.labels.findLast(([t])=>t===name)
 assert.ok(found,"找不到 "+name)
 const [,x,y]=found
 p.labels.length=0
 p.touch(x,y,0,0,cancel)
}
function shown(p,text){assert.ok(p.labels.some(([t])=>t.includes(text)),text+" 未显示："+JSON.stringify(p.labels.map(([t])=>t)))}
test("逐款解锁、重复点击防扣、七皮切换及重载",()=>{
 const storage=seed(860)
 const names=["薄荷芽","蜜桃","柠檬","蓝莓","奶牛","星夜","极光"]
 let p=boot(storage)
 tapText(p,"衣橱")
 for(const [index,price] of [30,60,100,150,220,300].entries()){
 const before=JSON.parse(storage.get(profileKey))
 const name=names[index+1]
 shown(p,price+" 币")
 tapText(p,name)
 shown(p,"确认购买")
 assert.ok(p.labels.some(([text]) =>
   text === "余额 "+before.coins+" 币 → "+(before.coins-price)+" 币"))
 assert.equal(storage.get(profileKey),JSON.stringify(before))
 tapText(p,"确认购买")
 shown(p,"已购买并装备"+name)
 assert.equal(p.calls.filter(x=>x==="buy.wav").length,1)
 p.touch(280,741)
 const data=JSON.parse(storage.get(profileKey))
 assert.equal(data.coins,before.coins-price)
 assert.equal(data.owned.length,index+2)
 assert.equal(data.best,740)
 p=boot(storage);shown(p,name+"  ·")
 tapText(p,"衣橱")
 }
 shown(p,"7 / 7")
 for(const name of names){
 tapText(p,name)
 shown(p,"已装备"+name)
 assert.equal(JSON.parse(storage.get(profileKey)).coins,0)
 tapText(p,"返回")
 shown(p,name+"  ·")
 p=boot(storage)
 shown(p,name+"  ·")
 tapText(p,"衣橱")
 }
})
test("差一币、取消、多指、后台与窗口改变均不扣款",()=>{
 const short=seed(29)
 const q=boot(short)
 tapText(q,"衣橱");tapText(q,"蜜桃");shown(q,"蜜桃还差 1 币")
 assert.equal(JSON.parse(short.get(profileKey)).coins,29)
 const storage=seed(30),before=storage.get(profileKey),p=boot(storage)
 tapText(p,"衣橱")
 tapText(p,"蜜桃");tapText(p,"取消")
 shown(p,"我的衣橱")
 tapText(p,"蜜桃")
 const a={clientX:280,clientY:740,identifier:1}
 p.events.TouchStart({touches:[a]})
 p.events.TouchStart({touches:[a,{...a,identifier:2}]})
 p.events.TouchEnd({changedTouches:[a],touches:[]})
 p.touch(280,740,0,0,true)
 assert.equal(storage.get(profileKey),before)
 p.events.Hide();p.events.Show();shown(p,"我的衣橱")
 tapText(p,"蜜桃");p.events.WindowResize()
 assert.equal(p.last(),"返回")
 assert.equal(storage.get(profileKey),before)
 assert.ok(!p.calls.includes("buy.wav"))
})
test("设置即时停音、静音购买、减少动态、重启后恢复开关",()=>{
 const store=seed(90)
 let p=boot(store)
 tapText(p,"衣橱");tapText(p,"蜜桃");tapText(p,"确认购买")
 tapText(p,"返回");tapText(p,"设置")
 assert.equal(p.calls.at(-1),"buy.wav")
 tapText(p,"静音 · 关");assert.equal(p.calls.at(-1),"stop")
 tapText(p,"减少动态 · 关")
 const data=JSON.parse(store.get(profileKey))
 assert.ok(data.muted&&data.reduceMotion)
 p=boot(store)
 tapText(p,"设置");shown(p,"静音 · 开");shown(p,"减少动态 · 开")
 tapText(p,"返回");tapText(p,"衣橱");tapText(p,"柠檬");tapText(p,"确认购买")
 assert.ok(!p.calls.includes("buy.wav"))
 assert.equal(JSON.parse(store.get(profileKey)).coins,0)
 tapText(p,"返回");tapText(p,"设置");tapText(p,"静音 · 开");tapText(p,"减少动态 · 开")
 p=boot(store);tapText(p,"设置");shown(p,"静音 · 关");shown(p,"减少动态 · 关")
})
test("坏档、未知版本与存储读取异常保持原值",()=>{
 for(const raw of ["{",JSON.stringify({v:2,coins:80}),{v:1},null]){
 const store=new Map([[profileKey,raw]])
 if(raw===null)store.get=()=>{throw Error("不可读")}
 const p=boot(store)
 shown(p,"仅本次有效")
 tapText(p,"设置");tapText(p,"静音 · 关");shown(p,"仅本次有效")
 tapText(p,"返回");tapText(p,"衣橱");tapText(p,"蜜桃")
 assert.equal(Map.prototype.get.call(store,profileKey),raw)
 }
})
test("写入失败提示仅本次有效，重启重新读取原余额",()=>{
 const store=seed(30),original=store.get(profileKey)
 store.set=()=>{throw Error("空间不足")}
 const p=boot(store)
 tapText(p,"衣橱");tapText(p,"蜜桃");tapText(p,"确认购买")
 shown(p,"仅本次有效");shown(p,"余额 0 币")
 assert.equal(store.get(profileKey),original)
 const reloaded=boot(store)
 shown(reloaded,"30 币");shown(reloaded,"薄荷芽")
})
test("确认前档案已变化，拒绝写回并提示重进",()=>{
 const store=seed(60),p=boot(store)
 tapText(p,"衣橱");tapText(p,"蜜桃")
 const latest=JSON.stringify({v:1,coins:2})
 store.set(profileKey,latest)
 tapText(p,"确认购买")
 shown(p,"存档已更改")
 assert.equal(store.get(profileKey),latest)
 assert.ok(!p.calls.includes("buy.wav"))
})
test("帮助分页含七种食物、炸弹、连击、暂停与本地保存",()=>{
 const p=boot()
 tapText(p,"玩法");shown(p,"点加速");shown(p,"暂停");shown(p,"重开")
 tapText(p,"下一页")
 for(const t of ["苹果","樱桃","西瓜","葡萄"])shown(p,t)
 tapText(p,"下一页")
 for(const t of ["星形糖","金桃心","闪电果","炸弹","5 秒消失"])shown(p,t)
 tapText(p,"下一页");shown(p,"连击");shown(p,"存本机")
 tapText(p,"下一页");shown(p,"怎么玩")
 tapText(p,"上一页");shown(p,"奖励与存档")
 tapText(p,"返回");assert.equal(p.last(),"开始游戏")
})

for (const [w, h, inset, bottom, ratio] of [
  [260, 520, 0, 520, 1],
  [320, 568, 8, 548, 2],
  [375, 812, 0, 778, 3],
  [430, 932, 12, 898, 4],
  [768, 1024, 24, 996, 2],
]) {
  test(`菜单触控和文字中心安全区 ${w}×${h}`, () => {
    const p = boot(seed(30), ratio);
    Object.assign(p.info, {
      windowWidth: w, windowHeight: h,
      safeArea: { left: inset, right: w - inset, top: 44, bottom },
    });
    p.labels.length = 0;
    p.events.WindowResize();
    function check() {
      assert.ok(p.labels.length);
      for (const [text, x, y] of p.labels) {
        assert.ok(x > inset && x < w - inset && y > 80 && y < bottom, text);
      }
    }
    check();
    for (const action of [
      "衣橱", "蜜桃", "取消", "蜜桃", "确认购买", "返回",
      "设置", "静音 · 关", "返回", "玩法", "下一页", "下一页", "下一页", "返回",
    ]) {
      tapText(p, action);
      check();
    }
    const data = JSON.parse(p.storage.get(profileKey));
    assert.equal(data.coins, 0);
    assert.equal(data.equipped, "peach");
    assert.equal(data.muted, true);
    assert.equal(p.last(), "开始游戏");
  });
}
