/** Ekspor TP satu ATP ke format impor TP e-Rapor: judul di baris 1, kepala tabel di baris 3, data mulai baris 4. */

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10 };

/** Tingkat e-Rapor berupa angka: "X" menjadi 10, "VII" menjadi 7; kode yang sudah angka atau tak dikenal dibiarkan. */
export function levelNumber(code: string | null): string {
  const c = (code ?? '').trim().toUpperCase();
  if (!/^[IVX]+$/.test(c)) return c;
  let total = 0;
  for (let i = 0; i < c.length; i++) {
    const v = ROMAN[c[i] as string] as number;
    const next = ROMAN[c[i + 1] as string] ?? 0;
    total += v < next ? -v : v;
  }
  return String(total);
}

export const ERAPOR_TP_MAX = 100;

export interface EraporTpRow {
  no: number;
  level: string;
  phase: string;
  semester: string;
  objective: string;
}

/** Baris ekspor, urut seperti ATP. Semester ditulis 1/2 menurut urutan tanggal mulai semester di tahun ajarannya. */
export function eraporTpRows(
  flow: { levelCode: string | null; phase: string | null },
  items: readonly { semesterId: string | null; objectiveDescription: string; outcomePhase: string }[],
  semesters: readonly { id: string; startsOn: string }[],
): EraporTpRow[] {
  const order = [...semesters].sort((a, b) => a.startsOn.localeCompare(b.startsOn)).map((s) => s.id);
  return items.map((item, i) => {
    const sem = item.semesterId ? order.indexOf(item.semesterId) : -1;
    return {
      no: i + 1,
      level: levelNumber(flow.levelCode),
      phase: flow.phase ?? item.outcomePhase,
      semester: sem >= 0 ? String(sem + 1) : '',
      objective: item.objectiveDescription.trim(),
    };
  });
}

export async function buildEraporTp(title: string, rows: readonly EraporTpRow[]): Promise<Blob> {
  const { Workbook } = await import('exceljs');
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('TP');
  sheet.columns = [{ width: 6 }, { width: 12 }, { width: 10 }, { width: 12 }, { width: 100 }];
  sheet.getCell('A1').value = title;
  sheet.getCell('A1').font = { bold: true };
  const head = sheet.getRow(3);
  head.values = [
    'NO',
    'TINGKAT',
    'FASE',
    'SEMESTER',
    `TUJUAN PEMBELAJARAN (Maximal ${ERAPOR_TP_MAX} Karakter)`,
  ];
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F81BD' } };
    cell.alignment = { horizontal: 'center' };
  });
  rows.forEach((r, i) => {
    const row = sheet.getRow(4 + i);
    row.values = [r.no, r.level, r.phase, r.semester, r.objective];
  });
  for (let r = 3; r < 4 + rows.length; r++) {
    sheet.getRow(r).eachCell({ includeEmpty: true }, (cell) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    });
  }
  return new Blob([await workbook.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
