import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { unprotectXlsx } from './xlsx-unprotect';

const sheet = (lock: string) =>
  `<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData>${lock}<pageMargins/></worksheet>`;

describe('unprotectXlsx', () => {
  it('menghapus sheetProtection di semua sheet dan membiarkan isi lain', async () => {
    const zip = new JSZip();
    zip.file('xl/worksheets/sheet1.xml', sheet('<sheetProtection password="E249" sheet="1"/>'));
    zip.file('xl/worksheets/sheet2.xml', sheet('<sheetProtection sheet="1" objects="1"></sheetProtection>'));
    zip.file('xl/worksheets/sheet3.xml', sheet(''));
    zip.file('xl/workbook.xml', '<workbook/>');
    const { blob, sheets } = await unprotectXlsx(await zip.generateAsync({ type: 'blob' }));
    expect(sheets).toBe(2);
    const out = await JSZip.loadAsync(blob);
    for (const n of [1, 2, 3]) {
      const xml = await out.file(`xl/worksheets/sheet${n}.xml`)!.async('string');
      expect(xml).toBe(sheet(''));
    }
    expect(await out.file('xl/workbook.xml')!.async('string')).toBe('<workbook/>');
  });
});
