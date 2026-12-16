'use client';

import { type QueryClient, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useSchool } from '@/components/app-shell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { downloadInterimPdf } from './pdf/download';
import { slugify } from './pdf/format';
import { loadPrintSetup } from './pdf/print';
import { reportSettingsKey } from './report-data';

export const today = () => new Date().toLocaleDateString('sv-SE');

/** Templat rapor sementara belum diatur? undefined = masih dimuat. */
export function useInterimMissing(enabled: boolean): boolean | undefined {
  const { school } = useSchool();
  const settings = useQuery({
    queryKey: reportSettingsKey(school.schoolId),
    enabled,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/report-cards/settings', { params: { header: schoolHeader(school.schoolId) } }),
      ),
  });
  return settings.data ? settings.data.interimTemplate === null : undefined;
}

/** Peringatan di dialog Unduh bila templat rapor sementara belum diatur. */
export function InterimMissingAlert() {
  const t = useTranslations('reportCards');
  const { can } = useSchool();
  return (
    <Alert>
      <AlertDescription>
        {t('interimMissing')}{' '}
        {can('report_card:manage') && (
          <Link
            href="/report-cards/settings?tab=interim"
            className="text-primary font-medium underline underline-offset-2"
          >
            {t('interimMissingLink')}
          </Link>
        )}
      </AlertDescription>
    </Alert>
  );
}

/**
 * Cetak rapor sementara satu kelas, atau satu murid bila `student` diisi. Kolom dan judul mengikuti templat di
 * pengaturan rapor; tanggal dari dialog Unduh.
 */
export async function downloadInterim(
  queryClient: QueryClient,
  schoolId: string,
  o: {
    semesterId: string;
    classId: string;
    className: string;
    semesterName: string;
    date: string;
    student: { studentId: string; name: string } | null;
  },
) {
  const data = unwrap(
    await api.GET('/v1/report-cards/interim', {
      params: { header: schoolHeader(schoolId), query: { semesterId: o.semesterId, classId: o.classId } },
    }),
  );
  const { kop } = await loadPrintSetup(queryClient, schoolId);
  const student = o.student;
  await downloadInterimPdf(
    student ? { ...data, students: data.students.filter((x) => x.id === student.studentId) } : data,
    o.date || today(),
    `rapor-sementara-${slugify(student ? student.name : o.className)}-${slugify(o.semesterName)}.pdf`,
    kop,
  );
}
