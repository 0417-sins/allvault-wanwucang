import type { PhysicalAsset } from '../../types/vault';
export function matches(a:PhysicalAsset, q:string) {
  return [a.name,a.brand,a.category,a.notes,...Object.values(a.location)].join(' ').toLowerCase().includes(q.trim().toLowerCase());
}


