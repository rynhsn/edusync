import { describe, expect, it } from 'vitest';
import { buildEraporTp, eraporTpRows, levelNumber } from './erapor-tp';

describe('levelNumber', () => {
  it('mengubah angka Romawi dan membiarkan angka biasa', () => {
    expect(['X', 'XI', 'XII', 'VII', 'IX', '8', null].map(levelNumber)).toEqual([
      '10',
      '11',
      '12',
      '7',
      '9',
      '8',
      '',
    ]);
  });
});

describe('eraporTpRows', () => {
  it('menomori urut, memetakan semester menurut tanggal mulai, dan memakai fase CP bila ATP tanpa fase', () => {
    const rows = eraporTpRows(
      { levelCode: 'X', phase: null },
      [
        { semesterId: 'genap', objectiveDescription: ' TP satu ', outcomePhase: 'E' },
        { semesterId: null, objectiveDescription: 'TP dua', outcomePhase: 'E' },
        { semesterId: 'ganjil', objectiveDescription: 'TP tiga', outcomePhase: 'E' },
      ],
      [
        { id: 'genap', startsOn: '2027-01-04' },
        { id: 'ganjil', startsOn: '2026-07-13' },
      ],
    );
    expect(rows).toEqual([
      { no: 1, level: '10', phase: 'E', semester: '2', objective: 'TP satu' },
      { no: 2, level: '10', phase: 'E', semester: '', objective: 'TP dua' },
      { no: 3, level: '10', phase: 'E', semester: '1', objective: 'TP tiga' },
    ]);
  });
});

describe('buildEraporTp', () => {
  it('menaruh judul di baris 1, kepala di baris 3, dan data mulai baris 4', async () => {
    const blob = await buildEraporTp('FORMAT IMPORT TP MTK', [
      { no: 1, level: '7', phase: 'D', semester: '1', objective: 'Menjumlahkan bilangan bulat' },
    ]);
    const { Workbook } = await import('exceljs');
    const wb = new Workbook();
    await wb.xlsx.load(await blob.arrayBuffer());
    const sheet = wb.worksheets[0];
    expect(sheet?.getCell('A1').value).toBe('FORMAT IMPORT TP MTK');
    expect(sheet?.getRow(3).values).toEqual([
      undefined,
      'NO',
      'TINGKAT',
      'FASE',
      'SEMESTER',
      'TUJUAN PEMBELAJARAN (Maximal 100 Karakter)',
    ]);
    expect(sheet?.getRow(4).values).toEqual([undefined, 1, '7', 'D', '1', 'Menjumlahkan bilangan bulat']);
  });
});
