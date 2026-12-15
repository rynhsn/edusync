'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { FormDialog } from '@/components/form-dialog';
import { FieldError, TOUCH_INPUT, TOUCH_SELECT, useFormValidation } from '@/components/form-field-error';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { TimeField } from '@/components/ui/time-field';
import { classesFor, keep } from '@/lib/academic-mapping';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { semesterLabel } from '@/lib/semester-label';
import { useAcademicMapping } from '@/lib/use-academic-mapping';
import { EXAM_ORDER, type ExamField, validateExam } from './exam-validation';

export interface ExamLike {
  id: string;
  examTypeId: string | null;
  title: string;
  semesterId: string;
  subjectId: string;
  classIds: string[];
  mode: 'cbt' | 'paper' | 'both';
  examDate: string | null;
  startTime: string | null;
  durationMinutes: number | null;
  scheduleLabel?: string | null;
  status: 'draft' | 'ready';
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

interface Draft {
  id: string | null;
  examTypeId: string;
  title: string;
  titleEdited: boolean;
  semesterId: string;
  subjectId: string;
  classIds: string[];
  mode: 'cbt' | 'paper' | 'both';
  examDate: string;
  startTime: string;
  durationMinutes: string;
  scheduleLabel: string;
  status: 'draft' | 'ready';
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

const MODES = ['paper', 'cbt', 'both'] as const;

/** Dialog buat/ubah ujian, dipakai daftar ujian dan halaman susun. `exam` kosong = ujian baru. */
export function ExamDialog({
  open,
  onOpenChange,
  exam,
  defaults,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exam: ExamLike | null;
  defaults?: { semesterId?: string; subjectId?: string };
  onSaved?: (id: string) => void;
}) {
  const t = useTranslations('examList');
  const tc = useTranslations('examCbtAdmin');
  const te = useTranslations();
  const { school, can } = useSchool();
  const header = { header: schoolHeader(school.schoolId) };
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const validation = useFormValidation<ExamField>({
    errors: draft ? validateExam(draft) : {},
    order: EXAM_ORDER,
    idPrefix: 'ex',
  });

  const types = useQuery({
    queryKey: ['exam-types', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/exam/types', { params: header })),
  });
  const subjects = useQuery({
    queryKey: ['exam-subjects', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/exam/subjects', { params: header })),
  });
  const semesters = useQuery({
    queryKey: ['semesters', school.schoolId, 'all'],
    queryFn: async () => unwrap(await api.GET('/v1/semesters', { params: { ...header, query: {} } })),
  });

  const typeList = (types.data ?? []).filter((x) => x.active || x.id === exam?.examTypeId);
  const subjectList = subjects.data ?? [];
  const semesterList = semesters.data ?? [];

  // Isi awal dibuat sekali setiap dialog dibuka (render-time reset, bukan efek).
  const [seen, setSeen] = useState(false);
  if (open && !seen) {
    setSeen(true);
    setError(null);
    const sem = semesterList.find((s) => s.isActive) ?? semesterList[0];
    setDraft(
      exam
        ? {
            id: exam.id,
            examTypeId: exam.examTypeId ?? '',
            title: exam.title,
            titleEdited: true,
            semesterId: exam.semesterId,
            subjectId: exam.subjectId,
            classIds: exam.classIds,
            mode: exam.mode,
            examDate: exam.examDate ?? '',
            startTime: exam.startTime ?? '',
            durationMinutes: exam.durationMinutes ? String(exam.durationMinutes) : '',
            scheduleLabel: exam.scheduleLabel ?? '',
            status: exam.status,
            shuffleQuestions: exam.shuffleQuestions,
            shuffleOptions: exam.shuffleOptions,
          }
        : {
            id: null,
            examTypeId: typeList[0]?.id ?? '',
            title: '',
            titleEdited: false,
            semesterId: defaults?.semesterId || sem?.id || '',
            subjectId: defaults?.subjectId || subjectList[0]?.id || '',
            classIds: [],
            mode: 'paper',
            examDate: '',
            startTime: '',
            durationMinutes: '',
            scheduleLabel: '',
            status: 'draft',
            shuffleQuestions: false,
            shuffleOptions: false,
          },
    );
  }
  if (!open && seen) setSeen(false);

  const semester = semesterList.find((s) => s.id === draft?.semesterId);
  const classes = useQuery({
    queryKey: ['classes', school.schoolId, semester?.academicYearId],
    enabled: !!semester && can('class:read'),
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/classes', {
          params: { ...header, query: { academicYearId: semester?.academicYearId } },
        }),
      ),
  });
  const mapping = useAcademicMapping(semester?.academicYearId);
  const allClasses = classes.data ?? [];
  const narrowedClasses = keep(
    allClasses,
    classesFor(mapping.data, { subjectId: draft?.subjectId }),
    (c) => c.id,
  );
  // Kelas yang sudah dicentang tetap tampil walau di luar hasil saringan.
  const classList = allClasses.filter((c) => narrowedClasses.includes(c) || draft?.classIds.includes(c.id));

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const body = {
        examTypeId: d.examTypeId || null,
        title: d.title.trim(),
        semesterId: d.semesterId,
        subjectId: d.subjectId,
        classIds: d.classIds,
        mode: d.mode,
        examDate: d.examDate || null,
        startTime: d.startTime || null,
        durationMinutes: d.durationMinutes ? Number(d.durationMinutes) : null,
        scheduleLabel: d.scheduleLabel.trim() || null,
        status: d.status,
        // Acak hanya berarti untuk CBT; mode kertas selalu mati.
        shuffleQuestions: d.mode !== 'paper' && d.shuffleQuestions,
        shuffleOptions: d.mode !== 'paper' && d.shuffleOptions,
      };
      if (d.id) {
        return unwrap(await api.PUT('/v1/exams/{id}', { params: { ...header, path: { id: d.id } }, body }));
      }
      return unwrap(await api.POST('/v1/exams', { params: header, body }));
    },
    onSuccess: (r, d) => {
      toast.success(d.id ? t('saved') : t('created'));
      onSaved?.(r.id);
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  /** Judul usulan "ASAS Matematika" selama pengguna belum mengetiknya sendiri. */
  const suggest = (d: Draft): Draft => {
    if (d.titleEdited) return d;
    const short = typeList.find((x) => x.id === d.examTypeId)?.shortName ?? '';
    const sub = subjectList.find((s) => s.id === d.subjectId)?.name ?? '';
    return { ...d, title: [short, sub].filter(Boolean).join(' ') };
  };
  const set = (patch: Partial<Draft>) => draft && setDraft(suggest({ ...draft, ...patch }));

  const cbt = draft?.mode === 'cbt' || draft?.mode === 'both';

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={exam ? t('editExam') : t('addExam')}
      submitLabel={t('save')}
      size="wide"
      error={error}
      validation={validation}
      onSubmit={() => save.mutateAsync(draft as Draft)}
    >
      {draft && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="ex-type">{t('type')}</Label>
            <SelectField
              id="ex-type"
              className={TOUCH_SELECT}
              value={draft.examTypeId}
              onChange={(e) => set({ examTypeId: e.target.value })}
            >
              <option value="">{t('noType')}</option>
              {typeList.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.shortName} · {x.name}
                </option>
              ))}
            </SelectField>
            {types.data && types.data.length === 0 && (
              <p className="text-muted-foreground text-xs">
                {t('noTypesHint')}{' '}
                <Link href="/exams/types" className="text-foreground underline">
                  {t('openTypes')}
                </Link>
              </p>
            )}
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor={validation.idOf('subjectId')}>{t('subject')}</Label>
            <SelectField
              {...validation.fieldProps('subjectId')}
              className={TOUCH_SELECT}
              value={draft.subjectId}
              onChange={(e) => set({ subjectId: e.target.value })}
              disabled={!!draft.id}
            >
              {subjectList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </SelectField>
            <FieldError id={validation.idOf('subjectId')} issue={validation.issue('subjectId')} />
            {draft.id && <p className="text-muted-foreground text-xs">{t('subjectLocked')}</p>}
          </div>
          <div className="grid content-start gap-2 sm:col-span-2">
            <Label htmlFor={validation.idOf('title')}>{t('examTitle')}</Label>
            <Input
              {...validation.fieldProps('title')}
              className={TOUCH_INPUT}
              aria-required="true"
              autoComplete="off"
              maxLength={200}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value, titleEdited: true })}
            />
            <FieldError id={validation.idOf('title')} issue={validation.issue('title')} />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor={validation.idOf('semesterId')}>{t('semester')}</Label>
            <SelectField
              {...validation.fieldProps('semesterId')}
              className={TOUCH_SELECT}
              value={draft.semesterId}
              onChange={(e) => setDraft({ ...draft, semesterId: e.target.value, classIds: [] })}
            >
              {semesterList.map((s) => (
                <option key={s.id} value={s.id}>
                  {semesterLabel(s)}
                </option>
              ))}
            </SelectField>
            <FieldError id={validation.idOf('semesterId')} issue={validation.issue('semesterId')} />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="ex-mode">{t('mode')}</Label>
            <SelectField
              id="ex-mode"
              className={TOUCH_SELECT}
              value={draft.mode}
              onChange={(e) => set({ mode: e.target.value as Draft['mode'] })}
            >
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {t(`mode_${m}`)}
                </option>
              ))}
            </SelectField>
          </div>
          <fieldset
            id={validation.idOf('classIds')}
            tabIndex={-1}
            aria-describedby={
              validation.issue('classIds') ? `${validation.idOf('classIds')}-error` : undefined
            }
            className="m-0 grid min-w-0 content-start gap-2 border-0 p-0 outline-none sm:col-span-2"
          >
            <legend className="mb-1 text-sm leading-none font-medium">{t('classes')}</legend>
            {classList.length === 0 ? (
              <p className="text-muted-foreground text-xs">{t('noClasses')}</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {classList.map((c) => (
                  // biome-ignore lint/a11y/noLabelWithoutControl: kontrolnya Checkbox Base UI di dalam label.
                  <label
                    key={c.id}
                    className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm"
                  >
                    <Checkbox
                      checked={draft.classIds.includes(c.id)}
                      onCheckedChange={(v) => {
                        validation.touch('classIds');
                        set({
                          classIds:
                            v === true ? [...draft.classIds, c.id] : draft.classIds.filter((x) => x !== c.id),
                        });
                      }}
                    />
                    <span className="truncate">{c.name}</span>
                  </label>
                ))}
              </div>
            )}
            <FieldError id={validation.idOf('classIds')} issue={validation.issue('classIds')} />
          </fieldset>
          <div className="grid content-start gap-2">
            <Label htmlFor={validation.idOf('examDate')}>{t('date')}</Label>
            <DatePicker
              {...validation.fieldProps('examDate')}
              className={TOUCH_INPUT}
              clearable
              value={draft.examDate}
              onChange={(v) => {
                validation.touch('examDate');
                set({ examDate: v });
              }}
            />
            <FieldError id={validation.idOf('examDate')} issue={validation.issue('examDate')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid content-start gap-2">
              <Label htmlFor={validation.idOf('startTime')}>{t('startTime')}</Label>
              <TimeField
                {...validation.fieldProps('startTime')}
                className={TOUCH_INPUT}
                value={draft.startTime}
                onChange={(v) => {
                  validation.touch('startTime');
                  set({ startTime: v });
                }}
              />
              <FieldError id={validation.idOf('startTime')} issue={validation.issue('startTime')} />
            </div>
            <div className="grid content-start gap-2">
              <Label htmlFor={validation.idOf('durationMinutes')}>{t('duration')}</Label>
              <Input
                {...validation.fieldProps('durationMinutes')}
                className={TOUCH_INPUT}
                inputMode="numeric"
                autoComplete="off"
                maxLength={3}
                value={draft.durationMinutes}
                onChange={(e) => set({ durationMinutes: e.target.value })}
              />
              <FieldError
                id={validation.idOf('durationMinutes')}
                issue={validation.issue('durationMinutes')}
              />
            </div>
          </div>
          <div className="grid content-start gap-2 sm:col-span-2">
            <Label htmlFor="ex-schedule-label">{t('scheduleLabel')}</Label>
            <Input
              id="ex-schedule-label"
              className={TOUCH_INPUT}
              autoComplete="off"
              maxLength={120}
              value={draft.scheduleLabel}
              onChange={(e) => setDraft({ ...draft, scheduleLabel: e.target.value })}
            />
            <p className="text-muted-foreground text-xs">{t('scheduleLabelHint')}</p>
          </div>
          <div className="grid content-start gap-2 sm:col-span-2">
            <Label htmlFor="ex-status">{t('status')}</Label>
            <SelectField
              id="ex-status"
              className={TOUCH_SELECT}
              value={draft.status}
              onChange={(e) => set({ status: e.target.value as Draft['status'] })}
            >
              <option value="draft">{t('status_draft')}</option>
              <option value="ready">{t('status_ready')}</option>
            </SelectField>
          </div>
          {cbt && (
            <div className="grid content-start gap-2 sm:col-span-2">
              <p className="text-muted-foreground text-xs">{tc('cbtHint')}</p>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {(['shuffleQuestions', 'shuffleOptions'] as const).map((f) => (
                  <div key={f} className="flex items-center gap-2">
                    <Checkbox
                      id={`ex-${f}`}
                      checked={draft[f]}
                      onCheckedChange={(v) => setDraft({ ...draft, [f]: v === true })}
                    />
                    <Label htmlFor={`ex-${f}`}>{tc(f)}</Label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </FormDialog>
  );
}
