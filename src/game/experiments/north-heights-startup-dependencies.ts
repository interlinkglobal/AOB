type StartupResource = {dispose(): void};

type TreeResult<T> = {resource: T; error: null} | {resource: null; error: unknown};

/** Trees and Rapier have independent inputs. Join them before publishing either handle. */
export async function loadNorthHeightsStartupDependencies<
  Trees extends StartupResource, Walk extends StartupResource,
>(
  loadTrees: () => Promise<Trees>,
  loadWalk: () => Promise<Walk>,
  signal?: AbortSignal,
): Promise<{trees: TreeResult<Trees>; walk: Walk} | null> {
  if (signal?.aborted) return null;
  let stopped = false;
  const held: StartupResource[] = [];
  const hold = <T extends StartupResource>(resource: T) => {
    if (stopped) resource.dispose();
    else held.push(resource);
    return resource;
  };
  const trees = Promise.resolve().then(loadTrees).then(
    (resource): TreeResult<Trees> => ({resource: hold(resource), error: null}),
    (error: unknown): TreeResult<Trees> => ({resource: null, error}),
  );
  const walk = Promise.resolve().then(loadWalk).then(hold);
  let abort = () => {};
  const cancelled = new Promise<null>(resolve => {
    abort = () => resolve(null);
    signal?.addEventListener("abort", abort, {once: true});
  });

  try {
    const result = await Promise.race([Promise.all([trees, walk]), cancelled]);
    if (!result || signal?.aborted) return null;
    held.length = 0; // The caller now owns both resources.
    return {trees: result[0], walk: result[1]};
  } finally {
    stopped = true;
    signal?.removeEventListener("abort", abort);
    for (const resource of held) resource.dispose();
  }
}
