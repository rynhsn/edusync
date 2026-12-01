export interface LiveClass {
  id: string;
  name: string;
  level: string;
  total: number;
  present: number;
  late: number;
  excused: number;
  sick: number;
  absent: number;
  notYet: number;
  lesson: { subjectName: string; periodNumber: number } | null;
  unfilled: number;
}

export type Seat = 'present' | 'late' | 'leave' | 'absent' | 'empty';

/** Batas kursi yang digambar per ruangan; kelas yang lebih besar diskalakan agar tetap muat. */
export const MAX_SEATS = 36;

/** Kursi per status, urut hadir → terlambat → izin/sakit → alpa → kosong (belum tiba). */
export function seats(c: LiveClass, max = MAX_SEATS): Seat[] {
  const n = Math.min(c.total, max);
  if (n === 0) return [];
  const scale = n / c.total;
  const parts: [Seat, number][] = [
    ['present', c.present],
    ['late', c.late],
    ['leave', c.excused + c.sick],
    ['absent', c.absent],
  ];
  const out: Seat[] = [];
  for (const [kind, count] of parts) {
    const k = Math.min(n - out.length, Math.round(count * scale));
    for (let i = 0; i < k; i++) out.push(kind);
  }
  while (out.length < n) out.push('empty');
  return out;
}

/** Persentase murid yang sudah datang (hadir + terlambat); null bila kelas kosong. */
export const arrivedPct = (c: LiveClass) =>
  c.total > 0 ? Math.round(((c.present + c.late) / c.total) * 100) : null;

/** Papan peringkat: kelas dengan porsi murid tepat waktu terbesar (minimal satu yang hadir), seri diurut nama. */
export function leaderboard(classes: readonly LiveClass[], top = 3): (LiveClass & { pct: number })[] {
  return classes
    .filter((c) => c.total > 0 && c.present > 0)
    .map((c) => ({ ...c, pct: Math.round((c.present / c.total) * 100) }))
    .sort((a, b) => b.pct - a.pct || a.name.localeCompare(b.name, 'id'))
    .slice(0, top);
}

/** Kelompokkan per tingkat (urutan API dipertahankan). */
export function byLevel(classes: readonly LiveClass[]): { level: string; classes: LiveClass[] }[] {
  const out: { level: string; classes: LiveClass[] }[] = [];
  for (const c of classes) {
    const last = out[out.length - 1];
    if (last && last.level === c.level) last.classes.push(c);
    else out.push({ level: c.level, classes: [c] });
  }
  return out;
}
