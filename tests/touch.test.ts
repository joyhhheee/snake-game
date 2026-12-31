import { expect, it } from "vitest";
import { swipe } from "../src/input/touch";

it("requires 18 CSS px on the dominant axis", () => {
  expect(swipe(17, 10)).toBeUndefined();
  expect(swipe(0, -18)).toBe("上");
  expect(swipe(-18, 0)).toBe("左");
});

it("includes the 1.3 ratio boundary on both axes", () => {
  expect(swipe(26, -20)).toBe("右");
  expect(swipe(-20, 26)).toBe("下");
  expect(swipe(25, 20)).toBeUndefined();
  expect(swipe(-40, -40)).toBeUndefined();
});
