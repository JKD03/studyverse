import { describe, expect, it } from "vitest";
import { computeAnchored } from "./use-presence";

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

describe("computeAnchored", () => {
  const menu = { width: 220, height: 300 };

  it("opens on the preferred side when there is room, growing out of the trigger", () => {
    const p = computeAnchored(rect(600, 500, 44, 44), menu, "top", "end", 1280, 900);
    expect(p.side).toBe("top");
    expect(p.top).toBe(500 - 8 - 300);
    expect(p.left).toBe(644 - 220);
    expect(p.origin).toBe("198px 100%");
  });

  it("flips to the other side when the preferred one is too short", () => {
    const p = computeAnchored(rect(600, 120, 44, 44), menu, "top", "end", 1280, 900);
    expect(p.side).toBe("bottom");
    expect(p.top).toBe(164 + 8);
    expect(p.origin.endsWith(" 0")).toBe(true);
  });

  it("shifts inside the viewport instead of clipping at the edges", () => {
    const left = computeAnchored(rect(4, 500, 44, 44), menu, "top", "end", 375, 812);
    expect(left.left).toBe(8);
    const right = computeAnchored(rect(340, 500, 30, 30), menu, "bottom", "start", 375, 812);
    expect(right.left).toBe(375 - 220 - 8);
  });

  it("caps the height to the available room so long menus scroll", () => {
    const p = computeAnchored(rect(100, 380, 44, 44), { width: 200, height: 900 }, "bottom", "start", 800, 800);
    expect(p.maxHeight).toBeLessThan(900);
    expect(p.top + Math.min(900, p.maxHeight)).toBeLessThanOrEqual(800);
  });
});
