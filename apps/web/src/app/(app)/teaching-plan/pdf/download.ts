import type { DocumentProps } from '@react-pdf/renderer';
import type { QueryClient } from '@tanstack/react-query';
import { createElement, type ReactElement } from 'react';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { saveBlob } from '@/lib/sheet';
import { loadSchoolKop } from '../../report-cards/pdf/print';
import type { DocSign, FlowDocsProps, PlanDocProps } from './teaching-docs-pdf';

/** Kop, kota, dan kepala sekolah untuk dokumen perangkat ajar; bagian yang gagal dimuat dibiarkan kosong. */
export async function loadDocContext(qc: QueryClient, schoolId: string, teacher: string | null) {
  const params = { header: schoolHeader(schoolId) };
  const [kop, settings] = await Promise.all([
    loadSchoolKop(qc, schoolId),
    // Pengaturan rapor butuh izin baca rapor; tanpa itu nama kepala sekolah dikosongkan untuk diisi tangan.
    api
      .GET('/v1/report-cards/settings', { params })
      .then(unwrap)
      .catch(() => null),
  ]);
  const principal =
    settings?.signerPrincipal ??
    (settings?.principalName ? { name: settings.principalName, nip: settings.principalNip } : null);
  const sign: DocSign = {
    city: settings?.city ?? null,
    date: new Date().toISOString().slice(0, 10),
    principal,
    teacher,
  };
  return { kop, sign, schoolName: kop?.name ?? '' };
}

const slug = (x: string) =>
  x
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** react-pdf dimuat saat dipakai agar tidak membebani bundel awal. */
async function render(make: (m: typeof import('./teaching-docs-pdf')) => ReactElement): Promise<Blob> {
  const [{ pdf }, mod] = await Promise.all([import('@react-pdf/renderer'), import('./teaching-docs-pdf')]);
  return pdf(make(mod) as ReactElement<DocumentProps>).toBlob();
}

export async function downloadFlowDocs(props: FlowDocsProps) {
  const blob = await render((m) => createElement(m.FlowDocsPdf, props));
  const lvl = props.flow.levelCode ? `-${slug(props.flow.levelCode)}` : '';
  saveBlob(blob, `atp-prota-promes-${slug(props.flow.subjectName)}${lvl}.pdf`);
}

export async function downloadPlanDoc(props: PlanDocProps) {
  const blob = await render((m) => createElement(m.PlanPdf, props));
  saveBlob(blob, `modul-ajar-${slug(props.plan.title)}.pdf`);
}
