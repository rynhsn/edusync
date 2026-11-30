'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookCheck, ClipboardList, Info, MessageSquareText, Save, Undo2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { BackLink } from '@/components/back-link';
import { FormDialog } from '@/components/form-dialog';
import { FieldError, TOUCH_SELECT, useFormValidation } from '@/components/form-field-error';
import { PageBody, PageHeader } from '@/components/page-header';
import { RichText } from '@/components/rich-text';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyPanel, TONES, ToneBadge } from '@/components/ui-kit';
import { api, schoolHeader, unwrap } from '@/lib/api';
import {
  categoryOf,
  TECHNIQUE_OPTIONS,
  type TechniqueValue,
  techniqueKey,
  techniqueValue,
} from '@/lib/assessment-category';
import { errorKey } from '@/lib/errors';
import type { FieldIssue } from '@/lib/form-validation';
import { countWritable, firstEditableIndex, isReadOnlyRow, nextEditableIndex } from '@/lib/read-only-rows';
import { cn } from '@/lib/utils';
import { SEND_ORDER, type SendField, validateEssayScore, validateSend } from '../../exam-validation';
import {
  baselineOf,
  changedRecords,
  type Edit,
  isCbt,
  nilai100,
  type Question,
  round2,
  type Student,
  sendBlock,
  summarize,
} from './scores-logic';

type Mode = 'summary' | 'essay' | 'sheet';

const CELL =
  'border-input h-10 rounded-md border bg-transparent text-center tabular-nums outline-none md:h-8 focus-visible:ring-ring/50 focus-visible:ring-2 disabled:cursor-not-allowed';

/** Skor esai satu murid: dipakai di panel murid dan di tampilan Koreksi uraian. */
function EssayScoreInput({
  id,
  label,
  value,
  max,
  disabled,
  onChange,
  onEnter,
  data,
}: {
  id: string;
  label: string;
  value: string;
  max: number;
  disabled: boolean;
  onChange: (v: string) => void;
  onEnter?: () => void;
  data?: number;
}) {
  const issue = validateEssayScore(value, max);
  return (
    <div>
      <div className="flex items-center gap-2">
        <input
          id={id}
          data-essay={data}
          aria-label={label}
          aria-invalid={issue !== undefined}
          aria-describedby={issue ? `${id}-error` : undefined}
          inputMode="decimal"
          maxLength={6}
          disabled={disabled}
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => onChange(e.target.value.replace(/[^0-9.,]/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnter) {
              e.preventDefault();
              onEnter();
            }
          }}
          className={cn(CELL, 'w-20', issue && 'border-destructive')}
        />
        <span className="text-muted-foreground text-sm">/ {max}</span>
      </div>
      <FieldError id={id} issue={issue} className="mt-1" />
    </div>
  );
}

/** Input nilai ujian: ringkasan per murid, koreksi uraian, dan lembar; lalu simpan dan kirim ke buku nilai. */
export function ScoresView({ id }: { id: string }) {
  const t = useTranslations('examScores');
  const tc = useTranslations('examCbtAdmin');
  const locale = useLocale();
  const te = useTranslations();
  const tv = useTranslations('formValidation');
  const tg = useTranslations('grades');
  const { school, can } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const author = can('exam:author');
  const sheetKey = ['exam-scoresheet', school.schoolId, id];
  const grid = useRef<HTMLDivElement>(null);
  const essayList = useRef<HTMLDivElement>(null);
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [error, setError] = useState<string | null>(null);
  const [sendOpen, setSendOpen] = useState(false);
  const [componentId, setComponentId] = useState('');
  const [sendDate, setSendDate] = useState('');
  const [technique, setTechnique] = useState<TechniqueValue>('');
  const [allowPending, setAllowPending] = useState(false);
  const [reading, setReading] = useState<{ s: Student; qid: string; n: number } | null>(null);
  const [modeChoice, setModeChoice] = useState<Mode | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [essayQid, setEssayQid] = useState('');
  // Sel skor yang sudah ditinggalkan (blur) dan apakah simpan sudah dicoba: galat sel baru tampil setelah itu.
  const [touchedCells, setTouchedCells] = useState<Set<string>>(() => new Set());
  const [attempted, setAttempted] = useState(false);

  const exam = useQuery({
    queryKey: ['exam', school.schoolId, id],
    queryFn: async () => unwrap(await api.GET('/v1/exams/{id}', { params: { ...header, path: { id } } })),
  });
  const sheet = useQuery({
    queryKey: sheetKey,
    queryFn: async () =>
      unwrap(await api.GET('/v1/exams/{id}/scoresheet', { params: { ...header, path: { id } } })),
  });
  const components = useQuery({
    queryKey: ['grading-components', school.schoolId],
    enabled: author,
    queryFn: async () => unwrap(await api.GET('/v1/grading/components', { params: header })),
  });

  const questions = (sheet.data?.questions ?? []) as Question[];
  const students = (sheet.data?.students ?? []) as Student[];
  const maxTotal = sheet.data?.maxTotal ?? 0;
  const multiClass = new Set(students.map((s) => s.classId)).size > 1;
  // Dirty = ada sel yang BEDA dari data server, bukan sekadar ada suntingan (suntingan yang sama dengan aslinya diabaikan).
  const records = changedRecords(students, questions, edits);
  const dirty = records.length > 0;
  const hasReadOnly = students.some(isReadOnlyRow);
  // Lulusan tidak ikut dikirim ke buku nilai, jadi esai mereka yang belum dinilai bukan "perlu diisi".
  const pendingEssays = countWritable(students, (s) => s.entered && !s.absent && s.essayPending);
  const firstEditable = firstEditableIndex(students);
  const cbtRows = students.filter(isCbt);
  const mode: Mode = modeChoice ?? (cbtRows.length > 0 ? 'summary' : 'sheet');
  const essayQuestions = questions.filter((q) => q.type === 'essay');
  const essayQ = essayQuestions.find((q) => q.id === essayQid) ?? essayQuestions[0];

  const view = (s: Student): Edit => edits[s.studentId] ?? baselineOf(s, questions);

  const rows = students.map((s, r) => {
    const e = view(s);
    const readOnly = isReadOnlyRow(s);
    const touched = s.entered || !!edits[s.studentId];
    const sum = summarize(questions, e.cells);
    const total = sum.total;
    // Galat per sel skor esai, kuncinya "baris-kolom" seperti data-cell. Siswa tidak hadir tidak diperiksa.
    const cellIssues: Record<string, FieldIssue> = {};
    if (!e.absent && !readOnly) {
      questions.forEach((q, c) => {
        if (q.type !== 'essay') return;
        const issue = validateEssayScore(e.cells[q.id] ?? '', q.points);
        if (issue) cellIssues[`${r}-${c}`] = issue;
      });
    }
    return {
      s,
      e,
      readOnly,
      studentStatus: s.studentStatus,
      touched,
      sum,
      total,
      cellIssues,
      percent: touched && !e.absent ? nilai100(total, maxTotal) : null,
      essayPending: !readOnly && touched && !e.absent && sum.essayPending > 0,
    };
  });
  const firstBadCell = rows.flatMap((r) => Object.keys(r.cellIssues))[0];
  const invalid = firstBadCell !== undefined;
  const present = rows.filter((r) => r.percent !== null);
  const percents = present.map((r) => r.percent as number);
  const stats = {
    entered: rows.filter((r) => r.touched && !r.e.absent).length,
    absent: rows.filter((r) => r.e.absent).length,
    avg: percents.length ? round2(percents.reduce((a, b) => a + b, 0) / percents.length) : null,
    min: percents.length ? Math.min(...percents) : null,
    max: percents.length ? Math.max(...percents) : null,
  };
  const detail = rows.find((r) => r.s.studentId === detailId);

  function patch(s: Student, fn: (e: Edit) => Edit) {
    setEdits((prev) => ({ ...prev, [s.studentId]: fn(prev[s.studentId] ?? view(s)) }));
  }
  const setCell = (s: Student, qid: string, v: string) =>
    patch(s, (ed) => ({ ...ed, cells: { ...ed.cells, [qid]: v } }));

  function resetEdits() {
    setEdits({});
    setError(null);
    setAttempted(false);
    setTouchedCells(new Set());
  }

  const save = useMutation({
    // Hanya sel yang berubah yang dikirim (lihat changedRecords); teks esai CBT tidak pernah dikirim ulang.
    mutationFn: async () =>
      unwrap(
        await api.PUT('/v1/exams/{id}/scoresheet', {
          params: { ...header, path: { id } },
          body: { records },
        }),
      ),
    onSuccess: (data) => {
      resetEdits();
      queryClient.setQueryData(sheetKey, data);
      toast.success(t('saved'));
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  const send = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/exams/{id}/grades', {
          params: { ...header, path: { id } },
          body: {
            componentId,
            allowPending,
            ...(sendDate ? { date: sendDate } : {}),
            ...(technique ? { technique } : {}),
          },
        }),
      ),
    onSuccess: (r) => {
      toast.success(t('sent', { assessments: r.assessments, scores: r.scores }));
      // Murid yang tidak mengambil mapel ujian ini tidak diberi skor (mapel pilihan); beri tahu jumlahnya.
      if (r.skippedNotTaking) toast.info(t('sentSkippedNotTaking', { count: r.skippedNotTaking }));
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
    },
  });

  /** Pindah fokus ke sel lain; sel diberi `data-cell="baris-kolom"`. */
  function focusCell(r: number, c: number) {
    const el = grid.current?.querySelector<HTMLInputElement>(`[data-cell="${r}-${c}"]`);
    if (el && !el.disabled) {
      el.focus();
      el.select();
    }
  }
  /** Coba simpan: bila ada sel yang salah, buka Lembar, tampilkan semuanya dan pindah ke yang pertama. */
  function trySave() {
    setAttempted(true);
    if (firstBadCell === undefined) {
      save.mutate();
      return;
    }
    setModeChoice('sheet');
    const [r, c] = firstBadCell.split('-').map(Number) as [number, number];
    requestAnimationFrame(() => {
      focusCell(r, c);
      const el = grid.current?.querySelector<HTMLInputElement>(`[data-cell="${firstBadCell}"]`);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center', inline: 'center' });
    });
  }
  function onKey(e: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) {
    const move = (dr: number, dc: number) => {
      e.preventDefault();
      if (dr === 0) return focusCell(r, c + dc);
      // Vertikal: lompati baris baca-saja (lulusan) dan siswa tidak hadir.
      const next = nextEditableIndex(rows, r, dr < 0 ? -1 : 1, (row) => !row.e.absent);
      if (next !== null) focusCell(next, c);
    };
    if (e.key === 'Enter' || e.key === 'ArrowDown') move(1, 0);
    else if (e.key === 'ArrowUp') move(-1, 0);
    else if (e.key === 'ArrowRight' && e.currentTarget.selectionEnd === e.currentTarget.value.length)
      move(0, 1);
    else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) move(0, -1);
  }
  /** Koreksi uraian: Enter pindah ke skor murid berikutnya yang bisa diisi. */
  function focusNextEssay(i: number) {
    for (let n = i + 1; n < rows.length; n++) {
      const el = essayList.current?.querySelector<HTMLInputElement>(`[data-essay="${n}"]`);
      if (el && !el.disabled) return el.focus();
    }
  }

  const clock = (iso: string) =>
    new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const examQuestionBody = (qid: string) =>
    (exam.data?.questions ?? []).find((q) => q.id === qid)?.body ?? '';
  const editable = (row: (typeof rows)[number]) => author && !row.e.absent && !row.readOnly;

  const loading = sheet.isPending || exam.isPending;
  const ex = exam.data;
  const componentList = components.data ?? [];
  const pickedComponent = componentList.find((c) => c.id === componentId);
  const block = sendBlock({
    dirty,
    invalid,
    hasData: students.some((s) => !isReadOnlyRow(s) && s.entered),
  });
  const canSend = author && block === null;
  const sendValidation = useFormValidation<SendField>({
    errors: validateSend({ componentId, pendingEssays, allowPending }),
    order: SEND_ORDER,
    idPrefix: 'send',
  });

  const statusBadge = (row: (typeof rows)[number]) => {
    const { s, e } = row;
    if (e.absent)
      return (
        <ToneBadge tone="slate" dot={false}>
          {t('statusAbsent')}
        </ToneBadge>
      );
    if (s.submittedAt)
      return (
        <ToneBadge tone="emerald" dot={false}>
          {tc('submittedAt', { time: clock(s.submittedAt) })}
        </ToneBadge>
      );
    if (s.startedAt)
      return (
        <ToneBadge tone="sky" dot={false}>
          {tc('working', { time: clock(s.startedAt) })}
        </ToneBadge>
      );
    if (s.entered)
      return (
        <ToneBadge tone="violet" dot={false}>
          {t('statusPaper')}
        </ToneBadge>
      );
    return (
      <ToneBadge tone="amber" dot={false}>
        {t('statusNotYet')}
      </ToneBadge>
    );
  };
  const blurBadge = (s: Student) =>
    s.blurCount > 0 && (
      <span title={t('blurHelp')}>
        <ToneBadge tone="amber" dot={false}>
          {tc('blurs', { n: s.blurCount })}
        </ToneBadge>
      </span>
    );

  return (
    <PageBody>
      <PageHeader
        title={t('title')}
        description={ex ? `${ex.title} · ${ex.subjectName} · ${ex.classNames.join(', ')}` : t('subtitle')}
        actions={<BackLink href={`/exams/${id}`} />}
      />

      {(sheet.isError || exam.isError) && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{t('loadError')}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : questions.length === 0 ? (
        <EmptyPanel
          icon={ClipboardList}
          tone="violet"
          title={t('noQuestionsTitle')}
          body={t('noQuestionsBody')}
        />
      ) : students.length === 0 ? (
        <EmptyPanel
          icon={ClipboardList}
          tone="violet"
          title={t('noStudentsTitle')}
          body={t('noStudentsBody')}
        />
      ) : (
        <>
          <div className="bg-card grid grid-cols-2 gap-3 rounded-2xl border p-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              [t('sumStudents'), students.length],
              [t('sumEntered'), stats.entered],
              [t('sumAbsent'), stats.absent],
              [t('sumAvg'), stats.avg === null ? '-' : stats.avg],
              [t('sumMin'), stats.min === null ? '-' : stats.min],
              [t('sumMax'), stats.max === null ? '-' : stats.max],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-muted-foreground text-xs">{label}</p>
                <p className="font-heading text-lg font-semibold tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          {cbtRows.length > 0 && (
            <p className="text-sm">
              {tc('submittedSummary', {
                done: cbtRows.filter((s) => s.submittedAt).length,
                total: students.length,
              })}
            </p>
          )}

          {!author && (
            <Alert>
              <AlertDescription>{t('readOnly')}</AlertDescription>
            </Alert>
          )}
          {hasReadOnly && (
            <Alert>
              <Info className="size-4" aria-hidden />
              <AlertDescription>{t('graduatedHint')}</AlertDescription>
            </Alert>
          )}

          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">{t('viewLabel')}</legend>
            {(
              [
                ['summary', t('viewSummary')],
                ['essay', t('viewEssay')],
                ['sheet', t('viewSheet')],
              ] as [Mode, string][]
            ).map(([m, label]) => (
              <Button
                key={m}
                type="button"
                variant={mode === m ? 'default' : 'outline'}
                aria-pressed={mode === m}
                className="h-10 md:h-8"
                disabled={m === 'essay' && essayQuestions.length === 0}
                onClick={() => setModeChoice(m)}
              >
                {label}
              </Button>
            ))}
          </fieldset>

          {mode === 'summary' && (
            <>
              <p className="text-muted-foreground flex items-start gap-2 text-xs">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>
                  {t('summaryHint')} {t('blurHelp')}
                </span>
              </p>
              <div className="bg-card overflow-auto rounded-2xl border">
                <table className="w-full border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr className="text-left">
                      <th className="bg-card sticky left-0 z-10 min-w-40 border-b px-3 py-2 font-medium">
                        {t('student')}
                      </th>
                      <th className="border-b px-3 py-2 font-medium">{t('status')}</th>
                      <th className="border-b px-3 py-2 text-right font-medium">{t('mcqScore')}</th>
                      <th className="border-b px-3 py-2 text-right font-medium">{t('essayScore')}</th>
                      <th className="border-b px-3 py-2 text-right font-medium">
                        {t('total')}
                        <div className="text-muted-foreground text-xs font-normal">/ {maxTotal}</div>
                      </th>
                      <th className="border-b px-3 py-2 text-right font-medium">{t('nilai')}</th>
                      <th className="border-b px-3 py-2 font-medium" title={t('blurHelp')}>
                        {t('blurColumn')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const shown = row.touched && !row.e.absent;
                      return (
                        <tr key={row.s.studentId} className={cn(row.e.absent && 'bg-muted/40 opacity-80')}>
                          <td className="bg-card sticky left-0 z-10 border-b px-3 py-1.5">
                            <button
                              type="button"
                              className="focus-visible:ring-ring/50 min-w-0 rounded text-left font-medium underline-offset-2 outline-none hover:underline focus-visible:ring-2"
                              aria-label={t('openDetail', { name: row.s.name })}
                              onClick={() => setDetailId(row.s.studentId)}
                            >
                              {row.s.name}
                            </button>
                            {row.readOnly && (
                              <ToneBadge tone="slate" dot={false} className="ml-2">
                                {t('graduatedBadge')}
                              </ToneBadge>
                            )}
                            <div className="text-muted-foreground text-xs">
                              {[multiClass ? row.s.className : null, row.s.nis].filter(Boolean).join(' · ')}
                            </div>
                          </td>
                          <td className="border-b px-3 py-1.5">{statusBadge(row)}</td>
                          <td className="border-b px-3 py-1.5 text-right tabular-nums">
                            {shown ? `${row.sum.mcq} / ${row.sum.mcqMax}` : '-'}
                          </td>
                          <td className="border-b px-3 py-1.5 text-right tabular-nums">
                            {shown ? `${row.sum.essay} / ${row.sum.essayMax}` : '-'}
                            {row.essayPending && (
                              <div className="text-xs text-amber-700 dark:text-amber-300">
                                {t('essayUngraded', { n: row.sum.essayPending })}
                              </div>
                            )}
                          </td>
                          <td className="border-b px-3 py-1.5 text-right font-semibold tabular-nums">
                            {shown ? row.total : '-'}
                          </td>
                          <td className="border-b px-3 py-1.5 text-right font-semibold tabular-nums">
                            {row.percent ?? '-'}
                          </td>
                          <td className="border-b px-3 py-1.5">{blurBadge(row.s) || '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {mode === 'essay' && essayQ && (
            <div className="grid gap-4">
              <div className="grid max-w-sm content-start gap-2">
                <Label htmlFor="essay-question">{t('essayPick')}</Label>
                <SelectField
                  id="essay-question"
                  className={TOUCH_SELECT}
                  value={essayQ.id}
                  onChange={(e) => setEssayQid(e.target.value)}
                >
                  {essayQuestions.map((q) => (
                    <option key={q.id} value={q.id}>
                      {t('essayOption', { n: questions.indexOf(q) + 1, points: q.points })}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="bg-card rounded-2xl border p-3 text-sm">
                <p className="text-muted-foreground mb-1 text-xs">{tc('questionLabel')}</p>
                <RichText text={examQuestionBody(essayQ.id)} />
                <p className="text-muted-foreground mt-2 text-xs">
                  {t('essayGraded', {
                    done: rows.filter((r) => editable(r) && (r.e.cells[essayQ.id] ?? '').trim() !== '')
                      .length,
                    total: rows.filter(editable).length,
                  })}{' '}
                  {t('essayKeys')}
                </p>
              </div>
              <div ref={essayList} className="grid gap-3">
                {rows.map((row, i) => {
                  const text = row.s.answers[essayQ.id]?.answer;
                  return (
                    <div
                      key={row.s.studentId}
                      className={cn(
                        'bg-card grid gap-2 rounded-2xl border p-3 sm:grid-cols-[1fr_auto] sm:items-start',
                        row.e.absent && 'bg-muted/40 opacity-70',
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-medium">
                          {row.s.name}{' '}
                          <span className="text-muted-foreground text-xs font-normal">
                            {[multiClass ? row.s.className : null, row.s.nis].filter(Boolean).join(' · ')}
                          </span>
                        </p>
                        {row.e.absent ? (
                          <p className="text-muted-foreground mt-1 text-sm">{t('statusAbsent')}</p>
                        ) : text ? (
                          // Teks siswa: tampil apa adanya (tanpa rumus/gambar), bukan RichText.
                          <p className="bg-muted/40 mt-1 rounded-lg border p-3 text-sm break-words whitespace-pre-wrap">
                            {text}
                          </p>
                        ) : (
                          <p className="text-muted-foreground mt-1 text-sm">{t('noAnswerText')}</p>
                        )}
                      </div>
                      <EssayScoreInput
                        id={`essay-${row.s.studentId}`}
                        data={i}
                        label={t('cellEssay', { name: row.s.name, n: questions.indexOf(essayQ) + 1 })}
                        value={row.e.cells[essayQ.id] ?? ''}
                        max={essayQ.points}
                        disabled={!editable(row)}
                        onChange={(v) => setCell(row.s, essayQ.id, v)}
                        onEnter={() => focusNextEssay(i)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'sheet' && (
            <>
              <p className="text-muted-foreground text-xs">
                {t('keysHint')} {cbtRows.length > 0 && t('lockedHint')}
              </p>
              <div ref={grid} className="bg-card max-h-[70vh] overflow-auto rounded-2xl border">
                <table className="w-full border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr>
                      <th className="bg-card sticky top-0 left-0 z-30 w-40 min-w-40 border-b px-3 py-2 text-left font-medium sm:w-48 sm:min-w-48">
                        {t('student')}
                      </th>
                      <th className="bg-card sticky top-0 z-30 min-w-28 border-b px-3 py-2 text-right font-medium sm:left-48">
                        {t('total')} / {t('nilai')}
                        <div className="text-muted-foreground text-xs font-normal">/ {maxTotal} · 0-100</div>
                      </th>
                      {questions.map((q, c) => (
                        <th
                          key={q.id}
                          className="bg-card sticky top-0 z-10 min-w-16 border-b px-2 py-2 text-center"
                        >
                          <div className="font-medium">{t('questionNo', { n: c + 1 })}</div>
                          <div className="text-muted-foreground text-xs font-normal">
                            {q.type === 'mcq' ? t('mcqShort') : t('essayShort')} · {q.points}
                          </div>
                          {q.type === 'mcq' && (
                            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              {t('keyShort', { key: q.key ?? '-' })}
                            </div>
                          )}
                        </th>
                      ))}
                      <th className="bg-card sticky top-0 z-10 min-w-36 border-b px-3 py-2 text-left font-medium">
                        {t('absent')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, r) => {
                      const cbt = isCbt(row.s);
                      const rowBg = row.e.absent || row.readOnly ? 'bg-muted' : 'bg-card';
                      return (
                        <tr
                          key={row.s.studentId}
                          className={cn(
                            (row.e.absent || row.readOnly) && 'bg-muted/40',
                            row.e.absent && 'opacity-70',
                          )}
                        >
                          <td className={cn(rowBg, 'sticky left-0 z-20 border-b px-3 py-1.5')}>
                            <div className="flex items-center gap-2">
                              <span className="min-w-0 truncate font-medium">{row.s.name}</span>
                              {row.readOnly && (
                                <ToneBadge tone="slate" dot={false}>
                                  {t('graduatedBadge')}
                                </ToneBadge>
                              )}
                            </div>
                            <div className="text-muted-foreground text-xs">
                              {[multiClass ? row.s.className : null, row.s.nis].filter(Boolean).join(' · ')}
                            </div>
                            {row.s.startedAt && (
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                                {statusBadge(row)}
                                {blurBadge(row.s)}
                              </div>
                            )}
                          </td>
                          <td
                            className={cn(
                              rowBg,
                              'z-20 border-b px-3 py-1.5 text-right tabular-nums sm:sticky sm:left-48',
                            )}
                          >
                            <span className="font-semibold">
                              {row.touched && !row.e.absent ? row.total : '-'}
                            </span>
                            {row.percent !== null && (
                              <div className="text-muted-foreground text-xs">{row.percent}</div>
                            )}
                          </td>
                          {questions.map((q, c) => {
                            const v = row.e.cells[q.id] ?? '';
                            const mcq = q.type === 'mcq';
                            // Pilihan ganda hasil CBT hanya dibaca: salah ketik tidak boleh mengubah jawaban murid.
                            const locked = mcq && cbt;
                            const right = mcq && v !== '' && v === q.key?.toUpperCase();
                            const wrong = mcq && v !== '' && !right;
                            const cellKey = `${r}-${c}`;
                            const cellIssue = row.cellIssues[cellKey];
                            const shownIssue =
                              cellIssue && (attempted || touchedCells.has(cellKey)) ? cellIssue : undefined;
                            const over = shownIssue !== undefined;
                            const errId = `score-${cellKey}`;
                            return (
                              <td key={q.id} className="border-b px-1.5 py-1.5 text-center align-top">
                                <div className="flex items-center justify-center gap-0.5">
                                  <input
                                    data-cell={`${r}-${c}`}
                                    // biome-ignore lint/a11y/noAutofocus: guru langsung mengetik di sel pertama.
                                    autoFocus={r === firstEditable && c === 0 && !locked}
                                    inputMode={mcq ? 'text' : 'decimal'}
                                    maxLength={mcq ? 1 : 6}
                                    disabled={!author || row.e.absent || row.readOnly}
                                    readOnly={row.readOnly || locked}
                                    value={v}
                                    aria-label={t(mcq ? 'cellMcq' : 'cellEssay', {
                                      name: row.s.name,
                                      n: c + 1,
                                    })}
                                    aria-invalid={over}
                                    aria-describedby={over ? `${errId}-error` : undefined}
                                    onKeyDown={(e) => onKey(e, r, c)}
                                    onFocus={(e) => e.currentTarget.select()}
                                    onBlur={() =>
                                      setTouchedCells((prev) =>
                                        prev.has(cellKey) ? prev : new Set(prev).add(cellKey),
                                      )
                                    }
                                    onChange={(e) => {
                                      if (locked) return;
                                      const raw = e.target.value;
                                      const next = mcq
                                        ? raw.toUpperCase().slice(-1)
                                        : raw.replace(/[^0-9.,]/g, '');
                                      if (
                                        mcq &&
                                        next &&
                                        !q.optionKeys.map((k) => k.toUpperCase()).includes(next)
                                      )
                                        return;
                                      setCell(row.s, q.id, next);
                                    }}
                                    className={cn(
                                      CELL,
                                      'w-12',
                                      (row.readOnly || locked) &&
                                        'bg-muted/60 text-muted-foreground border-dashed',
                                      right &&
                                        'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                                      wrong &&
                                        'border-rose-400 bg-rose-500/10 text-rose-700 dark:text-rose-300',
                                      over && 'border-destructive',
                                    )}
                                  />
                                  {!mcq && row.s.answers[q.id]?.answer && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      tabIndex={-1}
                                      className="size-6"
                                      aria-label={tc('viewAnswer', { name: row.s.name, n: c + 1 })}
                                      onClick={() => setReading({ s: row.s, qid: q.id, n: c + 1 })}
                                    >
                                      <MessageSquareText className="size-3.5" />
                                    </Button>
                                  )}
                                </div>
                                <FieldError id={errId} issue={shownIssue} className="mt-1" />
                              </td>
                            );
                          })}
                          <td className="border-b px-3 py-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Checkbox
                                checked={row.e.absent}
                                disabled={!author || row.readOnly}
                                aria-label={t('absentLabel', { name: row.s.name })}
                                onCheckedChange={(v) => patch(row.s, (ed) => ({ ...ed, absent: v === true }))}
                              />
                              {row.essayPending && (
                                <ToneBadge tone="amber" dot={false}>
                                  {t('essayPending')}
                                </ToneBadge>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {author && (
            <div className="bg-background/90 sticky bottom-3 z-40 grid gap-2 rounded-xl border p-3 shadow-lg backdrop-blur">
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-muted-foreground flex min-w-0 flex-1 items-center gap-2 text-sm">
                  <Info className="size-4 shrink-0" aria-hidden />
                  <span aria-live="polite">{dirty ? t('dirty') : t('maxTotal', { n: maxTotal })}</span>
                </div>
                {error && (
                  <span role="alert" className="text-destructive text-sm">
                    {error}
                  </span>
                )}
                {attempted && invalid && (
                  <span aria-live="polite" className="text-destructive text-sm">
                    {tv('summary')}
                  </span>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 md:h-8"
                  disabled={!dirty}
                  onClick={resetEdits}
                >
                  <Undo2 className="size-4" aria-hidden /> {t('discard')}
                </Button>
                <Button
                  type="button"
                  className="h-10 md:h-8"
                  disabled={!dirty || save.isPending}
                  onClick={trySave}
                >
                  <Save className="size-4" aria-hidden /> {t('stepSave')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 md:h-8"
                  disabled={!canSend}
                  aria-describedby="send-block"
                  onClick={() => {
                    setComponentId((c) => c || componentList[0]?.id || '');
                    setSendDate(ex?.examDate ?? '');
                    setSendOpen(true);
                  }}
                >
                  <BookCheck className="size-4" aria-hidden /> {t('stepSend')}
                </Button>
              </div>
              <p id="send-block" className="text-muted-foreground text-xs">
                {block ? t(`sendBlock.${block}`) : t('sendReady')}
              </p>
            </div>
          )}
        </>
      )}

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetailId(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>{detail.s.name}</DialogTitle>
                <DialogDescription>
                  {[detail.s.className, detail.s.nis].filter(Boolean).join(' · ')} ·{' '}
                  {t('detailTotal', { total: detail.total, max: maxTotal, nilai: detail.percent ?? '-' })}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {statusBadge(detail)}
                {blurBadge(detail.s)}
              </div>
              {author && <p className="text-muted-foreground text-xs">{t('detailSaveHint')}</p>}
              <ul className="grid gap-3">
                {questions.map((q, c) => {
                  const v = detail.e.cells[q.id] ?? '';
                  if (q.type === 'mcq') {
                    const right = v !== '' && v === q.key?.toUpperCase();
                    return (
                      <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                        <span className="w-14 font-medium">{t('questionNo', { n: c + 1 })}</span>
                        <span>{t('keyLabel', { key: q.key ?? '-' })}</span>
                        <span>{t('answerLabel', { answer: v || '-' })}</span>
                        <ToneBadge tone={v === '' ? 'slate' : right ? 'emerald' : 'rose'} dot={false}>
                          {v === '' ? t('blank') : right ? t('correct') : t('incorrect')}
                        </ToneBadge>
                      </li>
                    );
                  }
                  const text = detail.s.answers[q.id]?.answer;
                  return (
                    <li key={q.id} className="grid gap-2 rounded-xl border p-3 text-sm">
                      <p className="font-medium">
                        {t('questionNo', { n: c + 1 })} · {t('essayShort')}
                      </p>
                      <RichText text={examQuestionBody(q.id)} />
                      {text ? (
                        <p className="bg-muted/40 rounded-lg border p-3 break-words whitespace-pre-wrap">
                          {text}
                        </p>
                      ) : (
                        <p className="text-muted-foreground">{t('noAnswerText')}</p>
                      )}
                      <EssayScoreInput
                        id={`detail-${q.id}`}
                        label={t('cellEssay', { name: detail.s.name, n: c + 1 })}
                        value={v}
                        max={q.points}
                        disabled={!editable(detail)}
                        onChange={(nv) => setCell(detail.s, q.id, nv)}
                      />
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!reading} onOpenChange={(o) => !o && setReading(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{tc('answerTitle')}</DialogTitle>
            <DialogDescription>
              {reading ? tc('answerOf', { name: reading.s.name, n: reading.n }) : ''}
            </DialogDescription>
          </DialogHeader>
          {reading && (
            <div className="grid gap-3 text-sm">
              <div>
                <p className="text-muted-foreground mb-1 text-xs">{tc('questionLabel')}</p>
                <RichText text={examQuestionBody(reading.qid)} />
              </div>
              <div>
                <p className="text-muted-foreground mb-1 text-xs">{tc('studentAnswer')}</p>
                {/* Teks siswa: tampil apa adanya (tanpa rumus/gambar), bukan RichText. */}
                <p className="bg-muted/40 rounded-lg border p-3 break-words whitespace-pre-wrap">
                  {reading.s.answers[reading.qid]?.answer}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <FormDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        title={t('sendTitle')}
        description={t('sendBody')}
        submitLabel={t('sendSubmit')}
        validation={sendValidation}
        error={send.error ? te(errorKey(send.error)) : null}
        onSubmit={() => send.mutateAsync()}
      >
        <div className="grid gap-4">
          <div className="grid content-start gap-2">
            <Label htmlFor={sendValidation.idOf('componentId')}>{t('component')}</Label>
            <SelectField
              {...sendValidation.fieldProps('componentId')}
              className={TOUCH_SELECT}
              value={componentId}
              onChange={(e) => setComponentId(e.target.value)}
            >
              {componentList.map((c) => (
                <option key={c.id} value={c.id}>
                  {categoryOf(c) === 'formative' ? `${c.name} (${tg('categoryFormativeShort')})` : c.name}
                </option>
              ))}
            </SelectField>
            <FieldError id={sendValidation.idOf('componentId')} issue={sendValidation.issue('componentId')} />
            {componentList.length === 0 && (
              <p className="text-muted-foreground text-xs">{t('noComponents')}</p>
            )}
            {pickedComponent && (
              <p
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-xs',
                  categoryOf(pickedComponent) === 'formative' ? TONES.slate.soft : TONES.sky.soft,
                )}
              >
                {categoryOf(pickedComponent) === 'formative'
                  ? t('sendCategoryFormative')
                  : tg('categoryNoteSummative')}
              </p>
            )}
          </div>
          {pendingEssays > 0 && (
            <div className="grid content-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-500/40 dark:bg-amber-500/10">
              <p>{t('pendingWarn', { n: pendingEssays })}</p>
              <label className="flex items-center gap-2" htmlFor={sendValidation.idOf('allowPending')}>
                <Checkbox
                  id={sendValidation.idOf('allowPending')}
                  aria-invalid={sendValidation.issue('allowPending') !== undefined}
                  aria-describedby={
                    sendValidation.issue('allowPending')
                      ? `${sendValidation.idOf('allowPending')}-error`
                      : undefined
                  }
                  checked={allowPending}
                  onCheckedChange={(v) => {
                    sendValidation.touch('allowPending');
                    setAllowPending(v === true);
                  }}
                />
                {t('pendingConfirm')}
              </label>
              <FieldError
                id={sendValidation.idOf('allowPending')}
                issue={sendValidation.issue('allowPending')}
              />
            </div>
          )}
          <div className="grid content-start gap-2">
            <Label htmlFor="send-technique">{tg('techniqueLabel')}</Label>
            <SelectField
              id="send-technique"
              className={TOUCH_SELECT}
              value={technique}
              onChange={(e) => setTechnique(techniqueValue(e.target.value))}
            >
              <option value="">{t('sendTechniqueDefault')}</option>
              {TECHNIQUE_OPTIONS.map((tq) => (
                <option key={tq} value={tq}>
                  {tg(techniqueKey(tq))}
                </option>
              ))}
            </SelectField>
            <p className="text-muted-foreground text-xs">{t('sendTechniqueHint')}</p>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="send-date">{t('date')}</Label>
            <DatePicker id="send-date" value={sendDate} onChange={setSendDate} clearable />
            <p className="text-muted-foreground text-xs">{t('dateHint')}</p>
          </div>
        </div>
      </FormDialog>
    </PageBody>
  );
}
