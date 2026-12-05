'use client';

import { useQuery } from '@tanstack/react-query';
import { ClipboardCheck } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useSchool } from '@/components/app-shell';
import { PageBody, PageHeader } from '@/components/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyPanel } from '@/components/ui-kit';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { cn } from '@/lib/utils';
import { dayLabel } from '../fmt';

/** Jadwal mengawas ujian milik guru yang login: mulai dari hari ini, bisa dimajukan lewat tanggal awal. */
export function MineView() {
  const t = useTranslations('examProctors');
  const locale = useLocale();
  const { school } = useSchool();
  const today = new Date().toLocaleDateString('en-CA');
  const [from, setFrom] = useState(today);
  const duties = useQuery({
    queryKey: ['exam-proctors-mine', school.schoolId, from],
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/exam/proctors/mine', {
          params: { header: schoolHeader(school.schoolId), query: { from, to: '2099-12-31' } },
        }),
      ),
  });
  const list = duties.data ?? [];
  return (
    <PageBody>
      <PageHeader title={t('myTitle')} description={t('mySubtitle')} />
      <div className="grid max-w-xs content-start gap-2">
        <Label htmlFor="mpd-from">{t('fromDate')}</Label>
        <Input id="mpd-from" type="date" value={from} onChange={(e) => setFrom(e.target.value || today)} />
      </div>
      {duties.isError && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{t('loadError')}</AlertDescription>
        </Alert>
      )}
      {duties.isPending ? (
        <Skeleton className="h-32 rounded-2xl" />
      ) : list.length === 0 ? (
        <EmptyPanel icon={ClipboardCheck} tone="violet" title={t('myEmptyTitle')} body={t('myEmptyBody')} />
      ) : (
        <ul className="grid content-start gap-2">
          {list.map((d) => (
            <li
              key={d.id}
              className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {dayLabel(d.date, locale)} ·{' '}
                  <span className="tabular-nums">
                    {d.startsAt}-{d.endsAt}
                  </span>
                </p>
                <p className="text-sm">
                  {t(d.placeKind === 'room' ? 'room' : 'class')} {d.placeName}
                </p>
                <p className="text-muted-foreground text-xs">
                  {d.eventTitle} · {d.exams.map((e) => e.subjectName).join(', ') || t('noExams')} ·{' '}
                  {t('students', { n: d.studentCount })}
                </p>
              </div>
              <Link href={`/exams/proctors/${d.id}`} className={cn(buttonVariants({ variant: 'outline' }))}>
                {t('fillAttendance')}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageBody>
  );
}
