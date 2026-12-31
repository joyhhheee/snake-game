export const size = 20;
export const vectors = {
  右: [1, 0],
  左: [-1, 0],
  上: [0, -1],
  下: [0, 1],
} as const;
export type Direction = keyof typeof vectors;
type Cell = readonly [number, number];
export interface Game {
  snake: Cell[];
  apple: Cell | null;
  direction: Direction;
  queue: Direction[];
  score: number;
  elapsed: number;
}
export type Effect = "apple" | "撞墙" | "撞到自己" | "填满棋盘";

export function initial(): Game {
  return {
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
  return Math.max(100, 180 - Math.floor((g.snake.length - 3) / 5) * 10);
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

export function step(
  g: Game,
  rng: () => number,
): { game: Game; effects: Effect[] } {
  const direction = g.queue[0] ?? g.direction;
  const [dx, dy] = vectors[direction];
  const x = g.snake[0][0] + dx,
    y = g.snake[0][1] + dy;
  const next = {
    ...g,
    direction,
    queue: g.queue.slice(1),
    elapsed: g.elapsed + interval(g),
  };
  if (x < 0 || y < 0 || x >= size || y >= size)
    return { game: next, effects: ["撞墙"] };
  const ate = x === g.apple?.[0] && y === g.apple[1];
  const body = ate ? g.snake : g.snake.slice(0, -1);
  if (body.some(([a, b]) => a === x && b === y))
    return { game: next, effects: ["撞到自己"] };
  next.snake = [[x, y], ...body];
  if (!ate) return { game: next, effects: [] };
  next.score += 10;
  const full = next.snake.length === size * size;
  next.apple = full ? null : spawn(next.snake, rng);
  return { game: next, effects: full ? ["apple", "填满棋盘"] : ["apple"] };
}
