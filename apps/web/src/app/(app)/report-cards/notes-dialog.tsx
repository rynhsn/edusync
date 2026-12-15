'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { FormDialog } from '@/components/form-dialog';
import { FieldError, useFormValidation } from '@/components/form-field-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { cocurricularDraft, SECTION_NOTE_MAX } from '@/lib/report-v2';
import { validateHomeroomNote, validateSections } from './report-card-validation';
import { useReportCard } from './report-data';
import { Textarea } from './textarea';

const NOTE_MAX = 500;

type Field = 'note' | 'cocurricularNote' | 'developmentNote';

const ATTENDANCE_KEYS = ['sick', 'excused', 'absent'] as const;
type AttendanceKey = (typeof ATTENDANCE_KEYS)[number];
type AttendanceDraft = Record<AttendanceKey, string>;
const days = (v: string) => (/^\d{1,3}$/.test(v.trim()) ? Number(v) : null);

interface Target {
  studentId: string;
  name: string;
}

/**
 * Catatan rapor satu murid: catatan wali kelas, catatan kokurikuler, dan (hanya kelas bermode deskriptif) catatan
 * perkembangan. Hanya isian yang berubah yang dikirim.
 */
export function NotesDialog({
  semesterId,
  target,
  onClose,
}: {
  semesterId: string;
  target: Target | null;
  onClose: () => void;
}) {
  const t = useTranslations('reportCards');
  const te = useTranslations();
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const doc = useReportCard(semesterId, target?.studentId ?? null);
  const [note, setNote] = useState('');
  const [cocurricular, setCocurricular] = useState('');
  const [development, setDevelopment] = useState('');
  // Kehadiran isian tangan: menggantikan hitungan absensi harian bila dicentang.
  const [manual, setManual] = useState(false);
  const [attendance, setAttendance] = useState<AttendanceDraft>({ sick: '', excused: '', absent: '' });
  const [error, setError] = useState<string | null>(null);
  const loaded = doc.data;
  const descriptive = loaded?.reportMode === 'descriptive';
  const validation = useFormValidation<Field>({
    errors: {
      ...validateHomeroomNote(note),
      ...validateSections({ cocurricularNote: cocurricular, developmentNote: development }),
    },
    order: ['note', 'cocurricularNote', 'developmentNote'],
    idPrefix: 'rc',
  });

  // Isi awal diambil dari rapor yang sudah ada; ulang setiap kali dialog dibuka untuk siswa lain.
  useEffect(() => {
    if (target) {
      setNote(loaded?.homeroomNote ?? '');
      setCocurricular(loaded?.cocurricularNote ?? '');
      setDevelopment(loaded?.developmentNote ?? '');
      setManual(loaded?.attendance.manual === true);
      setAttendance({
        sick: String(loaded?.attendance.sick ?? 0),
        excused: String(loaded?.attendance.excused ?? 0),
        absent: String(loaded?.attendance.absent ?? 0),
      });
      setError(null);
    }
  }, [target, loaded]);

  const save = useMutation({
    mutationFn: async () => {
      const header = { header: schoolHeader(school.schoolId) };
      const studentId = target?.studentId ?? '';
      if (note.trim() !== (loaded?.homeroomNote ?? '').trim()) {
        unwrap(
          await api.PUT('/v1/report-cards/note', {
            params: header,
            body: { semesterId, studentId, note: note.trim() },
          }),
        );
      }
      const sections = {
        ...(cocurricular.trim() !== (loaded?.cocurricularNote ?? '').trim()
          ? { cocurricularNote: cocurricular.trim() }
          : {}),
        ...(descriptive && development.trim() !== (loaded?.developmentNote ?? '').trim()
          ? { developmentNote: development.trim() }
          : {}),
      };
      const was = loaded?.attendance;
      const changedAttendance = manual
        ? was?.manual !== true || ATTENDANCE_KEYS.some((k) => days(attendance[k]) !== was[k])
        : was?.manual === true;
      if (changedAttendance) {
        unwrap(
          await api.PUT('/v1/report-cards/attendance', {
            params: header,
            body: {
              semesterId,
              studentId,
              attendance: manual
                ? {
                    sick: days(attendance.sick) ?? 0,
                    excused: days(attendance.excused) ?? 0,
                    absent: days(attendance.absent) ?? 0,
                  }
                : null,
            },
          }),
        );
      }
      if (Object.keys(sections).length > 0) {
        unwrap(
          await api.PUT('/v1/report-cards/sections', {
            params: header,
            body: { semesterId, studentId, ...sections },
          }),
        );
      }
    },
    onSuccess: () => {
      toast.success(t('noteSaved'));
      queryClient.invalidateQueries({ queryKey: ['report-cards', school.schoolId] });
      queryClient.invalidateQueries({ queryKey: ['report-card', school.schoolId, semesterId] });
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  const programs = loaded?.cocurricular;
  // Draf hanya disusun di layar dan dimasukkan ke editor; baru tersimpan bila guru menekan Simpan.
  const composeDraft = () =>
    setCocurricular(cocurricularDraft(programs, (key, values) => t(`draft_${key}`, values)));

  const field = (
    name: Field,
    label: string,
    value: string,
    set: (v: string) => void,
    max: number,
    hint?: string,
    action?: ReactNode,
  ) => (
    <div className="grid content-start gap-2">
      <Label htmlFor={validation.idOf(name)}>{label}</Label>
      <Textarea
        {...validation.fieldProps(name)}
        rows={name === 'note' ? 5 : 4}
        maxLength={max}
        disabled={!loaded}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <FieldError id={validation.idOf(name)} issue={validation.issue(name)} />
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      {action}
      <p className="text-muted-foreground text-right text-xs tabular-nums">
        {value.length}/{max}
      </p>
    </div>
  );

  return (
    <FormDialog
      open={!!target}
      title={t('notesTitle')}
      description={target?.name}
      submitLabel={t('save')}
      error={error}
      validation={validation}
      disabled={
        !loaded || save.isPending || (manual && ATTENDANCE_KEYS.some((k) => days(attendance[k]) === null))
      }
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      onSubmit={() => save.mutateAsync()}
    >
      <div className="grid content-start gap-4">
        {field('note', t('homeroomNote'), note, setNote, NOTE_MAX)}
        {field(
          'cocurricularNote',
          t('cocurricular'),
          cocurricular,
          setCocurricular,
          SECTION_NOTE_MAX,
          t('cocurricularHint'),
          programs?.length ? (
            <div className="grid gap-1">
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full justify-center md:h-8 md:w-fit"
                onClick={composeDraft}
              >
                {t('cocurricularDraftButton')}
              </Button>
              <p className="text-muted-foreground text-xs">{t('cocurricularDraftHint')}</p>
            </div>
          ) : undefined,
        )}
        {descriptive &&
          field(
            'developmentNote',
            t('development'),
            development,
            setDevelopment,
            SECTION_NOTE_MAX,
            t('developmentHint'),
          )}
        <fieldset className="grid gap-3 rounded-md border p-3">
          <legend className="px-1 text-sm font-medium">{t('attendanceTitle')}</legend>
          <div className="flex items-center gap-2">
            <Checkbox
              id="rc-att-manual"
              checked={manual}
              disabled={!loaded}
              onCheckedChange={(v) => setManual(v === true)}
            />
            <Label htmlFor="rc-att-manual">{t('attendanceManual')}</Label>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {ATTENDANCE_KEYS.map((k) => (
              <div key={k} className="grid gap-1">
                <Label htmlFor={`rc-att-${k}`}>{t(`attendance_${k}`)}</Label>
                <Input
                  id={`rc-att-${k}`}
                  inputMode="numeric"
                  maxLength={3}
                  disabled={!loaded || !manual}
                  aria-invalid={manual && days(attendance[k]) === null}
                  value={attendance[k]}
                  onChange={(e) => setAttendance((a) => ({ ...a, [k]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <p className="text-muted-foreground text-xs">{t('attendanceHint')}</p>
        </fieldset>
      </div>
    </FormDialog>
  );
}
