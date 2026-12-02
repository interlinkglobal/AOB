import { useEffect, useRef, useState } from "react";

import { DEFAULT_P19_SKIN_TONE, P19_SKIN_TONES, type P19SkinTone } from "@/game/character/p19-skin-tones";
import type { ReeseReadyWeapon } from "@/game/character/reese-first-person-viewmodel";

export function ReeseReadyReview({ weapon }: { weapon: ReeseReadyWeapon | "p19" }) {
  const label = weapon === "p19" ? "P-19 source asset" : weapon === "mpx9" ? "MPX-9" : "M4A1";
  const canvas = useRef<HTMLCanvasElement>(null);
  const tone = useRef<P19SkinTone>(DEFAULT_P19_SKIN_TONE);
  const applyTone = useRef<((value: P19SkinTone) => void) | undefined>(undefined);
  const [status, setStatus] = useState("Loading the authored ready pose…");

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true;
    let dispose: (() => void) | undefined;
    const mount = async () => {
      if (weapon === "p19") {
        const { mountRawPistolReview } = await import("@/game/character/raw-pistol-review");
        if (!active) return;
        const review = await mountRawPistolReview(target, tone.current);
        if (active) {
          applyTone.current = review.applyTone;
          review.applyTone(tone.current);
        }
        return review.dispose;
      }
      const { mountReeseFirstPersonReadyReview } = await import("@/game/character/reese-first-person-viewmodel");
      return active ? mountReeseFirstPersonReadyReview(target, weapon) : undefined;
    };
    void mount().then(release => {
        if (!release) return;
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
      applyTone.current = undefined;
      dispose?.();
    };
  }, [weapon]);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#303b45] text-white">
      <canvas
        ref={canvas}
        aria-label={weapon === "p19" ? "Raw P-19 source animation" : `Reese holding the ${label} in a static first-person ready pose`}
        className="block h-full w-full"
      />
      <header className="pointer-events-none absolute left-4 top-4">
        <h1 className="text-sm font-semibold">{weapon === "p19" ? label : `Reese · ${label} ready pose`}</h1>
        {weapon === "p19" && (
          <label className="pointer-events-auto mt-2 flex items-center gap-2 text-sm">
            Hand skin tone
            <select
              className="rounded border border-white/30 bg-[#303b45] px-2 py-1"
              defaultValue={DEFAULT_P19_SKIN_TONE.id}
              onChange={event => {
                const next = P19_SKIN_TONES.find(option => option.id === event.target.value);
                if (!next) return;
                tone.current = next;
                applyTone.current?.(next);
              }}
            >
              {P19_SKIN_TONES.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
        )}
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
