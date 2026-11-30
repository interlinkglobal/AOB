import { useEffect, useRef, useState } from "react";

import type { ReeseReadyWeapon } from "@/game/character/reese-first-person-viewmodel";

export function ReeseReadyReview({ weapon }: { weapon: ReeseReadyWeapon }) {
  const label = weapon === "mpx9" ? "MPX-9" : "M4A1";
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Loading the authored ready pose…");

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true;
    let dispose: (() => void) | undefined;
    void import("@/game/character/reese-first-person-viewmodel")
      .then(async ({ mountReeseFirstPersonReadyReview }) => {
        if (!active) return;
        const release = await mountReeseFirstPersonReadyReview(target, weapon);
        if (!active) {
          release();
          return;
        }
        dispose = release;
        setStatus("");
      })
      .catch((error: unknown) => {
        if (active) setStatus(error instanceof Error ? error.message : String(error));
      });
    return () => {
      active = false;
      dispose?.();
    };
  }, [weapon]);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#303b45] text-white">
      <canvas
        ref={canvas}
        aria-label={`Reese holding the ${label} in a static first-person ready pose`}
        className="block h-full w-full"
      />
      <header className="pointer-events-none absolute left-4 top-4">
        <h1 className="text-sm font-semibold">Reese · {label} ready pose</h1>
        {status && <p role="status" className="mt-1 text-sm">{status}</p>}
      </header>
      {!status && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/75"
        />
      )}
    </main>
  );
}
