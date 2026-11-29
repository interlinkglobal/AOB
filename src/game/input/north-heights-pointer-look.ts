/** Convert pointer movement into camera pitch using natural screen-drag semantics. */
export function northHeightsPointerPitchDelta(
  deltaY: number,
  radiansPerPixel: number,
  invertY: boolean,
): number {
  if (!Number.isFinite(deltaY) || !Number.isFinite(radiansPerPixel)) return 0;
  // Screen Y grows downward while positive camera pitch looks upward.
  // Therefore the default mapping must negate deltaY; invertY reverses only this axis.
  return -deltaY * radiansPerPixel * (invertY ? -1 : 1);
}
