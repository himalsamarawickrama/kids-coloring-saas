import type { SvgRegion } from './types';

export interface ClipPathResult {
  path: Path2D;
  fillRule: CanvasFillRule;
}

export function buildRegionClipPath(
  regions: SvgRegion[],
  regionId: string | null
): ClipPathResult {
  const combined = new Path2D();

  if (regionId) {
    const target = regions.find((r) => r.id === regionId);
    if (target) {
      combined.addPath(new Path2D(target.d));
      if (target.subtractIds?.length) {
        for (const subId of target.subtractIds) {
          const subRegion = regions.find((r) => r.id === subId);
          if (subRegion) {
            combined.addPath(new Path2D(subRegion.d));
          }
        }
        return { path: combined, fillRule: 'evenodd' };
      }
      return { path: combined, fillRule: 'nonzero' };
    }
  }

  for (const r of regions) {
    combined.addPath(new Path2D(r.d));
  }
  return { path: combined, fillRule: 'nonzero' };
}
