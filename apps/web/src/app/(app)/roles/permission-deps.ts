import {
  dependentsOf,
  PERMISSION_MODULE,
  type Permission,
  withPermissionRequirements,
} from '@edusync/contracts';

/** Centang `perm`: sertakan semua syaratnya. `added` = izin yang ikut ditambahkan (tanpa `perm` sendiri). */
export function tick(current: readonly string[], perm: Permission) {
  const have = new Set(current);
  const next = withPermissionRequirements([...current, perm]);
  return {
    permissions: [...new Set([...current, ...next])],
    added: next.filter((p) => p !== perm && !have.has(p)),
  };
}

/** Izin terpilih lain yang ikut tercabut bila `perm` dicabut. */
export function dependentsToRemove(current: readonly string[], perm: Permission): Permission[] {
  const have = new Set(current);
  return dependentsOf(perm).filter((p) => have.has(p));
}

export function untick(current: readonly string[], perm: Permission) {
  const gone = new Set<string>([perm, ...dependentsToRemove(current, perm)]);
  return current.filter((p) => !gone.has(p));
}

/** Modul berbayar yang belum aktif di sekolah untuk izin ini (null bila inti atau sudah aktif). */
export function inactiveModule(perm: Permission, hasModule: (m: string) => boolean): string | null {
  const m = PERMISSION_MODULE[perm];
  return m && !hasModule(m) ? m : null;
}
