/** Prota dan Promes dihitung dari ATP: urutan item, minggu, JP, dan semester. */

export interface DocItem {
  objectiveCode: string | null;
  objectiveDescription: string;
  weeks: number | null;
  periods: number | null;
  semesterId: string | null;
}
export interface DocSemester {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
}

export interface ProtaGroup {
  semesterName: string;
  items: DocItem[];
  weeks: number;
  periods: number;
}

const sum = (xs: readonly DocItem[], k: 'weeks' | 'periods') => xs.reduce((n, i) => n + (i[k] ?? 0), 0);

/** Prota: item ATP dikelompokkan per semester (urut tanggal mulai), item tanpa semester terakhir. */
export function protaGroups(items: readonly DocItem[], semesters: readonly DocSemester[]): ProtaGroup[] {
  const ordered = [...semesters].sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  const known = new Set(ordered.map((s) => s.id));
  const groups = ordered.map((s) => ({
    semesterName: s.name,
    items: items.filter((i) => i.semesterId === s.id),
  }));
  groups.push({ semesterName: '', items: items.filter((i) => !i.semesterId || !known.has(i.semesterId)) });
  return groups
    .filter((g) => g.items.length > 0)
    .map((g) => ({ ...g, weeks: sum(g.items, 'weeks'), periods: sum(g.items, 'periods') }));
}

export const PROMES_WEEKS = 5;
export interface PromesMonth {
  key: string; // YYYY-MM
  month: number; // 1–12
  year: number;
}
export interface PromesRow {
  item: DocItem;
  /** "YYYY-MM:w" (w = minggu ke-0..4 dalam bulan) → JP minggu itu. */
  cells: Map<string, number>;
}
export interface PromesSheet {
  semester: DocSemester;
  months: PromesMonth[];
  rows: PromesRow[];
}

const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
};
const keyOf = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

/**
 * Promes: minggu tiap TP ditaruh berurutan mulai tanggal mulai semester, lalu dipetakan ke bulan dan minggu ke-n.
 * shortcut: libur dan pekan ujian tidak dilewati (minggu efektif = minggu kalender), cukup untuk draf yang diedit guru.
 */
export function promesSheets(items: readonly DocItem[], semesters: readonly DocSemester[]): PromesSheet[] {
  return [...semesters]
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn))
    .map((semester) => {
      const start = parse(semester.startsOn);
      const end = parse(semester.endsOn);
      const months: PromesMonth[] = [];
      for (const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1)); d <= end; ) {
        months.push({ key: keyOf(d), month: d.getUTCMonth() + 1, year: d.getUTCFullYear() });
        d.setUTCMonth(d.getUTCMonth() + 1);
      }
      let week = 0;
      const rows = items
        .filter((i) => i.semesterId === semester.id)
        .map((item) => {
          const cells = new Map<string, number>();
          const n = item.weeks ?? 0;
          const perWeek = n > 0 && item.periods ? Math.round((item.periods / n) * 10) / 10 : 0;
          for (let k = 0; k < n; k++, week++) {
            const d = new Date(start.getTime() + week * 7 * 86_400_000);
            if (d > end) d.setTime(end.getTime());
            cells.set(
              `${keyOf(d)}:${Math.min(Math.floor((d.getUTCDate() - 1) / 7), PROMES_WEEKS - 1)}`,
              perWeek,
            );
          }
          return { item, cells };
        });
      return { semester, months, rows };
    })
    .filter((s) => s.rows.length > 0);
}
