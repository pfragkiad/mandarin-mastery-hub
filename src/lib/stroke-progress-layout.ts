/** Recorded stroke names longer than three words may wrap; short names keep one status line. */
export function strokeStatusMayWrap(name: string): boolean {
  return name.trim().split(/\s+/).filter(Boolean).length > 3;
}

/** Fit the preview beside measured status text without shrinking below the decomposition tile. */
export function progressPictureSize(available: number, statusWidth: number, maximum: number, minimum: number): number {
  return Math.max(minimum, Math.min(maximum, Math.floor(available - statusWidth)));
}