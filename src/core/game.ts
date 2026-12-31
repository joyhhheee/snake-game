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
  { name: "苹果", limit: 0.35, points: 10, coins: 1, icon: "🍎" },
  { name: "樱桃", limit: 0.55, points: 15, coins: 1, icon: "🍒" },
  { name: "西瓜", limit: 0.7, points: 20, coins: 2, icon: "🍉" },
  { name: "葡萄", limit: 0.82, points: 25, coins: 2, icon: "🍇" },
  { name: "星形糖", limit: 0.92, points: 30, coins: 5, icon: "⭐" },
  { name: "金桃心", limit: 1, points: 40, coins: 3, icon: "💛" },
] as const;
export const events = [
  "丰收 · 金币翻倍",
  "花雨 · 每颗 +10 分",
  "幸运星 · 必出星形糖",
] as const;
export interface Game {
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
  const last = g.queue.at(-1) ?? g.direction;
  if (g.queue.length >= 2 || !!vectors[last][0] === !!vectors[d][0]) return g;
  return { ...g, queue: [...g.queue, d] };
}

export function interval(g: Game) {
  return (
    Math.max(100, 180 - Math.floor((g.snake.length - 3) / 5) * 10) *
    (g.slow > 0 && g.elapsed < g.slow ? 1.25 : 1)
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
  if (!ate) return { game: next, effects: [] };
  const food = g.food;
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
  if (next.snake.length === size * size)
    return { game: { ...next, apple: null }, effects: ["进食", "填满棋盘"] };
  if (!next.event && (next.snake.length - 3) % 5 === 0 && rng() < 0.4) {
    next.event = { name: events[Math.floor(rng() * 3)], until: now + 8000 };
  }
  next.apple = spawn(next.snake, rng);
  if (next.event?.name === events[2]) next.food = foods[4];
  else {
    const roll = rng();
    next.food = foods.find((f) => roll < f.limit)!;
  }
  return { game: next, effects: ["进食"] };
}
