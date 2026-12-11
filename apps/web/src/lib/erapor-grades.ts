/**
 * Ekspor nilai rapor + tingkat ketercapaian TP satu kelas+mapel, untuk disalin ke templat impor nilai e-Rapor.
 * e-Rapor memakai T (tercapai) dan R (perlu peningkatan); nilai di bawah 100 wajib punya minimal satu R, nilai 100 tidak boleh punya R.
 */

export interface EraporCellIn {
  achieved: boolean | null;
  percent: number | null;
}

export interface EraporGradeRow {
  no: number;
  nisn: string;
  name: string;
  score: number | null;
  marks: ('T' | 'R' | '')[];
  /** TP yang ditandai R otomatis agar valid di e-Rapor (indeks kolom TP), atau null. */
  autoR: number | null;
}

export function eraporGradeRows(
  students: readonly { name: string; nisn: string | null; cells: readonly EraporCellIn[] }[],
  finalOf: (index: number) => number | null,
): EraporGradeRow[] {
  return students.map((s, i) => {
    const final = finalOf(i);
    const score = final === null ? null : Math.round(final);
    const marks = s.cells.map((c) => (c.achieved === null ? '' : c.achieved ? 'T' : 'R'));
    let autoR: number | null = null;
    if (score !== null && score < 100 && !marks.includes('R')) {
      // TP tercapai dengan persen terendah menjadi R; tanpa persen (keputusan guru saja) dipakai paling akhir.
      s.cells.forEach((c, j) => {
        if (marks[j] !== 'T') return;
        const p = c.percent ?? Number.POSITIVE_INFINITY;
        const best = autoR === null ? null : (s.cells[autoR]?.percent ?? Number.POSITIVE_INFINITY);
        if (best === null || p < best) autoR = j;
      });
      if (autoR !== null) marks[autoR] = 'R';
    }
    return { no: i + 1, nisn: s.nisn ?? '', name: s.name, score, marks, autoR };
  });
}

export async function buildEraporGrades(
  title: string,
  objectives: readonly { code: string | null; description: string }[],
  rows: readonly EraporGradeRow[],
): Promise<Blob> {
  const { Workbook } = await import('exceljs');
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Nilai');
  sheet.columns = [
    { width: 5 },
    { width: 14 },
    { width: 36 },
    { width: 10 },
    ...objectives.map(() => ({ width: 14 })),
  ];
  sheet.getCell('A1').value = title;
  sheet.getCell('A1').font = { bold: true };
  sheet.getRow(3).values = [
    'NO',
    'NISN',
    'NAMA SISWA',
    'NILAI RAPOR',
    ...objectives.map((o) => o.code ?? ''),
  ];
  sheet.getRow(4).values = ['', '', '', '', ...objectives.map((o) => o.description)];
  for (const r of [3, 4]) {
    const row = sheet.getRow(r);
    row.font = { bold: r === 3 };
    row.alignment = { wrapText: true, vertical: 'top' };
  }
  const yellow = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFFFF2CC' } };
  rows.forEach((r, i) => {
    const row = sheet.getRow(5 + i);
    row.values = [r.no, r.nisn, r.name, r.score ?? '', ...r.marks];
    if (r.autoR !== null) row.getCell(5 + r.autoR).fill = yellow;
  });
  return new Blob([await workbook.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
