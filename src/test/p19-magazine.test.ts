import { describe, expect, it } from "vitest";
import { P19Magazine } from "@/game/weapons/p19-magazine";

describe("P-19 magazine", () => {
  it("reloads only after the last accepted shot and refills at the end", () => {
    const magazine = new P19Magazine(0.25, 2);
    for (let shot = 1; shot <= 31; shot++) {
      expect(magazine.fire()).toBe(true);
      expect(magazine.rounds).toBe(31 - shot);
      expect(magazine.fire()).toBe(false);
      magazine.advance(0.25);
      expect(magazine.phase).toBe(shot === 31 ? "reload" : "ready");
    }
    magazine.advance(1.75);
    expect(magazine.rounds).toBe(0);
    expect(magazine.fire()).toBe(false);
    magazine.advance(0.25);
    expect(magazine.rounds).toBe(31);
    expect(magazine.phase).toBe("ready");
    expect(magazine.fire()).toBe(true);
  });
});
