import type { ReportLayout } from '@edusync/contracts';
import type { DocumentProps } from '@react-pdf/renderer';
import { createElement, type ReactElement } from 'react';
import { buildExport, saveBlob } from '@/lib/sheet';
import { buildLedgerRows, ledgerWidths, reportCardFileName, safeSheetName } from './format';
import type { InterimData } from './interim-pdf';
import type { KopSource } from './layout-pdf';
import type { PrintSetup } from './print';
import type { SignLabels } from './report-card-pdf';
import type { SupplementData } from './supplement-pdf';
import type { RecapClass, ReportCardDoc } from './types';

/** Buat blob PDF dari satu atau banyak rapor. react-pdf dimuat saat dipakai agar tidak membebani bundel awal. */
async function renderPdf(docs: ReportCardDoc[], labels?: SignLabels, print: PrintSetup = {}): Promise<Blob> {
  const [{ pdf }, { ReportCardDocument }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('./report-card-pdf'),
  ]);
  // ReportCardDocument merender <Document>, tipe elemen react-pdf mengharapkan DocumentProps.
  const element = createElement(ReportCardDocument, {
    docs,
    labels,
    ...print,
  }) as unknown as ReactElement<DocumentProps>;
  return pdf(element).toBlob();
}

/** Unduh rapor satu siswa: rapor-{nama-siswa}-{semester}.pdf. */
export async function downloadReportCardPdf(
  doc: ReportCardDoc,
  labels?: SignLabels,
  print?: PrintSetup,
): Promise<void> {
  saveBlob(await renderPdf([doc], labels, print), reportCardFileName(doc.student.name, doc.semester.name));
}

/** Unduh satu PDF berisi rapor banyak siswa, urutan halaman sesuai `docs`. */
export async function downloadClassReportCardsPdf(
  docs: ReportCardDoc[],
  fileName: string,
  labels?: SignLabels,
  print?: PrintSetup,
): Promise<void> {
  if (docs.length === 0) return;
  saveBlob(await renderPdf(docs, labels, print), fileName);
}

/** Unduh rapor sementara satu kelas, satu halaman per murid. */
export async function downloadInterimPdf(
  data: InterimData,
  date: string,
  fileName: string,
  kop: KopSource,
): Promise<void> {
  if (data.students.length === 0) return;
  const [{ pdf }, { InterimDocument }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('./interim-pdf'),
  ]);
  const element = createElement(InterimDocument, {
    data,
    date,
    kop,
  }) as unknown as ReactElement<DocumentProps>;
  saveBlob(await pdf(element).toBlob(), fileName);
}

/** Unduh Pelengkap Rapor (lima halaman per murid). */
export async function downloadSupplementPdf(
  data: SupplementData,
  print: { kop: KopSource; layout: ReportLayout },
  printDate: string,
  fileName: string,
): Promise<void> {
  if (data.students.length === 0) return;
  const [{ pdf }, { SupplementDocument }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('./supplement-pdf'),
  ]);
  const element = createElement(SupplementDocument, {
    data,
    printDate,
    ...print,
  }) as unknown as ReactElement<DocumentProps>;
  saveBlob(await pdf(element).toBlob(), fileName);
}

/** Unduh leger Excel: No, Nama, NIS, nilai akhir tiap mapel, Rata-rata. */
export async function exportLedgerExcel(
  recap: RecapClass,
  meta: { schoolName: string; className: string; semesterName: string; fileName: string },
): Promise<void> {
  const { headers, rows } = buildLedgerRows(recap);
  const blob = await buildExport(safeSheetName(`Leger ${meta.className}`), headers, rows, {
    textColumns: [3],
    widths: ledgerWidths(recap),
  });
  saveBlob(blob, meta.fileName);
}
