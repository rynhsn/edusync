'use client';

import { useQuery } from '@tanstack/react-query';
import { ClipboardCheck } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useSchool } from '@/components/app-shell';
import { api, schoolHeader, unwrap } from '@/lib/api';

/** Tugas mengawas ujian milik guru yang login pada hari ini; tidak tampil bila tidak ada tugas. */
export function MyProctorDutiesCard() {
  const t = useTranslations('examProctors');
  const { school, can } = useSchool();
  const duties = useQuery({
    queryKey: ['exam-proctors-mine-today', school.schoolId],
    enabled: can('exam:read'),
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/exam/proctors/mine', {
          params: { header: schoolHeader(school.schoolId), query: {} },
        }),
      ),
  });
  const list = duties.data ?? [];
  if (list.length === 0) return null;
  return (
    <section className="bg-card grid gap-2 rounded-2xl border p-4" aria-labelledby="mpd-title">
      <h2 id="mpd-title" className="flex items-center gap-2 text-base font-semibold">
        <ClipboardCheck className="size-4" aria-hidden /> {t('cardTitle')}
      </h2>
      <ul className="grid gap-2">
        {list.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              <span className="font-medium tabular-nums">
                {d.startsAt}-{d.endsAt}
              </span>{' '}
              {d.placeName}
              <span className="text-muted-foreground"> · {d.exams.map((e) => e.subjectName).join(', ')}</span>
            </span>
            <Link
              href={`/exams/proctors/${d.id}`}
              className="text-primary text-sm font-medium underline-offset-4 hover:underline"
            >
              {t('fillAttendance')}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
