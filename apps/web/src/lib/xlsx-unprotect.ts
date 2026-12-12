import JSZip from 'jszip';

// Hapus kunci sheet (<sheetProtection …/>) tanpa menyentuh isi lain, agar format/dropdown templat tetap utuh.
const SHEET_LOCK = /<sheetProtection\b[^>]*?(?:\/>|>[\s\S]*?<\/sheetProtection>)/g;

/** Buka proteksi semua sheet berkas .xlsx; `sheets` = jumlah sheet yang tadinya terkunci. */
export async function unprotectXlsx(file: Blob): Promise<{ blob: Blob; sheets: number }> {
  const zip = await JSZip.loadAsync(file);
  let sheets = 0;
  for (const name of Object.keys(zip.files)) {
    if (!/^xl\/worksheets\/[^/]+\.xml$/.test(name)) continue;
    const xml = await zip.file(name)!.async('string');
    const next = xml.replace(SHEET_LOCK, '');
    if (next === xml) continue;
    sheets++;
    zip.file(name, next);
  }
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  return { blob, sheets };
}
