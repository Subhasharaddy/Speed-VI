import { describe, it, expect } from "vitest";
import { stepCar, MAX_SPEED } from "./physics";
import { DIFFICULTIES, MAPS } from "./maps";

describe("game rules", () => {
  it("has 5 maps", () => expect(MAPS).toHaveLength(5));
  it("has more than one difficulty, ascending AI speed", () => {
    expect(DIFFICULTIES.length).toBeGreaterThan(1);
    for (let i = 1; i < DIFFICULTIES.length; i++) expect(DIFFICULTIES[i]!.aiSpeed).toBeGreaterThan(DIFFICULTIES[i - 1]!.aiSpeed);
  });
  it("car accelerates but stays under top speed without boost", () => {
    const c = { x: 0, z: 0, heading: 0, speed: 0, steer: 0 };
    for (let i = 0; i < 2000; i++) stepCar(c, { throttle: 1, brake: 0, steer: 0, boost: false }, false, 1 / 60);
    expect(c.speed).toBeGreaterThan(MAX_SPEED * 0.9);
    expect(c.speed).toBeLessThanOrEqual(MAX_SPEED + 0.5);
  });
});
