// The vendor risk quadrant (Sheet 11): each live vendor placed by how much the organisation
// depends on it and how exposed the organisation is through it. Both scores come from the
// inherent risk answers on Sheet 03, so the quadrant moves as those answers do.
import type { Any } from './ui';

/** the inherent risk factors on each axis */
export const DEPENDENCE = ['impact', 'subst', 'spend'];
export const EXPOSURE = ['data', 'access', 'reg', 'jur'];

/** top left, top right, bottom left, bottom right */
export const RISK_ZONES = [
  { key: 'exposure', name: 'Contain', note: 'cut the data and access they hold', shade: undefined },
  { key: 'strategic', name: 'Manage closely', note: 'deep diligence, firm terms, tested exit', shade: 'act' as const },
  { key: 'routine', name: 'Standard care', note: 'light diligence on the cycle', shade: 'good' as const },
  { key: 'continuity', name: 'Secure supply', note: 'second source or exit plan', shade: undefined }];

export interface VendorPlace {
  id: string; dependence: number; exposure: number; zone: number;
  /** the answers behind each score, for the table */
  dWhy: string[]; eWhy: string[]; assumed: string[];
}

function part(A: Any, rows: Any[], keys: string[]) {
  let got = 0, max = 0;
  const why: string[] = [];
  keys.forEach(k => {
    const f = A.FACTORS.find((x: Any) => x.k === k), r = rows.find((x: Any) => x.k === k);
    if (!f || !r) return;
    max += Math.max(...Object.values(f.pts as Record<string, number>)) * f.w;
    got += r.score;
    why.push(f.name + ': ' + r.answer + (r.assumed ? ' (assumed)' : ''));
  });
  return { v: max ? Math.round(got / max * 100) : 0, why };
}

export function vendorPlace(A: Any, vid: string): VendorPlace {
  const I = A.inherent(vid), d = part(A, I.rows, DEPENDENCE), e = part(A, I.rows, EXPOSURE);
  return { id: vid, dependence: d.v, exposure: e.v, zone: (e.v >= 50 ? 0 : 2) + (d.v >= 50 ? 1 : 0), dWhy: d.why, eWhy: e.why, assumed: I.assumed };
}
