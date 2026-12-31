import type { Game } from "../src/core/game";
export type Treat = Game["food"]["name"] | "炸弹";
// Local coordinates span -10..10. No fonts, images or platform-specific paths.
export function treat(
  c: CanvasRenderingContext2D,
  kind: Treat,
  x: number,
  y: number,
  r: number,
) {
  const scale = r / 10;
  const ink = "#233a38";
  function circle(
    a: number,
    b: number,
    radius: number,
    color: string,
    border = false,
  ) {
    c.beginPath();
    c.arc(x + a * scale, y + b * scale, radius * scale, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    if (border) {
      c.lineWidth = scale * 1.25;
      c.strokeStyle = ink;
      c.stroke();
    }
  }
  function polygon(color: string, points: number[], border = true) {
    c.beginPath();
    c.moveTo(x + points[0] * scale, y + points[1] * scale);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(x + points[i] * scale, y + points[i + 1] * scale);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    if (border) {
      c.lineWidth = scale * 1.3;
      c.strokeStyle = ink;
      c.stroke();
    }
  }
  function star(a: number, b: number, radius: number, color: string) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const theta = (i * Math.PI) / 5 - Math.PI / 2,
        d = (i % 2 ? 0.52 : 1) * radius;
      pts.push(a + d * Math.cos(theta), b + d * Math.sin(theta));
    }
    polygon(color, pts, radius > 5);
  }
  switch (kind) {
    case "苹果":
      circle(0, 1.5, 7.8, "#f34c53", true);
      polygon("#329454", [-1, -5, 2, -10, 8, -10, 5, -6], false);
      circle(-3, -1, 1.75, "white");
      break;
    case "樱桃":
      polygon(
        "#255337",
        [-6, 4, 0, -9, 3, -9, 6, 3, 4, 3, 1, -6, -4, 4],
        false,
      );
      polygon("#54ae50", [1, -8, -4, -10, -9, -6, -4, -5], false);
      for (const a of [-5, 5]) {
        circle(a, 4, 4.3, "#d62462", true);
        circle(a - 1, 3, 1.3, "#ffe6f1");
      }
      break;
    case "西瓜":
      polygon("#268553", [0, -9, 9, 5, 5, 8, 0, 9, -5, 8, -9, 5]);
      polygon("#fff3c1", [0, -8, 8, 4, 0, 7, -8, 4], false);
      polygon("#ff6969", [0, -8, 7, 3, 0, 5, -7, 3], false);
      for (const a of [-3, 0, 3]) circle(a, a ? 2 : -2, 0.96, ink);
      break;
    case "葡萄":
      polygon("#6ab846", [-2, -4, 1, -10, 7, -9, 4, -4], false);
      for (const [a, b] of [
        [0, 6],
        [-3, 1],
        [3, 1],
        [-6, -4],
        [6, -4],
        [0, -4],
      ]) {
        circle(a, b, 3.45, "#9254cb", true);
        circle(a - 1, b - 1, 0.9, "#ebd8ff");
      }
      break;
    case "星形糖":
      star(0, 0, 9.7, "#ffbb24");
      star(-1, -1, 4, "#fff6a4");
      break;
    case "金桃心":
      polygon(
        "#ffcf50",
        [0, -5, 4, -8, 8, -7, 9, -2, 7, 2, 0, 9, -7, 2, -9, -2, -8, -7, -4, -8],
      );
      polygon("#f28a2a", [-7, 0, 0, 5, 7, 0, 0, 8], false);
      star(-4, -4, 3, "white");
      break;
    case "闪电果":
      circle(0, 0, 9, "#46d3e3", true);
      polygon("#fff36b", [1, -9, -6, 2, -1, 2, -3, 9, 7, -2, 2, -2, 5, -9]);
      break;
    case "炸弹":
      polygon(ink, [-1, -3, 1, -9, 7, -9, 7, -7, 3, -7, 2, -3], false);
      circle(-1, 2, 7.6, "#38283e");
      star(6, -7, 3.8, "#ed5722");
      polygon("#fff6d6", [-2.5, -3, 0.5, -3, 0, 3, -2, 3], false);
      circle(-1, 6, 1.25, "white");
      break;
  }
}
