'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookCheck, ChevronLeft, ChevronRight, ClipboardList, Info, Minus, Plus } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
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
import { countWritable, isReadOnlyRow, nextEditableIndex } from '@/lib/read-only-rows';
import { cn } from '@/lib/utils';
import { SEND_ORDER, type SendField, validateEssayScore, validateSend } from '../../exam-validation';
import {
  baselineOf,
  cardSummary,
  changedRecords,
  type Edit,
  isCbt,
  type Question,
  type RecordOut,
  round2,
  type Student,
  saveDelay,
  saveStatus,
  sendBlock,
  shouldWarnUnload,
  stepScore,
  ungradedCount,
} from './scores-logic';

type Mode = 'summary' | 'essay' | 'sheet';

const CELL =
  'border-input h-11 rounded-md border bg-transparent text-center tabular-nums outline-none sm:h-9 focus-visible:ring-ring/50 focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60';
const SHEET_CELL =
  'border-input h-8 w-10 rounded-md border bg-transparent px-0 text-center text-sm tabular-nums outline-none focus-visible:ring-ring/50 focus-visible:ring-2 disabled:cursor-not-allowed';
/** Lembar menampilkan soal per kelompok ini supaya tidak perlu menggulir ke samping. */
const SHEET_GROUP = 10;
const STEP_BTN = 'size-11 shrink-0 sm:size-9';
const DOT: Record<string, string> = {
  slate: 'bg-slate-400',
  emerald: 'bg-emerald-500',
  sky: 'bg-sky-500',
  violet: 'bg-violet-500',
  amber: 'bg-amber-500',
};

function useIsLg() {
  const [v, setV] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(min-width: 1024px)');
    const f = () => setV(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return v;
}

/** Skor esai satu murid dengan tombol − / +: dipakai di panel murid dan di tampilan Koreksi uraian. */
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
  const t = useTranslations('examScores');
  const issue = validateEssayScore(value, max);
  return (
    <div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className={STEP_BTN}
          disabled={disabled}
          aria-label={t('scoreMinus')}
          onClick={() => onChange(stepScore(value, -1, max))}
        >
          <Minus className="size-4" aria-hidden />
        </Button>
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
          className={cn(CELL, 'w-16', issue && 'border-destructive')}
        />
        <Button
          type="button"
          variant="outline"
          className={STEP_BTN}
          disabled={disabled}
          aria-label={t('scorePlus')}
          onClick={() => onChange(stepScore(value, 1, max))}
        >
          <Plus className="size-4" aria-hidden />
        </Button>
        <span className="text-muted-foreground text-sm">/ {max}</span>
      </div>
      <FieldError id={id} issue={issue} className="mt-1" />
    </div>
  );
}

/** Input nilai ujian: ringkasan + isian per murid, koreksi uraian, dan lembar; tersimpan otomatis. */
export function ScoresView({ id }: { id: string }) {
  const t = useTranslations('examScores');
  const tc = useTranslations('examCbtAdmin');
  const locale = useLocale();
  const te = useTranslations();
  const tg = useTranslations('grades');
  const { school, can } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const author = can('exam:author');
  const sheetKey = ['exam-scoresheet', school.schoolId, id];
  const grid = useRef<HTMLDivElement>(null);
  const essayList = useRef<HTMLDivElement>(null);
  const isLg = useIsLg();
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [componentId, setComponentId] = useState('');
  const [sendDate, setSendDate] = useState('');
  const [technique, setTechnique] = useState<TechniqueValue>('');
  const [allowPending, setAllowPending] = useState(false);
  const [modeChoice, setModeChoice] = useState<Mode | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [essayQid, setEssayQid] = useState('');
  const [sheetPage, setSheetPage] = useState(0);
  // Sel lembar yang sudah ditinggalkan (blur): galat sel baru tampil setelah itu.
  const [touchedCells, setTouchedCells] = useState<Set<string>>(() => new Set());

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
  // Dirty = ada sel yang BEDA dari data server. `records` = bagian yang lolos validasi dan boleh dikirim.
  const dirty = changedRecords(students, questions, edits).length > 0;
  const records = changedRecords(students, questions, edits, (q, v) => !validateEssayScore(v, q.points));
  const hasReadOnly = students.some(isReadOnlyRow);
  // Lulusan tidak ikut dikirim ke buku nilai, jadi esai mereka yang belum dinilai bukan "perlu diisi".
  const pendingEssays = countWritable(students, (s) => s.entered && !s.absent && s.essayPending);
  const ungraded = ungradedCount(students, questions, edits);
  const cbtRows = students.filter(isCbt);
  const mode: Mode = modeChoice ?? 'summary';
  const essayQuestions = questions.filter((q) => q.type === 'essay');
  const essayQ = essayQuestions.find((q) => q.id === essayQid) ?? essayQuestions[0];

  const sheetPages = Math.ceil(questions.length / SHEET_GROUP);
  const sheetGroup = Math.min(sheetPage, Math.max(0, sheetPages - 1));
  const sheetCols = questions
    .map((q, c) => ({ q, c }))
    .slice(sheetGroup * SHEET_GROUP, (sheetGroup + 1) * SHEET_GROUP);

  const view = (s: Student): Edit => edits[s.studentId] ?? baselineOf(s, questions);

  const rows = students.map((s, r) => {
    const e = view(s);
    const readOnly = isReadOnlyRow(s);
    const card = cardSummary(s, e, questions, maxTotal, !!edits[s.studentId]);
    // Galat per sel skor esai, kuncinya "baris-kolom" seperti data-cell. Siswa tidak hadir tidak diperiksa.
    const cellIssues: Record<string, FieldIssue> = {};
    if (!e.absent && !readOnly) {
      questions.forEach((q, c) => {
        if (q.type !== 'essay') return;
        const issue = validateEssayScore(e.cells[q.id] ?? '', q.points);
        if (issue) cellIssues[`${r}-${c}`] = issue;
      });
    }
    return { s, e, readOnly, studentStatus: s.studentStatus, card, cellIssues };
  });
  const invalid = rows.some((r) => Object.keys(r.cellIssues).length > 0);
  const percents = rows.flatMap((r) => (r.card.percent === null ? [] : [r.card.percent]));
  const stats = {
    entered: rows.filter((r) => r.card.shown).length,
    absent: rows.filter((r) => r.e.absent).length,
    avg: percents.length ? round2(percents.reduce((a, b) => a + b, 0) / percents.length) : null,
    min: percents.length ? Math.min(...percents) : null,
    max: percents.length ? Math.max(...percents) : null,
  };
  // Layar lebar: murid terpilih tampil di panel kanan (default yang pertama); layar kecil: dialog layar penuh.
  const activeRow = rows.find((r) => r.s.studentId === detailId) ?? (isLg ? rows[0] : undefined);
  const activeIndex = activeRow ? rows.indexOf(activeRow) : -1;

  const status = saveStatus({ dirty, savable: records.length, saving: false, failed });

  function patch(s: Student, fn: (e: Edit) => Edit) {
    setFailed(false);
    setEdits((prev) => ({ ...prev, [s.studentId]: fn(prev[s.studentId] ?? view(s)) }));
  }
  const setCell = (s: Student, qid: string, v: string) =>
    patch(s, (ed) => ({ ...ed, cells: { ...ed.cells, [qid]: v } }));

  const save = useMutation({
    // Hanya sel yang berubah dan valid yang dikirim (lihat changedRecords); teks esai CBT tidak pernah dikirim ulang.
    mutationFn: async (recs: RecordOut[]) =>
      unwrap(
        await api.PUT('/v1/exams/{id}/scoresheet', {
          params: { ...header, path: { id } },
          body: { records: recs },
        }),
      ),
    onSuccess: (data) => {
      setFailed(false);
      setError(null);
      queryClient.setQueryData(sheetKey, data);
      // Buang suntingan yang kini sama dengan server; suntingan yang dibuat selama menyimpan tetap ada.
      const ss = data.students as Student[];
      const qs = data.questions as Question[];
      setEdits((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(
            ([sid, e]) =>
              changedRecords(
                ss.filter((s) => s.studentId === sid),
                qs,
                { [sid]: e },
              ).length > 0,
          ),
        ),
      );
    },
    onError: (e) => {
      setFailed(true);
      setError(te(errorKey(e)));
    },
  });
  const liveStatus = save.isPending ? 'saving' : status;

  // Simpan otomatis ~800 ms setelah perubahan terakhir. Setelah gagal tidak mengulang sendiri (lihat saveDelay).
  const doSave = useRef<() => void>(() => {});
  doSave.current = () => {
    if (!save.isPending && records.length > 0) save.mutate(records);
  };
  const delay = saveDelay(liveStatus);
  const signature = JSON.stringify(records);
  // biome-ignore lint/correctness/useExhaustiveDependencies: signature mewakili isi `records`; doSave selalu terbaru.
  useEffect(() => {
    if (delay === null) return;
    const h = setTimeout(() => doSave.current(), delay);
    return () => clearTimeout(h);
  }, [delay, signature]);
  /** Simpan segera (pindah murid, tutup panel, ganti tampilan). */
  const flush = () => doSave.current();
  function retry() {
    setFailed(false);
    if (records.length > 0) save.mutate(records);
  }
  useEffect(() => {
    if (!shouldWarnUnload(liveStatus)) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [liveStatus]);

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

  function chooseMode(m: Mode) {
    flush();
    setModeChoice(m);
  }
  function openStudent(sid: string | null) {
    flush();
    setDetailId(sid);
  }
  function go(delta: number) {
    const next = rows[activeIndex + delta];
    if (next) openStudent(next.s.studentId);
  }

  /** Pindah fokus ke sel lain; sel diberi `data-cell="baris-kolom"`. */
  function focusCell(r: number, c: number) {
    const el = grid.current?.querySelector<HTMLInputElement>(`[data-cell="${r}-${c}"]`);
    if (el && !el.disabled) {
      el.focus();
      el.select();
    }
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
  const sub = (s: Student) => [multiClass ? s.className : null, s.nis].filter(Boolean).join(' · ');

  const loading = sheet.isPending || exam.isPending;
  const ex = exam.data;
  const componentList = components.data ?? [];
  const pickedComponent = componentList.find((c) => c.id === componentId);
  const block = sendBlock({
    dirty: dirty || save.isPending,
    invalid,
    hasData: students.some((s) => !isReadOnlyRow(s) && s.entered),
  });
  const canSend = author && block === null;
  const sendValidation = useFormValidation<SendField>({
    errors: validateSend({ componentId, pendingEssays, allowPending }),
    order: SEND_ORDER,
    idPrefix: 'send',
  });

  const statusTone = (row: (typeof rows)[number]) =>
    row.e.absent
      ? 'slate'
      : row.s.submittedAt
        ? 'emerald'
        : row.s.startedAt
          ? 'sky'
          : row.s.entered
            ? 'violet'
            : 'amber';
  const statusBadge = (row: (typeof rows)[number]) => {
    const { s, e } = row;
    const label = e.absent
      ? t('statusAbsent')
      : s.submittedAt
        ? tc('submittedAt', { time: clock(s.submittedAt) })
        : s.startedAt
          ? tc('working', { time: clock(s.startedAt) })
          : s.entered
            ? t('statusPaper')
            : t('statusNotYet');
    return (
      <ToneBadge tone={statusTone(row)} dot={false}>
        {label}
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

  const statusText = {
    saved: t('statusSaved'),
    pending: t('statusSaving'),
    saving: t('statusSaving'),
    failed: t('statusFailed'),
    invalid: t('statusInvalid'),
  }[liveStatus];
  const saveIndicator = author && (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span
        role="status"
        aria-live="polite"
        className={cn(
          'text-muted-foreground',
          (liveStatus === 'failed' || liveStatus === 'invalid') && 'text-destructive',
        )}
      >
        {statusText}
      </span>
      {liveStatus === 'failed' && (
        <>
          {error && (
            <span role="alert" className="text-destructive text-xs">
              {error}
            </span>
          )}
          <Button type="button" size="sm" variant="outline" onClick={retry}>
            {t('retry')}
          </Button>
        </>
      )}
    </div>
  );

  /** Isi panel murid: soal PG sebagai tombol huruf, lalu esai dengan skor − / +. */
  const studentBody = (row: (typeof rows)[number]) => {
    const { s } = row;
    const cbt = isCbt(s);
    const off = !editable(row);
    const mcqs = questions.map((q, c) => ({ q, c })).filter((x) => x.q.type === 'mcq');
    const essays = questions.map((q, c) => ({ q, c })).filter((x) => x.q.type === 'essay');
    return (
      <div className="grid gap-4">
        {author && !row.readOnly && (
          <label
            className="flex min-h-11 items-center gap-2 text-sm sm:min-h-0"
            htmlFor={`absent-${s.studentId}`}
          >
            <Checkbox
              id={`absent-${s.studentId}`}
              checked={row.e.absent}
              aria-label={t('absentLabel', { name: s.name })}
              onCheckedChange={(v) => patch(s, (ed) => ({ ...ed, absent: v === true }))}
            />
            {t('absent')}
          </label>
        )}
        {mcqs.length > 0 && (
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {mcqs.map(({ q, c }) => {
              const v = row.e.cells[q.id] ?? '';
              const key = q.key?.toUpperCase() ?? '';
              const right = v !== '' && v === key;
              const locked = off || cbt;
              return (
                <li key={q.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="w-12 text-sm font-medium">{t('questionNo', { n: c + 1 })}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {q.optionKeys.map((k) => {
                      const K = k.toUpperCase();
                      const picked = v === K;
                      return (
                        <button
                          key={k}
                          type="button"
                          aria-pressed={picked}
                          aria-label={t('optionAria', { key: K, n: c + 1 })}
                          disabled={locked}
                          onClick={() => setCell(s, q.id, picked ? '' : K)}
                          className={cn(
                            'focus-visible:ring-ring/50 size-11 rounded-md border text-sm font-semibold outline-none focus-visible:ring-2 disabled:cursor-not-allowed sm:size-9',
                            K === key && 'border-emerald-500/70',
                            picked &&
                              (right
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'border-rose-400 bg-rose-500/15 text-rose-700 dark:text-rose-300'),
                            locked && !picked && 'opacity-60',
                          )}
                        >
                          {K}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-muted-foreground text-xs">
                    {t('keyLabel', { key: q.key ?? '-' })} ·{' '}
                    {v === '' ? t('blank') : right ? t('correct') : t('incorrect')}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {cbt && mcqs.length > 0 && <p className="text-muted-foreground text-xs">{t('lockedHint')}</p>}
        {essays.length > 0 && (
          <ul className="grid gap-3">
            {essays.map(({ q, c }) => {
              const text = s.answers[q.id]?.answer;
              return (
                <li key={q.id} className="grid gap-2 rounded-xl border p-3 text-sm">
                  <p className="font-medium">
                    {t('questionNo', { n: c + 1 })} · {t('essayShort')}
                  </p>
                  <RichText text={examQuestionBody(q.id)} />
                  {text ? (
                    // Teks siswa: tampil apa adanya (tanpa rumus/gambar), bukan RichText.
                    <p className="bg-muted/40 rounded-lg border p-3 break-words whitespace-pre-wrap">
                      {text}
                    </p>
                  ) : (
                    <p className="text-muted-foreground">{t('noAnswerText')}</p>
                  )}
                  <EssayScoreInput
                    id={`detail-${s.studentId}-${q.id}`}
                    label={t('cellEssay', { name: s.name, n: c + 1 })}
                    value={row.e.cells[q.id] ?? ''}
                    max={q.points}
                    disabled={off}
                    onChange={(nv) => setCell(s, q.id, nv)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };
  const studentMeta = (row: (typeof rows)[number]) =>
    `${[row.s.className, row.s.nis].filter(Boolean).join(' · ')} · ${t('detailTotal', {
      total: row.card.total,
      max: maxTotal,
      nilai: row.card.percent ?? '-',
    })}`;
  const studentNav = (
    <div className="bg-popover sticky bottom-0 flex items-center justify-between gap-2 border-t pt-3">
      <Button
        type="button"
        variant="outline"
        className="h-11 sm:h-9"
        disabled={activeIndex <= 0}
        onClick={() => go(-1)}
      >
        <ChevronLeft className="size-4" aria-hidden /> {t('prevStudent')}
      </Button>
      {saveIndicator}
      <Button
        type="button"
        variant="outline"
        className="h-11 sm:h-9"
        disabled={activeIndex < 0 || activeIndex >= rows.length - 1}
        onClick={() => go(1)}
      >
        {t('nextStudent')} <ChevronRight className="size-4" aria-hidden />
      </Button>
    </div>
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
              [t('sumStudents'), students.length, ''],
              [t('sumEntered'), stats.entered, ''],
              [t('sumAbsent'), stats.absent, ''],
              [t('sumAvg'), stats.avg === null ? '-' : stats.avg, ''],
              [t('sumMin'), stats.min === null ? '-' : stats.min, 'hidden sm:block'],
              [t('sumMax'), stats.max === null ? '-' : stats.max, 'hidden sm:block'],
            ].map(([label, value, cls]) => (
              <div key={label} className={String(cls)}>
                <p className="text-muted-foreground text-xs">{label}</p>
                <p className="font-heading text-lg font-semibold tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          {cbtRows.length > 0 && (
            <p className="text-muted-foreground text-sm">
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
                ['essay', ungraded > 0 ? t('viewEssayCount', { n: ungraded }) : t('viewEssay')],
                ['sheet', t('viewSheet')],
              ] as [Mode, string][]
            ).map(([m, label]) => (
              <Button
                key={m}
                type="button"
                variant={mode === m ? 'default' : 'outline'}
                aria-pressed={mode === m}
                className="h-11 sm:h-9"
                disabled={m === 'essay' && essayQuestions.length === 0}
                onClick={() => chooseMode(m)}
              >
                {label}
              </Button>
            ))}
          </fieldset>

          {mode === 'summary' && (
            <div className="grid gap-4 lg:grid-cols-[20rem_1fr] lg:items-start">
              <ul
                aria-label={t('studentList')}
                className="grid gap-2 lg:max-h-[72vh] lg:gap-0.5 lg:overflow-auto lg:pr-3"
              >
                {rows.map((row) => {
                  const c = row.card;
                  const active = activeRow?.s.studentId === row.s.studentId;
                  return (
                    <li key={row.s.studentId} className="min-w-0">
                      <button
                        type="button"
                        aria-label={t('openDetail', { name: row.s.name })}
                        aria-current={active ? 'true' : undefined}
                        onClick={() => openStudent(row.s.studentId)}
                        className={cn(
                          'bg-card focus-visible:ring-ring/50 flex min-h-11 w-full items-start justify-between gap-3 rounded-xl border p-3 text-left outline-none focus-visible:ring-2 lg:items-center lg:rounded-lg lg:border-transparent lg:bg-transparent lg:p-2',
                          row.e.absent && 'opacity-70',
                          active && 'lg:bg-accent',
                        )}
                      >
                        <span className="flex min-w-0 items-start gap-2">
                          <span
                            aria-hidden
                            className={cn(
                              'mt-1.5 hidden size-2 shrink-0 rounded-full lg:block',
                              DOT[statusTone(row)],
                            )}
                          />
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{row.s.name}</span>
                            <span className="text-muted-foreground block text-xs">{sub(row.s)}</span>
                            <span className="mt-1 flex flex-wrap items-center gap-1.5 lg:hidden">
                              {statusBadge(row)}
                              {row.readOnly && (
                                <ToneBadge tone="slate" dot={false}>
                                  {t('graduatedBadge')}
                                </ToneBadge>
                              )}
                              {blurBadge(row.s)}
                            </span>
                            {c.shown && (
                              <span className="text-muted-foreground mt-1 block text-xs tabular-nums lg:hidden">
                                {t('mcqScore')} {c.mcq}/{c.mcqMax} · {t('essayScore')} {c.essay}/{c.essayMax}
                              </span>
                            )}
                            {c.ungraded > 0 && (
                              <span className="mt-1 block text-xs text-amber-700 lg:hidden dark:text-amber-300">
                                {t('ungradedBadge', { n: c.ungraded })}
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          {c.ungraded > 0 && (
                            <span
                              title={t('ungradedBadge', { n: c.ungraded })}
                              className="hidden rounded-full bg-amber-500/15 px-1.5 text-xs text-amber-700 tabular-nums lg:inline dark:text-amber-300"
                            >
                              {c.ungraded}
                            </span>
                          )}
                          <span className="font-heading text-lg font-semibold tabular-nums lg:text-base">
                            {c.percent ?? '-'}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {isLg && activeRow && (
                <section className="bg-card grid gap-4 rounded-2xl border p-4" aria-label={activeRow.s.name}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-heading text-lg font-semibold">{activeRow.s.name}</h2>
                      <p className="text-muted-foreground text-sm">{studentMeta(activeRow)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {statusBadge(activeRow)}
                      {blurBadge(activeRow.s)}
                    </div>
                  </div>
                  {studentBody(activeRow)}
                  {studentNav}
                </section>
              )}
            </div>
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
                          <span className="text-muted-foreground text-xs font-normal">{sub(row.s)}</span>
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
              <p className="text-muted-foreground text-xs sm:hidden">
                {t('sheetPhoneHint')}{' '}
                <Link href={`/exams/${id}/scan`} className="text-primary underline underline-offset-2">
                  {t('scanLink')}
                </Link>
              </p>
              <p className="text-muted-foreground hidden text-xs sm:block">{t('sheetHint')}</p>
              {sheetPages > 1 && (
                <fieldset className="hidden flex-wrap gap-2 sm:flex">
                  <legend className="sr-only">{t('sheetGroup')}</legend>
                  {Array.from({ length: sheetPages }, (_, g) => (
                    <Button
                      // biome-ignore lint/suspicious/noArrayIndexKey: kelompok soal berurutan tetap.
                      key={g}
                      type="button"
                      size="sm"
                      variant={g === sheetGroup ? 'default' : 'outline'}
                      aria-pressed={g === sheetGroup}
                      onClick={() => setSheetPage(g)}
                    >
                      {t('sheetRange', {
                        from: g * SHEET_GROUP + 1,
                        to: Math.min(questions.length, (g + 1) * SHEET_GROUP),
                      })}
                    </Button>
                  ))}
                </fieldset>
              )}
              <div
                ref={grid}
                className="bg-card hidden max-h-[70vh] overflow-auto rounded-2xl border sm:block"
              >
                <table className="w-full border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr>
                      <th className="bg-card sticky top-0 z-10 border-b px-3 py-2 text-left font-medium">
                        {t('student')}
                      </th>
                      <th className="bg-card sticky top-0 z-10 w-16 border-b px-2 py-2 text-right font-medium">
                        {t('nilai')}
                      </th>
                      {sheetCols.map(({ q, c }) => (
                        <th
                          key={q.id}
                          className="bg-card sticky top-0 z-10 w-14 border-b px-1 py-2 text-center"
                        >
                          <div className="font-medium">{t('questionNo', { n: c + 1 })}</div>
                          <div className="text-muted-foreground text-[0.7rem] font-normal">
                            {q.type === 'mcq' ? t('mcqShort') : t('essayShort')} · {q.points}
                          </div>
                          {q.type === 'mcq' && (
                            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              {t('keyShort', { key: q.key ?? '-' })}
                            </div>
                          )}
                        </th>
                      ))}
                      <th className="bg-card sticky top-0 z-10 w-16 border-b px-2 py-2 text-center font-medium">
                        {t('absent')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, r) => {
                      const cbt = isCbt(row.s);
                      return (
                        <tr
                          key={row.s.studentId}
                          className={cn(
                            (row.e.absent || row.readOnly) && 'bg-muted/40',
                            row.e.absent && 'opacity-70',
                          )}
                        >
                          <td className="border-b px-3 py-1.5">
                            <div className="flex items-center gap-2">
                              <span className="min-w-0 truncate font-medium">{row.s.name}</span>
                              {row.readOnly && (
                                <ToneBadge tone="slate" dot={false}>
                                  {t('graduatedBadge')}
                                </ToneBadge>
                              )}
                            </div>
                            <div className="text-muted-foreground text-xs">{sub(row.s)}</div>
                          </td>
                          <td className="border-b px-2 py-1.5 text-right tabular-nums">
                            <span className="font-semibold">{row.card.percent ?? '-'}</span>
                          </td>
                          {sheetCols.map(({ q, c }) => {
                            const v = row.e.cells[q.id] ?? '';
                            const mcq = q.type === 'mcq';
                            // Pilihan ganda hasil CBT hanya dibaca: salah ketik tidak boleh mengubah jawaban murid.
                            const locked = mcq && cbt;
                            const right = mcq && v !== '' && v === q.key?.toUpperCase();
                            const wrong = mcq && v !== '' && !right;
                            const cellKey = `${r}-${c}`;
                            const cellIssue = row.cellIssues[cellKey];
                            const over = cellIssue !== undefined && touchedCells.has(cellKey);
                            const errId = `score-${cellKey}`;
                            return (
                              <td key={q.id} className="border-b px-1 py-1.5 text-center align-top">
                                <input
                                  data-cell={cellKey}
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
                                    SHEET_CELL,
                                    (row.readOnly || locked) &&
                                      'bg-muted/60 text-muted-foreground border-dashed',
                                    right &&
                                      'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                                    wrong &&
                                      'border-rose-400 bg-rose-500/10 text-rose-700 dark:text-rose-300',
                                    over && 'border-destructive',
                                  )}
                                />
                                {over && <FieldError id={errId} issue={cellIssue} className="mt-1" />}
                              </td>
                            );
                          })}
                          <td className="border-b px-2 py-1.5 text-center">
                            <Checkbox
                              checked={row.e.absent}
                              disabled={!author || row.readOnly}
                              aria-label={t('absentLabel', { name: row.s.name })}
                              onCheckedChange={(v) => patch(row.s, (ed) => ({ ...ed, absent: v === true }))}
                            />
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
            <div className="bg-background/90 sticky bottom-3 z-40 grid gap-1.5 rounded-xl border p-3 shadow-lg backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {saveIndicator}
                <Button
                  type="button"
                  className="h-11 sm:h-9"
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

      <Dialog
        open={!isLg && !!activeRow}
        onOpenChange={(o) => {
          if (!o) openStudent(null);
        }}
      >
        <DialogContent className="h-dvh max-h-dvh w-screen max-w-none overflow-y-auto rounded-none p-3 sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-xl sm:p-4">
          {activeRow && (
            <>
              <DialogHeader className="pr-8">
                <DialogTitle>{activeRow.s.name}</DialogTitle>
                <DialogDescription>{studentMeta(activeRow)}</DialogDescription>
              </DialogHeader>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {statusBadge(activeRow)}
                {blurBadge(activeRow.s)}
              </div>
              {studentBody(activeRow)}
              {studentNav}
            </>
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
