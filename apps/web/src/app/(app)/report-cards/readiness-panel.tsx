'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ClipboardCheck } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useSchool } from '@/components/app-shell';
import { Skeleton } from '@/components/ui/skeleton';
import { IconTile, ToneBadge } from '@/components/ui-kit';
import { api, schoolHeader, unwrap } from '@/lib/api';

/** Daftar cek kesiapan rapor satu kelas: pengampu, akun guru, penilaian sumatif, dan ujian yang belum dikirim ke nilai. */
export function ReadinessPanel({ semesterId, classId }: { semesterId: string; classId: string }) {
  const t = useTranslations('reportCards.readiness');
  const { school } = useSchool();
  const [open, setOpen] = useState<boolean | null>(null);
  const q = useQuery({
    queryKey: ['report-readiness', school.schoolId, semesterId, classId],
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/report-cards/readiness', {
          params: { header: schoolHeader(school.schoolId), query: { semesterId, classId } },
        }),
      ),
  });
  const d = q.data;
  const noTeacher = d?.subjects.filter((s) => !s.teacherName) ?? [];
  const noAccount = d?.subjects.filter((s) => s.teacherName && !s.teacherLinked) ?? [];
  const notAssessed = d?.subjects.filter((s) => !s.assessed) ?? [];
  const exams = d?.exams ?? [];
  const issues = noTeacher.length + noAccount.length + notAssessed.length + exams.length;
  // Terbuka otomatis bila ada yang perlu dibereskan; pengguna tetap bisa menutup/membuka.
  const expanded = open ?? issues > 0;

  return (
    <section className="bg-card grid content-start gap-3 rounded-2xl border p-4" aria-labelledby="rc-ready">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="rc-ready-body"
        onClick={() => setOpen(!expanded)}
        className="focus-visible:ring-ring/50 -m-1 flex min-h-11 items-start gap-3 rounded-xl p-1 text-left outline-none focus-visible:ring-3"
      >
        <IconTile icon={ClipboardCheck} tone={issues ? 'amber' : 'emerald'} />
        <span className="min-w-0 flex-1">
          <span id="rc-ready" className="font-heading block text-lg font-semibold">
            {t('title')}
          </span>
          <span className="text-muted-foreground block text-sm">{t('hint')}</span>
        </span>
        {d && (
          <ToneBadge tone={issues ? 'amber' : 'emerald'} className="mt-1 shrink-0">
            {issues ? t('issues', { count: issues }) : t('allGood')}
          </ToneBadge>
        )}
        <ChevronDown
          aria-hidden
          className={`text-muted-foreground mt-2 size-5 shrink-0 transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div id="rc-ready-body" className="grid gap-4 text-sm">
          {q.isPending && <Skeleton className="h-24 w-full rounded-xl" />}
          {q.isError && <p className="text-destructive">{t('loadError')}</p>}
          {d && issues === 0 && <p className="text-muted-foreground">{t('allGoodBody')}</p>}
          <Group title={t('noTeacher')} hint={t('noTeacherHint')} href="/classes" link={t('toClasses')}>
            {noTeacher.map((s) => s.name)}
          </Group>
          <Group title={t('noAccount')} hint={t('noAccountHint')} href="/teachers" link={t('toTeachers')}>
            {noAccount.map((s) => `${s.name} — ${s.teacherName}`)}
          </Group>
          <Group title={t('notAssessed')} hint={t('notAssessedHint')} href="/grades" link={t('toGrades')}>
            {notAssessed.map((s) => (s.teacherName ? `${s.name} — ${s.teacherName}` : s.name))}
          </Group>
          {exams.length > 0 && (
            <div className="grid gap-1.5">
              <p className="font-medium">{t('examsPending')}</p>
              <p className="text-muted-foreground">{t('examsPendingHint')}</p>
              <ul className="grid gap-1">
                {exams.map((e) => (
                  <li key={e.examId}>
                    <Link
                      href={`/exams/${e.examId}/scores`}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {e.title}
                    </Link>{' '}
                    <span className="text-muted-foreground">· {t('submitted', { count: e.submitted })}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Group({
  title,
  hint,
  href,
  link,
  children,
}: {
  title: string;
  hint: string;
  href: string;
  link: string;
  children: string[];
}) {
  if (children.length === 0) return null;
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium">
          {title} <span className="text-muted-foreground tabular-nums">({children.length})</span>
        </p>
        <Link href={href} className="text-primary text-xs underline-offset-4 hover:underline">
          {link}
        </Link>
      </div>
      <p className="text-muted-foreground">{hint}</p>
      <ul className="flex flex-wrap gap-1.5">
        {children.map((c) => (
          <li key={c} className="bg-muted rounded-lg px-2 py-1 text-xs">
            {c}
          </li>
        ))}
      </ul>
    </div>
  );
}
