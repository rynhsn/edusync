'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { FormDialog } from '@/components/form-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { downloadInterimPdf } from './pdf/download';
import { slugify } from './pdf/format';
import { loadPrintSetup } from './pdf/print';
import { reportSettingsKey } from './report-data';

const today = () => new Date().toLocaleDateString('sv-SE');

/**
 * Cetak rapor sementara satu kelas, atau satu murid bila `student` diisi. Kolom dan judul mengikuti templat di pengaturan
 * rapor; di sini hanya tanggal.
 */
export function InterimDialog({
  open,
  onClose,
  semesterId,
  classId,
  className,
  semesterName,
  student,
}: {
  open: boolean;
  onClose: () => void;
  semesterId: string;
  classId: string;
  className: string;
  semesterName: string;
  student?: { studentId: string; name: string } | null;
}) {
  const t = useTranslations('reportCards');
  const te = useTranslations();
  const { school, can } = useSchool();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const settings = useQuery({
    queryKey: reportSettingsKey(school.schoolId),
    enabled: open,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/report-cards/settings', { params: { header: schoolHeader(school.schoolId) } }),
      ),
  });
  const missing = settings.data ? settings.data.interimTemplate === null : false;

  async function submit() {
    setError(null);
    try {
      const data = unwrap(
        await api.GET('/v1/report-cards/interim', {
          params: { header: schoolHeader(school.schoolId), query: { semesterId, classId } },
        }),
      );
      const { kop } = await loadPrintSetup(queryClient, school.schoolId);
      await downloadInterimPdf(
        student ? { ...data, students: data.students.filter((x) => x.id === student.studentId) } : data,
        date || today(),
        `rapor-sementara-${slugify(student ? student.name : className)}-${slugify(semesterName)}.pdf`,
        kop,
      );
      toast.success(t('interimDone'));
    } catch (e) {
      setError(te(errorKey(e)));
      throw e;
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setError(null);
          onClose();
        }
      }}
      title={t('interimTitle')}
      description={student ? t('interimHintOne', { name: student.name }) : t('interimHint', { className })}
      submitLabel={t('interimDownload')}
      disabled={!settings.data || missing}
      error={error}
      onSubmit={submit}
    >
      {missing ? (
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
      ) : (
        <div className="grid gap-2">
          <Label htmlFor="interim-date">{t('interimDate')}</Label>
          <Input id="interim-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      )}
    </FormDialog>
  );
}
