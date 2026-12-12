/**
 * Ekspor nilai rapor + tingkat ketercapaian TP satu kelas+mapel, untuk disalin ke templat impor nilai e-Rapor.
 * e-Rapor memakai T (tercapai) dan R (perlu peningkatan); nilai di bawah 100 wajib punya minimal satu R, nilai 100 tidak boleh punya R.
 * Ekspor menulis status apa adanya; pelanggaran aturan ditunjukkan di layar (`eraporIssue`) supaya guru membetulkannya di sistem.
 */

export interface EraporCellIn {
  achieved: boolean | null;
}

export type EraporIssue = 'need_not_achieved' | 'perfect_with_not_achieved';

/**
 * Pelanggaran aturan e-Rapor untuk satu murid, atau null bila aman (termasuk bila belum ada nilai rapor). `fullScore` = ambang
 * nilai penuh sekolah (bawaan 100, mengikuti templat e-Rapor).
 */
export function eraporIssue(
  final: number | null,
  cells: readonly EraporCellIn[],
  fullScore = 100,
): EraporIssue | null {
  if (final === null) return null;
  const hasR = cells.some((c) => c.achieved === false);
  if (Math.round(final) < fullScore) return hasR ? null : 'need_not_achieved';
  return hasR ? 'perfect_with_not_achieved' : null;
}

export interface EraporGradeRow {
  no: number;
  nisn: string;
  name: string;
  score: number | null;
  marks: ('T' | 'R' | '')[];
}

export function eraporGradeRows(
  students: readonly { name: string; nisn: string | null; cells: readonly EraporCellIn[] }[],
  finalOf: (index: number) => number | null,
): EraporGradeRow[] {
  // Urut nama (A–Z) agar mudah disalin ke templat e-Rapor yang juga urut nama.
  return students
    .map((s, i) => {
      const final = finalOf(i);
      return {
        no: 0,
        nisn: s.nisn ?? '',
        name: s.name,
        score: final === null ? null : Math.round(final),
        marks: s.cells.map((c): EraporGradeRow['marks'][number] =>
          c.achieved === null ? '' : c.achieved ? 'T' : 'R',
        ),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }))
    .map((row, i) => ({ ...row, no: i + 1 }));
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
  // Uraian TP panjang membuat baris 4 sangat tinggi; disembunyikan (bisa ditampilkan lagi di Excel), kode TP di baris 3 cukup.
  sheet.getRow(4).hidden = true;
  rows.forEach((r, i) => {
    sheet.getRow(5 + i).values = [r.no, r.nisn, r.name, r.score ?? '', ...r.marks];
  });
  return new Blob([await workbook.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
