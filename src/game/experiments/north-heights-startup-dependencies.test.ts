import {describe, expect, it, vi} from "vitest";
import {loadNorthHeightsStartupDependencies} from "./north-heights-startup-dependencies";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((ok, fail) => {resolve = ok; reject = fail;});
  return {promise, resolve, reject};
}
const resource = () => ({dispose: vi.fn()});
const nextTurn = () => new Promise<void>(resolve => setTimeout(resolve, 0));

describe("North Heights parallel startup", () => {
  it("starts physics before the pending tree import resolves but publishes both together", async () => {
    const trees = deferred<ReturnType<typeof resource>>();
    const walk = resource();
    const loadWalk = vi.fn(async () => walk);
    const finish = vi.fn();
    const ready = loadNorthHeightsStartupDependencies(() => trees.promise, loadWalk);
    void ready.then(finish);
    await nextTurn();
    expect(loadWalk).toHaveBeenCalledOnce();
    expect(finish).not.toHaveBeenCalled();
    const tree = resource();
    trees.resolve(tree);
    expect(await ready).toEqual({trees: {resource: tree, error: null}, walk});
    expect(tree.dispose).not.toHaveBeenCalled();
    expect(walk.dispose).not.toHaveBeenCalled();
  });

  it("allows startup when only the optional trees fail", async () => {
    const error = new Error("tree import failed");
    const walk = resource();
    const ready = await loadNorthHeightsStartupDependencies(
      async () => {throw error;}, async () => walk,
    );
    expect(ready).toEqual({trees: {resource: null, error}, walk});
    expect(walk.dispose).not.toHaveBeenCalled();
  });

  it.each([false, true])("retains no trees after a physics failure (trees finished first: %s)", async first => {
    const trees = deferred<ReturnType<typeof resource>>();
    const physics = deferred<ReturnType<typeof resource>>();
    const tree = resource();
    const pending = loadNorthHeightsStartupDependencies(() => trees.promise, () => physics.promise);
    if (first) {trees.resolve(tree); await nextTurn();}
    physics.reject(new Error("physics failed"));
    await expect(pending).rejects.toThrow("physics failed");
    if (!first) {trees.resolve(tree); await nextTurn();}
    expect(tree.dispose).toHaveBeenCalledOnce();
  });

  it.each(["trees", "physics"] as const)("disposes early and late results when leaving with %s still pending", async stillPending => {
    const ctrl = new AbortController();
    const trees = deferred<ReturnType<typeof resource>>();
    const physics = deferred<ReturnType<typeof resource>>();
    const tree = resource();
    const walk = resource();
    const pending = loadNorthHeightsStartupDependencies(() => trees.promise, () => physics.promise, ctrl.signal);
    const early = stillPending === "trees" ? walk : tree;
    const late = stillPending === "trees" ? tree : walk;
    if (stillPending === "trees") physics.resolve(walk); else trees.resolve(tree);
    await nextTurn();
    ctrl.abort();
    await expect(pending).resolves.toBeNull();
    expect(early.dispose).toHaveBeenCalledOnce();
    expect(late.dispose).not.toHaveBeenCalled();
    if (stillPending === "trees") trees.resolve(tree); else physics.resolve(walk);
    await nextTurn();
    expect(late.dispose).toHaveBeenCalledOnce();
  });
});
