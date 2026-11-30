import { type Predicate, type PredicateSettings, predicateOf } from './grading';

/** Label gabungan rapor satu mapel (dari alokasi kurikulum) dan JP mingguannya sebagai bobot. */
export interface ReportGroupInfo {
  label: string;
  weeklyPeriods: number | null;
}

export interface ReportGroupRow {
  id: string;
  name: string;
  final: number | null;
  kkm: number;
  predicate?: Predicate | null;
  description?: string | null;
  /** Deskripsi baris ini ditulis manual: bila ia wakil gabungan, deskripsinya dipakai apa adanya. */
  manual?: boolean;
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Rata-rata berbobot JP bila semua anggota punya JP > 0, selain itu rata-rata biasa. */
function average(values: number[], periods: (number | null)[], weighted: boolean) {
  const w = periods.map((p) => (weighted ? (p as number) : 1));
  const total = w.reduce((a, b) => a + b, 0);
  return values.reduce((sum, v, i) => sum + v * (w[i] as number), 0) / total;
}

/**
 * Gabungkan baris mapel yang berlabel sama menjadi satu baris bernama label. Baris wakil = anggota pertama menurut urutan
 * masukan (id nyata tetap dipakai agar snapshot dan narasi tetap berkait) dan baris gabungan menempati posisinya. Nilai akhir
 * dan KKM = rata-rata berbobot JP mingguan (JP semua anggota bernilai > 0) atau rata-rata biasa; anggota tanpa nilai dilewati.
 * Predikat dihitung ulang dari nilai gabungan. Tanpa label, baris tidak berubah.
 */
export function mergeReportGroups<T extends ReportGroupRow>(
  rows: T[],
  groups: ReadonlyMap<string, ReportGroupInfo>,
  settings: PredicateSettings,
): T[] {
  const out: T[] = [];
  const done = new Set<string>();
  for (const row of rows) {
    const info = groups.get(row.id);
    if (!info) {
      out.push(row);
      continue;
    }
    if (done.has(info.label)) continue;
    done.add(info.label);
    const members = rows.filter((r) => groups.get(r.id)?.label === info.label);
    const periods = (r: T) => groups.get(r.id)?.weeklyPeriods ?? null;
    const graded = members.filter((m) => m.final !== null);
    const basis = graded.length ? graded : members;
    const weighted = basis.every((m) => (periods(m) ?? 0) > 0);
    const final = graded.length
      ? round2(
          average(
            graded.map((m) => m.final as number),
            graded.map(periods),
            weighted,
          ),
        )
      : null;
    const kkm = Math.round(
      average(
        basis.map((m) => m.kkm),
        basis.map(periods),
        weighted,
      ),
    );
    const descs = members.filter((m) => m.description);
    const description = row.manual
      ? (row.description ?? null)
      : descs.length
        ? descs.map((m) => `${m.name}: ${m.description}`).join('; ')
        : null;
    out.push({
      ...row,
      name: info.label,
      final,
      kkm,
      predicate: final === null ? null : predicateOf(final, settings),
      description,
    });
  }
  return out;
}
