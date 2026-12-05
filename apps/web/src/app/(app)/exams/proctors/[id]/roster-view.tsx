'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { PageBody, PageHeader } from '@/components/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { SERVER_MESSAGE_CODES } from '../fmt';

/** Kehadiran peserta di satu ruang/kelas pengawasan; centang = hadir, dicatat langsung per murid. */
export function RosterView({ id }: { id: string }) {
  const t = useTranslations('examProctors');
  const te = useTranslations();
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const key = ['exam-proctor-roster', school.schoolId, id];
  const [error, setError] = useState<string | null>(null);

  const roster = useQuery({
    queryKey: key,
    queryFn: async () =>
      unwrap(await api.GET('/v1/exam/proctors/{id}/roster', { params: { ...header, path: { id } } })),
  });
  const mark = useMutation({
    mutationFn: async (r: { examId: string; studentId: string; absent: boolean }) =>
      unwrap(
        await api.PUT('/v1/exam/proctors/{id}/roster', {
          params: { ...header, path: { id } },
          body: { records: [r] },
        }),
      ),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (e) => {
      const msg =
        e instanceof ApiError && SERVER_MESSAGE_CODES.includes(e.code ?? '') ? e.message : te(errorKey(e));
      setError(msg);
      toast.error(msg);
      queryClient.invalidateQueries({ queryKey: key });
    },
  });

  const data = roster.data;
  const rows = data?.rows ?? [];
  const absentCount = rows.filter((r) => r.absent).length;
  return (
    <PageBody>
      <PageHeader
        title={
          data
            ? `${data.proctor.placeName} · ${data.proctor.startsAt}-${data.proctor.endsAt}`
            : t('rosterTitle')
        }
        description={
          data ? `${data.proctor.date} · ${data.exams.map((e) => e.subjectName).join(', ')}` : undefined
        }
        actions={
          <Link
            href="/exams/proctors/mine"
            className="text-primary inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden /> {t('backToMine')}
          </Link>
        }
      />
      {(roster.isError || error) && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error ?? t('loadError')}</AlertDescription>
        </Alert>
      )}
      {roster.isPending ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('rosterEmpty')}</p>
      ) : (
        <>
          <p className="text-muted-foreground text-sm" aria-live="polite">
            {t('rosterSummary', { present: rows.length - absentCount, absent: absentCount })}
          </p>
          <ul className="grid content-start gap-2">
            {rows.map((r) => {
              const cid = `rs-${r.examId}-${r.studentId}`;
              return (
                <li
                  key={`${r.examId}:${r.studentId}`}
                  className="bg-card flex items-center gap-3 rounded-xl border p-3"
                >
                  <Checkbox
                    id={cid}
                    checked={!r.absent}
                    disabled={mark.isPending || (r.started && !r.absent)}
                    onCheckedChange={(v) =>
                      mark.mutate({ examId: r.examId, studentId: r.studentId, absent: v !== true })
                    }
                  />
                  <label htmlFor={cid} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{r.name}</span>
                    <span className="text-muted-foreground block text-xs">
                      {r.className}
                      {r.nis && ` · ${r.nis}`} · {r.subjectName}
                    </span>
                  </label>
                  {r.submitted ? (
                    <Badge variant="secondary">{t('cbtSubmitted')}</Badge>
                  ) : r.started ? (
                    <Badge variant="secondary">{t('cbtStarted')}</Badge>
                  ) : null}
                  {r.absent && <Badge variant="destructive">{t('absent')}</Badge>}
                </li>
              );
            })}
          </ul>
          <p className="text-muted-foreground text-xs">{t('rosterHint')}</p>
        </>
      )}
    </PageBody>
  );
}
