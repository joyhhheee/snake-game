import { foods, type Direction } from "../core/game";
import type { Skin } from "../core/skins";

const ink = "#183c37";
function sprite(paint: (c: CanvasRenderingContext2D) => void) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const c = tile.getContext("2d")!;
  c.scale(4, 4);
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.lineJoin = c.lineCap = "round";
  paint(c);
  return tile;
}
function shape(c: CanvasRenderingContext2D, path: string, color?: string) {
  const p = new Path2D(path);
  if (color) {
    c.fillStyle = color;
    c.fill(p);
  }
  c.stroke(p);
}
function dot(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string | CanvasGradient,
  outline = false,
) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
  if (outline) c.stroke();
}
const star = "M16 2 L21 11 31 13 24 20 25 30 16 25 7 30 8 20 1 13 11 11Z";
export const bomb = sprite((c) => {
  shape(c, "M16 11 Q17 2 26 5");
  dot(c, 26, 5, 4, "#ff6046", true);
  dot(c, 15, 19, 11, "#392843", true);
  c.strokeStyle = "#fff4cc";
  c.lineWidth = 3;
  shape(c, "M15 13 V20");
  dot(c, 15, 25, 1.8, "#fff4cc");
});
export const fruit = foods.map(({ name }) =>
  sprite((c) => {
    switch (name) {
      case "闪电果":
        dot(c, 16, 16, 14, "#72deef", true);
        shape(c, "M17 2 L6 19 H14 L12 30 L26 12 H18 L21 2Z", "#ffeb54");
        break;
      case "苹果":
        shape(c, "M16 11 Q13 5 12 3");
        shape(c, "M16 9 Q16 1 25 2 Q25 10 16 9", "#70ce64");
        shape(c, "M16 10 C-1 2 -1 34 16 29 C33 34 33 2 16 10Z", "#ff5969");
        dot(c, 10, 15, 2, "white");
        break;
      case "樱桃":
        shape(c, "M8 21 Q14 15 17 3 L24 21");
        shape(c, "M17 4 Q7 0 5 10 Q13 11 17 4", "#74cd66");
        for (const x of [8, 24]) {
          dot(c, x, 22, 7, "#e72c66", true);
          dot(c, x - 2, 20, 1.7, "white");
        }
        break;
      case "西瓜":
        shape(c, "M16 3 L31 24 Q16 36 1 24Z", "#ff7482");
        shape(c, "M4 20 Q16 29 28 20 L31 24 Q16 36 1 24Z", "#53c47f");
        for (const x of [12, 20, 16]) dot(c, x, x === 16 ? 12 : 18, 1.4, ink);
        break;
      case "葡萄":
        shape(c, "M15 9 Q17 0 24 3");
        for (const [x, y] of [
          [10, 11],
          [22, 11],
          [16, 25],
          [10, 18],
          [22, 18],
          [16, 12],
        ])
          dot(c, x, y, 5.7, "#ac85ff", true);
        dot(c, 15, 10, 1.6, "white");
        break;
      case "星形糖":
        shape(c, star, "#ffcd38");
        dot(c, 14, 14, 2, "white");
        break;
      case "金桃心":
        shape(c, "M16 29 C-14 10 10 -4 16 9 C22 -4 46 10 16 29Z", "#ffa52c");
        dot(c, 9, 11, 2, "white");
    }
  }),
);
export function snake([id, , , color]: Skin) {
  function tile(direction?: Direction) {
    return sprite((c) => {
      const gradient = c.createLinearGradient(4, 4, 28, 26);
      gradient.addColorStop(0, "#39f1ea");
      gradient.addColorStop(1, "#8035db");
      dot(c, 16, 16, 14.7, id === "aurora" ? gradient : color, true);
      if (direction) {
        c.translate(16, 16);
        c.rotate(
          ({ 右: 0, 下: 90, 左: 180, 上: -90 }[direction] * Math.PI) / 180,
        );
        dot(c, 2, 0, 11, "#fff7dc");
        for (const side of [-1, 1]) {
          dot(c, 4, 6 * side, 3.1, ink);
          dot(c, 5, 6 * side - 1, 1, "white");
          dot(c, 0, 8 * side, 1.9, "#ff8f92");
        }
        shape(c, "M7 -2 Q10 0 7 2");
        return;
      }
      dot(c, 10, 9, 2.6, "#ffffff96");
      switch (id) {
        case "cow":
          dot(c, 19, 11, 7, ink);
          dot(c, 11, 23, 4, ink);
          break;
        case "night":
        case "aurora":
          c.translate(6, 6);
          c.scale(0.62, 0.62);
          shape(c, star, id === "night" ? "#ffe889" : "white");
          break;
        case "lemon":
          shape(c, "M10 20 L16 10 22 20Z", "#fff6bb");
          break;
        case "berry":
          for (const x of [11, 20]) dot(c, x, 17, 3, "#403080");
          break;
        case "peach":
          shape(c, "M9 14 Q16 25 23 14");
          break;
        case "mint":
          shape(c, "M10 20 Q10 10 23 11 Q21 22 10 20", "#cbffcc");
      }
    });
  }
  return {
    body: tile(),
    右: tile("右"),
    左: tile("左"),
    上: tile("上"),
    下: tile("下"),
  };
}
