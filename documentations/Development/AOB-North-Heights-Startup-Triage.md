# North Heights startup and hitch triage

Use the collision-only implementation as the reference. The earlier serial and parallel previews also shared the camera index, building plan extraction, and updated startup diagnostics. The original grouped-collision preview shared those changes too, so the three subjective runs do not identify a cause. Do not compare any of them directly with the later live map preview, which restores ambient simulation.

Treat GLB resource timing as transfer timing, not whole import time. Browser phase timings outside a transfer can include waiting, decoding, animation setup, and render scheduling; they do not isolate any one of those. Verify on matched cache states and multiple runs before drawing conclusions about character startup.

## Remove background snapshot churn

The loader UI used to copy every diagnostic row each second after it was no longer visible. A synthetic ledger with 1,096 entries represents 1,096 temporary row copies per UI poll, plus counts computed with three additional scans. The opt-in world diagnostics separately cloned the ledger to read one number. After the first playable frame, the loading UI stops polling. The opt-in panel reads the current ledger age directly. Individual timing rows, explicit downloads, and the first-playable event are unchanged.

This only demonstrates the removal of repeated work. It does not establish an FPS gain, a faster startup, or the cause of a glitch. Compare the collision-only reference and the no-polling candidate under the same settings, ambient population, browser, and cache state. Watch for recurring roughly one-second hitches and compare p95/p99 frame intervals, >50 ms samples, and full browser traces for stalls the interval panel cannot include.
