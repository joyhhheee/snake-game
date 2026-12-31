export const size = 20;
export const vectors = {
  右: [1, 0],
  左: [-1, 0],
  上: [0, -1],
  下: [0, 1],
} as const;
export type Direction = keyof typeof vectors;
type Cell = readonly [number, number];
export const foods = [
  { name: "苹果", limit: 0.322, points: 10, coins: 1, icon: "🍎" },
  { name: "樱桃", limit: 0.506, points: 15, coins: 1, icon: "🍒" },
  { name: "西瓜", limit: 0.644, points: 20, coins: 2, icon: "🍉" },
  { name: "葡萄", limit: 0.7544, points: 25, coins: 2, icon: "🍇" },
  { name: "星形糖", limit: 0.8464, points: 30, coins: 5, icon: "⭐" },
  { name: "金桃心", limit: 0.92, points: 40, coins: 3, icon: "💛" },
  { name: "闪电果", limit: 1, points: 20, coins: 2, icon: "⚡" },
] as const;
export const capacity = 3000;
export const events = [
  "丰收 · 金币翻倍",
  "花雨 · 每颗 +10 分",
  "幸运星 · 必出星形糖",
] as const;
export interface Game {
  eaten: number;
  energy: number;
  boosting: boolean;
  lightning: number;
  bomb: { cell: Cell; until: number } | null;
  hit: { text: string; until: number } | null;
  food: (typeof foods)[number];
  coins: number;
  combo: number;
  until: number;
  slow: number;
  double: number;
  shield: boolean;
  safe: Direction[];
  event: null | { name: (typeof events)[number]; until: number };

  snake: Cell[];
  apple: Cell | null;
  direction: Direction;
  queue: Direction[];
  score: number;
  elapsed: number;
}
export type Effect = "进食" | "护身" | "撞墙" | "撞到自己" | "填满棋盘";

export function initial(): Game {
  return {
    eaten: 0,
    energy: capacity,
    boosting: false,
    lightning: 0,
    bomb: null,
    hit: null,
    food: foods[0],
    coins: 0,
    combo: 0,
    until: -1,
    slow: 0,
    double: 0,
    shield: false,
    safe: [],
    event: null,
    snake: [
      [9, 9],
      [8, 9],
      [7, 9],
    ],
    apple: [12, 9],
    direction: "右",
    queue: [],
    score: 0,
    elapsed: 0,
  };
}

export function turn(g: Game, d: Direction): Game {
  const last = g.queue[g.queue.length - 1] ?? g.direction;
  if (g.queue.length >= 2 || !!vectors[last][0] === !!vectors[d][0]) return g;
  return { ...g, queue: [...g.queue, d] };
}

export function interval(g: Game) {
  const base = Math.max(100, 180 - Math.floor(g.eaten / 5) * 10);
  return Math.max(
    80,
    base *
      (g.boosting || (g.lightning > g.elapsed && g.lightning > 0) ? 2 / 3 : 1) *
      (g.slow > 0 && g.elapsed < g.slow ? 1.25 : 1),
  );
}

function spawn(snake: Cell[], rng: () => number): Cell {
  const occupied = new Set(snake.map(([x, y]) => y * size + x));
  let index = Math.floor(rng() * (size * size - snake.length));
  for (let i = 0; i < size * size; i++) {
    if (!occupied.has(i) && index-- === 0)
      return [i % size, Math.floor(i / size)];
  }
  throw new RangeError("随机数应在 [0,1) 内");
}

function placeBomb(g: Game, rng: () => number): Game["bomb"] {
  const [hx, hy] = g.snake[0];
  const taken = new Set([...g.snake, g.apple!].map(([x, y]) => y * size + x));
  const free: Cell[] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (!taken.has(y * size + x) && Math.abs(hx - x) + Math.abs(hy - y) >= 4)
        free.push([x, y]);
    }
  return free.length
    ? { cell: free[Math.floor(rng() * free.length)], until: g.elapsed + 5000 }
    : null;
}

function target(g: Game, d: Direction) {
  const [dx, dy] = vectors[d];
  const x = g.snake[0][0] + dx,
    y = g.snake[0][1] + dy;
  const ate = x === g.apple?.[0] && y === g.apple[1];
  const body = ate ? g.snake : g.snake.slice(0, -1);
  const collision =
    x < 0 || y < 0 || x >= size || y >= size
      ? "撞墙"
      : body.some(([a, b]) => a === x && b === y)
        ? "撞到自己"
        : null;
  return { x, y, ate, body, collision } as const;
}
export function step(
  g: Game,
  rng: () => number,
): { game: Game; effects: Effect[] } {
  const direction = g.queue[0] ?? g.direction;
  const now = g.elapsed + interval(g);
  const next: Game = { ...g, direction, queue: g.queue.slice(1), elapsed: now };
  const dt = now - g.elapsed;
  if (g.boosting) {
    next.energy = Math.max(0, g.energy - dt);
    if (!next.energy) next.boosting = false;
  } else next.energy = Math.min(capacity, g.energy + dt / 3);
  if (now >= g.lightning) next.lightning = 0;
  if (next.bomb && now >= next.bomb.until) next.bomb = null;
  if (next.hit && now >= next.hit.until) next.hit = null;
  if (next.event && now >= next.event.until) next.event = null;
  if (now >= g.slow) next.slow = 0;
  if (now >= g.double) next.double = 0;
  if (now > g.until) next.combo = 0;
  const { x, y, ate, body, collision } = target(g, direction);
  if (collision) {
    if (g.shield) {
      next.shield = false;
      next.direction = g.direction;
      next.queue = [];
      next.safe = (Object.keys(vectors) as Direction[]).filter(
        (d) =>
          !target(g, d).collision &&
          (d === g.direction || !!vectors[d][0] !== !!vectors[g.direction][0]),
      );
      if (next.safe.length) return { game: next, effects: ["护身"] };
    }
    return { game: next, effects: [collision] };
  }
  next.snake = [[x, y], ...body];
  if (next.bomb?.cell[0] === x && next.bomb.cell[1] === y) {
    const cut = Math.min(2, next.snake.length - 3);
    const penalty = cut ? 0 : Math.min(10, g.score);
    next.snake.length -= cut;
    next.score -= penalty;
    next.bomb = null;
    next.hit = {
      text: cut ? "炸弹 · 尾巴 −" + cut + " 格" : "炸弹 · −" + penalty + " 分",
      until: now + 1500,
    };
    return { game: next, effects: [] };
  }
  if (!ate) return { game: next, effects: [] };
  const food = g.food;
  next.eaten++;
  next.combo++;
  next.until = now + (food.name === foods[1].name ? 6000 : 4000);
  next.score +=
    food.points * (next.double ? 2 : 1) +
    5 * Math.min(next.combo - 1, 4) +
    (next.event?.name === events[1] ? 10 : 0);
  next.coins += food.coins * (next.event?.name === events[0] ? 2 : 1);
  if (food.name === foods[2].name) next.slow = now + 4000;
  if (food.name === foods[3].name) next.double = now + 5000;
  if (food.name === foods[5].name) next.shield = true;
  if (food.name === "闪电果") {
    next.lightning = now + 3000;
    next.energy = capacity;
    next.boosting = false;
  }
  if (next.snake.length >= size * size - 1) next.bomb = null;
  if (next.snake.length === size * size)
    return { game: { ...next, apple: null }, effects: ["进食", "填满棋盘"] };
  if (!next.event && next.eaten % 5 === 0 && rng() < 0.4) {
    next.event = { name: events[Math.floor(rng() * 3)], until: now + 8000 };
  }
  next.apple = spawn(
    next.bomb ? [...next.snake, next.bomb.cell] : next.snake,
    rng,
  );
  if (next.event?.name === events[2]) next.food = foods[4];
  else {
    const roll = rng();
    next.food = foods.find((f) => roll < f.limit)!;
  }
  if (!next.bomb && next.eaten % 3 === 0 && rng() < 0.35)
    next.bomb = placeBomb(next, rng);
  return { game: next, effects: ["进食"] };
}
