export const P19_MAGAZINE_CAPACITY = 31;

export class P19Magazine {
  rounds = P19_MAGAZINE_CAPACITY;
  phase: "ready" | "fire" | "reload" = "ready";
  elapsed = 0;

  constructor(private readonly shotSeconds: number, private readonly reloadSeconds: number) {}

  get canFire() {
    return this.phase === "ready";
  }

  fire() {
    if (!this.canFire) return false;
    this.rounds--;
    this.phase = "fire";
    return true;
  }

  advance(dt: number) {
    if (this.phase === "ready") return;
    this.elapsed += Math.max(0, dt);
    if (this.phase === "fire" && this.elapsed >= this.shotSeconds) {
      this.elapsed -= this.shotSeconds;
      this.phase = this.rounds === 0 ? "reload" : "ready";
    }
    if (this.phase === "reload" && this.elapsed >= this.reloadSeconds) {
      this.rounds = P19_MAGAZINE_CAPACITY;
      this.phase = "ready";
    }
    if (this.phase === "ready") this.elapsed = 0;
  }
}
