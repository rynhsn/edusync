'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Plus, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormDialog } from '@/components/form-dialog';
import { PageBody, PageHeader } from '@/components/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyPanel } from '@/components/ui-kit';
import { ApiError, api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { dayLabel, SERVER_MESSAGE_CODES } from './fmt';

interface Target {
  date: string;
  startsAt: string;
  endsAt: string;
  kind: 'room' | 'class';
  placeId: string;
  placeName: string;
}

/** Penugasan pengawas ujian per masa ujian: tanggal, sesi, lalu ruang (atau kelas bila sekolah tanpa ruang). */
export function ProctorsView() {
  const t = useTranslations('examProctors');
  const te = useTranslations();
  const locale = useLocale();
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const [periodId, setPeriodId] = useState('');
  const [target, setTarget] = useState<Target | null>(null);
  const [teacherId, setTeacherId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);

  const periods = useQuery({
    queryKey: ['exam-periods', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/exam/periods', { params: header })),
  });
  const list = periods.data ?? [];
  const eventId = periodId || list[0]?.id || '';
  const key = ['exam-proctor-sessions', school.schoolId, eventId];
  const sessions = useQuery({
    queryKey: key,
    enabled: !!eventId,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/exam/periods/{eventId}/sessions', { params: { ...header, path: { eventId } } }),
      ),
  });

  const assign = useMutation({
    mutationFn: async () => {
      if (!target) return null;
      return unwrap(
        await api.POST('/v1/exam/proctors', {
          params: header,
          body: {
            eventId,
            date: target.date,
            startsAt: target.startsAt,
            endsAt: target.endsAt,
            teacherId,
            ...(target.kind === 'room' ? { roomId: target.placeId } : { classId: target.placeId }),
          },
        }),
      );
    },
    onSuccess: () => {
      toast.success(t('assigned'));
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (e) =>
      setError(
        e instanceof ApiError && SERVER_MESSAGE_CODES.includes(e.code ?? '') ? e.message : te(errorKey(e)),
      ),
  });
  const remove = useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.DELETE('/v1/exam/proctors/{id}', { params: { ...header, path: { id } } })),
    onSuccess: () => {
      toast.success(t('removed'));
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  const data = sessions.data;
  return (
    <PageBody>
      <PageHeader title={t('title')} description={t('subtitle')} />

      <FormDialog
        open={!!target}
        onOpenChange={(o) => {
          if (!o) setTarget(null);
        }}
        title={t('assignTitle', { place: target?.placeName ?? '' })}
        description={
          target ? `${dayLabel(target.date, locale)} · ${target.startsAt}-${target.endsAt}` : undefined
        }
        submitLabel={t('assign')}
        error={error}
        onSubmit={async () => {
          if (!teacherId) {
            setError(t('pickTeacherFirst'));
            throw new Error('teacher_required');
          }
          await assign.mutateAsync();
        }}
      >
        <div className="grid content-start gap-2">
          <Label htmlFor="ep-teacher">{t('teacher')}</Label>
          <SelectField
            id="ep-teacher"
            value={teacherId}
            placeholder={t('pickTeacher')}
            onChange={(e) => setTeacherId(e.target.value)}
          >
            {(data?.teachers ?? []).map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </SelectField>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => {
          if (!o) setRemoving(null);
        }}
        title={t('removeTitle', { name: removing?.name ?? '' })}
        description={t('removeBody')}
        confirmLabel={t('remove')}
        destructive
        pending={remove.isPending}
        onConfirm={async () => {
          if (removing) await remove.mutateAsync(removing.id);
        }}
      />

      {periods.isPending ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : list.length === 0 ? (
        <EmptyPanel icon={CalendarDays} tone="violet" title={t('noPeriodsTitle')} body={t('noPeriodsBody')} />
      ) : (
        <>
          <div className="grid max-w-md content-start gap-2">
            <Label htmlFor="ep-period">{t('pickPeriod')}</Label>
            <SelectField id="ep-period" value={eventId} onChange={(e) => setPeriodId(e.target.value)}>
              {list.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.startsOn} - {p.endsOn})
                </option>
              ))}
            </SelectField>
          </div>
          {sessions.isError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{t('loadError')}</AlertDescription>
            </Alert>
          )}
          {sessions.isPending ? (
            <Skeleton className="h-48 rounded-2xl" />
          ) : data && data.days.length === 0 ? (
            <EmptyPanel
              icon={CalendarDays}
              tone="violet"
              title={t('noSessionsTitle')}
              body={t('noSessionsBody')}
            />
          ) : (
            data?.days.map((day) => (
              <section
                key={day.date}
                className="grid content-start gap-3"
                aria-labelledby={`ep-day-${day.date}`}
              >
                <h2 id={`ep-day-${day.date}`} className="text-base font-semibold">
                  {dayLabel(day.date, locale)}
                </h2>
                {day.sessions.map((s) => (
                  <div key={s.startsAt} className="bg-card grid gap-3 rounded-2xl border p-4">
                    <div>
                      <p className="text-sm font-semibold tabular-nums">
                        {s.startsAt}-{s.endsAt}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {s.exams.map((e) => e.label ?? e.subjectName).join(', ')}
                      </p>
                    </div>
                    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                      {s.places.map((p) => (
                        <li key={p.id} className="grid content-start gap-2 rounded-xl border p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium">
                              {t(p.kind === 'room' ? 'room' : 'class')} {p.name}
                            </p>
                            <span className="text-muted-foreground shrink-0 text-xs">
                              {t('students', { n: p.studentCount })}
                            </span>
                          </div>
                          {p.proctors.length === 0 ? (
                            <p className="text-muted-foreground text-xs">{t('noProctor')}</p>
                          ) : (
                            <ul className="flex flex-wrap gap-1">
                              {p.proctors.map((x) => (
                                <li
                                  key={x.id}
                                  className="bg-muted flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs"
                                >
                                  {x.teacherName}
                                  <button
                                    type="button"
                                    className="hover:bg-background grid size-5 place-items-center rounded-full"
                                    aria-label={t('removeFor', { name: x.teacherName })}
                                    onClick={() => setRemoving({ id: x.id, name: x.teacherName })}
                                  >
                                    <X className="size-3" aria-hidden />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            className="justify-self-start"
                            onClick={() => {
                              setError(null);
                              setTeacherId('');
                              setTarget({
                                date: day.date,
                                startsAt: s.startsAt,
                                endsAt: s.endsAt,
                                kind: p.kind,
                                placeId: p.id,
                                placeName: p.name,
                              });
                            }}
                          >
                            <Plus className="size-4" aria-hidden /> {t('assign')}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))
          )}
        </>
      )}
    </PageBody>
  );
}
