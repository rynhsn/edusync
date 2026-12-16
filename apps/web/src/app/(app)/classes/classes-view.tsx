'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  CalendarDays,
  Layers,
  Pencil,
  Plus,
  School,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { FieldError, TOUCH_INPUT, TOUCH_SELECT, useFormValidation } from '@/components/form-field-error';
import { LevelField } from '@/components/level-field';
import { ConfirmDelete, ListSkeleton, REVEAL, RowMenu, SearchBox } from '@/components/master-kit';
import { PageBody, PageHeader } from '@/components/page-header';
import { Pager, usePaged } from '@/components/pager';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { EmptyPanel, MODULE_TONE, StatCard, StatGrid, TONES, Toolbar, UserAvatar } from '@/components/ui-kit';
import { subjectsFor } from '@/lib/academic-mapping';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey, errorKeyIn } from '@/lib/errors';
import {
  CLASS_ORDER,
  type ClassField,
  SUBJECT_ORDER,
  type SubjectField,
  validateClass,
  validateSubject,
} from '@/lib/form-validation';
import {
  PROGRAM_DURATIONS,
  type ProgramConfigDraft,
  programConfigPatch,
  programConfigToDraft,
} from '@/lib/level-config';
import { useSchoolLevels } from '@/lib/school-settings';
import { useAcademicMapping } from '@/lib/use-academic-mapping';
import { cn } from '@/lib/utils';

/**
 * Lama studi dan tingkat akhir program (K3). SMK dapat berlangsung 3 atau 4 tahun; tingkat akhir menentukan kelas
 * yang dianggap kelas akhir saat kenaikan kelas dan salin tahun ajaran. Kosong = tingkat tertinggi sekolah.
 */
function ProgramConfigFields({
  idPrefix,
  value,
  onChange,
  levels,
}: {
  idPrefix: string;
  value: ProgramConfigDraft;
  onChange: (next: ProgramConfigDraft) => void;
  levels: { code: string; label: string }[];
}) {
  const t = useTranslations('classes');
  return (
    <>
      <div className="grid content-start gap-2">
        <Label htmlFor={`${idPrefix}-duration`}>{t('programDuration')}</Label>
        <SelectField
          id={`${idPrefix}-duration`}
          className={TOUCH_SELECT}
          value={value.durationYears}
          onChange={(e) =>
            onChange({ ...value, durationYears: e.target.value as ProgramConfigDraft['durationYears'] })
          }
        >
          <option value="">{t('programDurationNone')}</option>
          {PROGRAM_DURATIONS.map((y) => (
            <option key={y} value={String(y)}>
              {t('programDurationYears', { years: y })}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor={`${idPrefix}-final`}>{t('programFinalLevel')}</Label>
        <SelectField
          id={`${idPrefix}-final`}
          className={TOUCH_SELECT}
          value={value.finalLevelCode}
          onChange={(e) => onChange({ ...value, finalLevelCode: e.target.value })}
        >
          <option value="">{t('programFinalAuto')}</option>
          {levels.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
          {value.finalLevelCode !== '' && !levels.some((l) => l.code === value.finalLevelCode) && (
            <option value={value.finalLevelCode}>{value.finalLevelCode}</option>
          )}
        </SelectField>
      </div>
      <p className="text-muted-foreground text-xs sm:col-span-2">{t('programConfigHelp')}</p>
    </>
  );
}

type TeacherOption = { id: string; fullName: string; status: string };

/** Guru pendamping (team teaching) satu mapel di satu kelas: chip per guru (lepas dengan ×) dan tambah. */
function CoTeachers({
  classId,
  subjectId,
  mainTeacherId,
  coTeachers,
  teachers,
  manage,
  onChanged,
}: {
  classId: string;
  subjectId: string;
  mainTeacherId: string;
  coTeachers: { teacherId: string; teacherName: string; partLabel: string | null }[];
  teachers: TeacherOption[];
  manage: boolean;
  onChanged: () => void;
}) {
  const t = useTranslations('classes');
  const te = useTranslations();
  const { school } = useSchool();
  const header = { header: schoolHeader(school.schoolId) };
  const [adding, setAdding] = useState(false);
  const [teacherId, setTeacherId] = useState('');
  const [part, setPart] = useState('');
  const path = (tid: string) => ({ id: classId, subjectId, teacherId: tid });

  const add = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.PUT('/v1/classes/{id}/assignments/{subjectId}/co-teachers/{teacherId}', {
          params: { ...header, path: path(teacherId) },
          body: { partLabel: part.trim() || null },
        }),
      ),
    onSuccess: () => {
      setTeacherId('');
      setPart('');
      setAdding(false);
      onChanged();
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });
  const remove = useMutation({
    mutationFn: async (tid: string) =>
      unwrap(
        await api.DELETE('/v1/classes/{id}/assignments/{subjectId}/co-teachers/{teacherId}', {
          params: { ...header, path: path(tid) },
        }),
      ),
    onSuccess: onChanged,
    onError: (e) => toast.error(te(errorKey(e))),
  });

  if (coTeachers.length === 0 && !manage) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs" title={t('coTeachersHint')}>
      {coTeachers.map((c) => (
        <span
          key={c.teacherId}
          className="bg-muted inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5"
        >
          {c.teacherName}
          {c.partLabel ? <span className="text-muted-foreground">· {c.partLabel}</span> : null}
          {manage && (
            <button
              type="button"
              className="hover:bg-background rounded-full p-0.5"
              aria-label={t('coRemove', { name: c.teacherName })}
              disabled={remove.isPending}
              onClick={() => remove.mutate(c.teacherId)}
            >
              <X className="size-3" />
            </button>
          )}
        </span>
      ))}
      {manage &&
        (adding ? (
          <div className="flex w-full flex-wrap items-center gap-2">
            <SelectField
              aria-label={t('coTeachers')}
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
            >
              {[
                <option key="" value="">
                  {t('choose')}
                </option>,
                ...teachers
                  .filter(
                    (x) =>
                      x.status === 'active' &&
                      x.id !== mainTeacherId &&
                      !coTeachers.some((c) => c.teacherId === x.id),
                  )
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.fullName}
                    </option>
                  )),
              ]}
            </SelectField>
            <Input
              aria-label={t('coPartPlaceholder')}
              placeholder={t('coPartPlaceholder')}
              maxLength={80}
              value={part}
              onChange={(e) => setPart(e.target.value)}
              className="w-48"
            />
            <Button size="sm" disabled={!teacherId || add.isPending} onClick={() => add.mutate()}>
              {t('coAddAction')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>
              {t('cancel')}
            </Button>
          </div>
        ) : (
          <button
            type="button"
            className="text-primary inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 hover:underline"
            onClick={() => setAdding(true)}
          >
            <Plus className="size-3" /> {t('coTeacherAdd')}
          </button>
        ))}
    </div>
  );
}

/**
 * Guru pengampu satu kelas: satu baris per mapel (mapel struktur tingkat/jurusan kelas ini + mapel yang sudah diampu),
 * guru dipilih langsung di baris dan tersimpan seketika; "Belum ada pengampu" melepasnya.
 */
function Assignments({
  classId,
  level,
  programId,
  yearId,
}: {
  classId: string;
  level: string;
  programId: string | null;
  yearId: string;
}) {
  const t = useTranslations('classes');
  const te = useTranslations();
  const { school, can } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const manage = can('class:manage');
  const key = ['assignments', school.schoolId, classId];
  const [extra, setExtra] = useState<string[]>([]);
  const [fillTeacher, setFillTeacher] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const mapping = useAcademicMapping(yearId).data;

  const assignments = useQuery({
    queryKey: key,
    queryFn: async () =>
      unwrap(await api.GET('/v1/classes/{id}/assignments', { params: { ...header, path: { id: classId } } })),
  });
  const subjects = useQuery({
    queryKey: ['subjects', school.schoolId],
    enabled: can('subject:read'),
    queryFn: async () => unwrap(await api.GET('/v1/subjects', { params: header })),
  });
  const teachers = useQuery({
    queryKey: ['teachers', school.schoolId, ''],
    enabled: can('teacher:read'),
    queryFn: async () => unwrap(await api.GET('/v1/teachers', { params: { ...header, query: {} } })),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: ['academic-mapping', school.schoolId, yearId] });
  };
  /** Satu mapel: guru baru (PUT) atau kosong (DELETE). */
  const setTeacher = async (subjectId: string, teacherId: string) =>
    unwrap(
      teacherId
        ? await api.PUT('/v1/classes/{id}/assignments/{subjectId}', {
            params: { ...header, path: { id: classId, subjectId } },
            body: { teacherId },
          })
        : await api.DELETE('/v1/classes/{id}/assignments/{subjectId}', {
            params: { ...header, path: { id: classId, subjectId } },
          }),
    );
  async function run(tag: string, work: () => Promise<unknown>, done?: string) {
    setBusy(tag);
    try {
      await work();
      if (done) toast.success(done);
    } catch (e) {
      toast.error(te(errorKey(e)));
    } finally {
      setBusy(null);
      refresh();
    }
  }

  const byId = new Map((assignments.data ?? []).map((a) => [a.subjectId, a]));
  const planned = subjectsFor(mapping, { level, programId }) ?? new Set<string>();
  // Baris: mapel struktur tingkat/jurusan kelas ini, yang sudah diampu, dan yang ditambah manual; urut seperti rapor.
  const rows = (subjects.data ?? [])
    .filter((s) => planned.has(s.id) || byId.has(s.id) || extra.includes(s.id))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));
  const others = (subjects.data ?? []).filter((s) => s.active !== false && !rows.some((r) => r.id === s.id));
  const empty = rows.filter((s) => !byId.has(s.id));
  const active = (teachers.data ?? []).filter((x) => x.status === 'active');
  const teacherOptions = (blank: string) => [
    <option key="" value="">
      {blank}
    </option>,
    ...active.map((x) => (
      <option key={x.id} value={x.id}>
        {x.fullName}
      </option>
    )),
  ];

  if (assignments.isPending || subjects.isPending) return <ListSkeleton rows={4} />;
  return (
    <div className="grid gap-4">
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {t('assignSummary', { done: rows.length - empty.length, total: rows.length })}
      </p>
      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('noAssignments')}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((s) => {
            const a = byId.get(s.id);
            return (
              <li key={s.id} className="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-center">
                <div className="min-w-0">
                  <p className="font-medium">{s.name}</p>
                  {!a && <p className="text-amber-600 text-xs dark:text-amber-400">{t('assignMissing')}</p>}
                </div>
                {manage && teachers.data ? (
                  <SelectField
                    aria-label={t('assignTeacherFor', { name: s.name })}
                    value={a?.teacherId ?? ''}
                    disabled={busy !== null}
                    onChange={(e) => run(s.id, () => setTeacher(s.id, e.target.value))}
                  >
                    {teacherOptions(t('assignNone'))}
                  </SelectField>
                ) : (
                  <p className="text-sm">{a?.teacherName ?? '-'}</p>
                )}
                {a && (
                  <div className="sm:col-span-2">
                    <CoTeachers
                      classId={classId}
                      subjectId={s.id}
                      mainTeacherId={a.teacherId}
                      coTeachers={a.coTeachers}
                      teachers={teachers.data ?? []}
                      manage={manage}
                      onChanged={refresh}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {manage && teachers.data && (
        <div className="grid gap-3 sm:grid-cols-2">
          {empty.length > 0 && (
            <div className="grid content-start gap-1.5 rounded-xl border p-3">
              <Label htmlFor={`fill-${classId}`}>{t('assignFillLabel')}</Label>
              <div className="flex gap-2">
                <SelectField
                  id={`fill-${classId}`}
                  value={fillTeacher}
                  onChange={(e) => setFillTeacher(e.target.value)}
                >
                  {teacherOptions(t('choose'))}
                </SelectField>
                <Button
                  size="sm"
                  disabled={!fillTeacher || busy !== null}
                  onClick={() =>
                    run(
                      'fill',
                      () => Promise.all(empty.map((s) => setTeacher(s.id, fillTeacher))),
                      t('assignAllDone', { count: empty.length }),
                    )
                  }
                >
                  {t('assignAll', { count: empty.length })}
                </Button>
              </div>
            </div>
          )}
          {others.length > 0 && (
            <div className="grid content-start gap-1.5 rounded-xl border p-3">
              <Label htmlFor={`other-${classId}`}>{t('assignOther')}</Label>
              <SelectField
                id={`other-${classId}`}
                value=""
                onChange={(e) => e.target.value && setExtra((x) => [...x, e.target.value])}
              >
                {[
                  <option key="" value="">
                    {t('choose')}
                  </option>,
                  ...others.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  )),
                ]}
              </SelectField>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const emptyDraft = { name: '', level: '', programId: '', homeroomTeacherId: '' };

export function ClassesView() {
  const t = useTranslations('classes');
  const tm = useTranslations('masterData');
  const te = useTranslations();
  const { school, can, hasModule } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const manage = can('class:manage');
  // Struktur keahlian (5.1): hanya jenjang kejuruan dengan modul PKL aktif.
  const vocationalSchool = school.educationProfile?.vocational === true && hasModule('internship');

  const [yearChoice, setYearChoice] = useState('');
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState(emptyDraft);
  const [editError, setEditError] = useState<string | null>(null);
  const validation = useFormValidation<ClassField>({
    errors: validateClass(editing !== null ? editDraft : draft),
    order: CLASS_ORDER,
    idPrefix: editing !== null ? 'class-edit' : 'class',
  });
  const [error, setError] = useState<string | null>(null);
  const [assignFor, setAssignFor] = useState<{
    id: string;
    name: string;
    level: string;
    programId: string | null;
  } | null>(null);
  const emptyProgram = {
    code: '',
    name: '',
    durationYears: '' as ProgramConfigDraft['durationYears'],
    finalLevelCode: '',
  };
  const [programDraft, setProgramDraft] = useState(emptyProgram);
  const [programEditing, setProgramEditing] = useState<
    ({ id: string; code: string; name: string } & ProgramConfigDraft) | null
  >(null);
  const levelList = useSchoolLevels().data ?? [];
  const [programError, setProgramError] = useState<string | null>(null);
  // Kode dan nama jurusan memakai aturan yang sama dengan mata pelajaran (kode 20, nama 80; zod programBody).
  const programValidation = useFormValidation<SubjectField>({
    errors: validateSubject(programDraft),
    order: SUBJECT_ORDER,
    idPrefix: 'program',
  });
  const tv = useTranslations('formValidation');

  const years = useQuery({
    queryKey: ['academic-years', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/academic-years', { params: header })),
  });
  const yearId = yearChoice || years.data?.find((y) => y.isActive)?.id || years.data?.[0]?.id || '';

  const programs = useQuery({
    queryKey: ['programs', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/programs', { params: header })),
  });
  const concentrations = useQuery({
    queryKey: ['vocational', school.schoolId, 'concentrations'],
    enabled: vocationalSchool,
    queryFn: async () => unwrap(await api.GET('/v1/vocational/concentrations', { params: header })),
  });
  const linkConcentration = useMutation({
    mutationFn: async (v: { programId: string; concentrationId: string | null }) =>
      unwrap(
        await api.PUT('/v1/programs/{id}/concentration', {
          params: { ...header, path: { id: v.programId } },
          body: { concentrationId: v.concentrationId },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vocational', school.schoolId] }),
    onError: (e) => toast.error(te(errorKeyIn(e, 'program'))),
  });
  // Calon wali kelas: guru aktif. Bila pengguna tak boleh melihat guru, isian disembunyikan.
  const teachers = useQuery({
    queryKey: ['teachers', school.schoolId, ''],
    enabled: can('teacher:read'),
    queryFn: async () => unwrap(await api.GET('/v1/teachers', { params: { ...header, query: {} } })),
  });
  const classes = useQuery({
    queryKey: ['classes', school.schoolId, yearId],
    enabled: !!yearId,
    queryFn: async () =>
      unwrap(await api.GET('/v1/classes', { params: { ...header, query: { academicYearId: yearId } } })),
  });
  const refreshClasses = () => queryClient.invalidateQueries({ queryKey: ['classes', school.schoolId] });
  const refreshPrograms = () => queryClient.invalidateQueries({ queryKey: ['programs', school.schoolId] });

  const createClass = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/classes', {
          params: header,
          body: {
            academicYearId: yearId,
            programId: draft.programId || null,
            name: draft.name,
            level: draft.level,
            homeroomTeacherId: draft.homeroomTeacherId || null,
          },
        }),
      ),
    onSuccess: () => {
      setDraft({ ...emptyDraft, level: draft.level, programId: draft.programId });
      toast.success(tm('created'));
      refreshClasses();
    },
    onError: (e) => setError(te(errorKey(e))),
  });
  const updateClass = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.PUT('/v1/classes/{id}', {
          params: { ...header, path: { id: editing ?? '' } },
          body: {
            programId: editDraft.programId || null,
            name: editDraft.name,
            level: editDraft.level,
            homeroomTeacherId: editDraft.homeroomTeacherId || null,
          },
        }),
      ),
    onSuccess: () => {
      toast.success(tm('saved'));
      refreshClasses();
    },
    onError: (e) => setEditError(te(errorKey(e))),
  });
  const removeClass = useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.DELETE('/v1/classes/{id}', { params: { ...header, path: { id } } })),
    onSuccess: () => {
      toast.success(tm('deleted'));
      refreshClasses();
    },
    onError: (e) => toast.error(te(errorKeyIn(e, 'class'))),
  });
  const createProgram = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/programs', {
          params: header,
          body: {
            code: programDraft.code,
            name: programDraft.name,
            ...programConfigPatch({}, programDraft),
          },
        }),
      ),
    onSuccess: () => {
      setProgramError(null);
      setProgramDraft(emptyProgram);
      programValidation.reset();
      toast.success(tm('created'));
      refreshPrograms();
    },
    onError: (e) => setProgramError(te(errorKeyIn(e, 'program'))),
  });
  const updateProgram = useMutation({
    mutationFn: async (p: NonNullable<typeof programEditing>) => {
      const saved = programs.data?.find((x) => x.id === p.id) ?? {};
      return unwrap(
        await api.PUT('/v1/programs/{id}', {
          params: { ...header, path: { id: p.id } },
          // Hanya lama studi dan tingkat akhir yang berubah yang dikirim; kode dan nama tetap.
          body: { code: p.code, name: p.name, ...programConfigPatch(saved, p) },
        }),
      );
    },
    onSuccess: () => {
      setProgramError(null);
      setProgramEditing(null);
      toast.success(tm('saved'));
      refreshPrograms();
    },
    onError: (e) => setProgramError(te(errorKeyIn(e, 'program'))),
  });
  const removeProgram = useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.DELETE('/v1/programs/{id}', { params: { ...header, path: { id } } })),
    onSuccess: () => {
      toast.success(tm('deleted'));
      refreshPrograms();
    },
    onError: (e) => toast.error(te(errorKeyIn(e, 'program'))),
  });

  const hasYears = (years.data?.length ?? 0) > 0;

  /** Isian kelas yang sama untuk dialog tambah dan ubah. */
  const fields = (prefix: string, value: typeof emptyDraft, set: (next: typeof emptyDraft) => void) => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid content-start gap-2">
        <Label htmlFor={`${prefix}-name`}>{tm('name')}</Label>
        <Input
          {...validation.fieldProps('name')}
          className={TOUCH_INPUT}
          aria-required="true"
          autoComplete="off"
          maxLength={80}
          value={value.name}
          onChange={(e) => set({ ...value, name: e.target.value })}
        />
        <FieldError id={validation.idOf('name')} issue={validation.issue('name')} />
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor={`${prefix}-level`}>{t('level')}</Label>
        <LevelField
          {...validation.fieldProps('level')}
          required
          nativeRequired={false}
          touch
          placeholder={t('levelHint')}
          value={value.level}
          onChange={(level) => {
            set({ ...value, level });
            validation.touch('level');
          }}
        />
        <FieldError id={validation.idOf('level')} issue={validation.issue('level')} />
      </div>
      <div className="grid content-start gap-2 sm:col-span-2">
        <Label htmlFor={`${prefix}-program`}>{t('program')}</Label>
        <SelectField
          id={`${prefix}-program`}
          className={TOUCH_SELECT}
          value={value.programId}
          onChange={(e) => set({ ...value, programId: e.target.value })}
        >
          <option value="">{t('noProgram')}</option>
          {programs.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </SelectField>
      </div>
      {teachers.data && (
        <div className="grid content-start gap-2 sm:col-span-2">
          <Label htmlFor={`${prefix}-homeroom`}>{t('homeroomTeacher')}</Label>
          <SelectField
            id={`${prefix}-homeroom`}
            className={TOUCH_SELECT}
            value={value.homeroomTeacherId}
            onChange={(e) => set({ ...value, homeroomTeacherId: e.target.value })}
          >
            <option value="">{t('noHomeroom')}</option>
            {teachers.data
              .filter((x) => x.status === 'active' || x.id === value.homeroomTeacherId)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.fullName}
                </option>
              ))}
          </SelectField>
        </div>
      )}
    </div>
  );

  const [q, setQ] = useState('');
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);
  const classRows = classes.data ?? [];
  const needle = q.trim().toLowerCase();
  const shown = classRows.filter(
    (c) =>
      !needle ||
      c.name.toLowerCase().includes(needle) ||
      c.level.toLowerCase().includes(needle) ||
      (c.homeroomTeacherName ?? '').toLowerCase().includes(needle),
  );
  const { rows: shownPage, pager } = usePaged(shown);
  const totalStudents = classRows.reduce((n, c) => n + c.studentCount, 0);
  const biggest = Math.max(1, ...classRows.map((c) => c.studentCount));
  const noHomeroom = classRows.filter((c) => !c.homeroomTeacherId).length;
  const average = classRows.length ? Math.round(totalStudents / classRows.length) : 0;

  const openEdit = (c: (typeof classRows)[number]) => {
    setEditError(null);
    validation.reset();
    setEditDraft({
      name: c.name,
      level: c.level,
      programId: c.programId ?? '',
      homeroomTeacherId: c.homeroomTeacherId ?? '',
    });
    setEditing(c.id);
  };

  const addButton =
    manage && hasYears ? (
      <FormDialog
        trigger={
          <Button>
            <Plus className="size-4" /> {t('addTitle')}
          </Button>
        }
        title={t('addTitle')}
        submitLabel={tm('add')}
        error={error}
        validation={validation}
        onOpenChange={() => setError(null)}
        onSubmit={() => createClass.mutateAsync()}
      >
        {fields('class', draft, setDraft)}
      </FormDialog>
    ) : null;

  return (
    <PageBody>
      <PageHeader
        icon={School}
        tone={MODULE_TONE.master}
        title={t('title')}
        description={manage ? t('subtitle') : `${t('subtitle')} ${tm('readOnly')}`}
        actions={
          <>
            {vocationalSchool && (
              <Button variant="outline" nativeButton={false} render={<Link href="/classes/expertise" />}>
                <Briefcase className="size-4" /> {t('expertiseLink')}
              </Button>
            )}
            <Dialog>
              <DialogTrigger
                render={
                  <Button variant="outline">
                    <Layers className="size-4" /> {t('programsTitle')}
                  </Button>
                }
              />
              <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="font-heading text-lg">{t('programsTitle')}</DialogTitle>
                  <DialogDescription>{t('programsHint')}</DialogDescription>
                </DialogHeader>
                {programs.data?.length === 0 && (
                  <p className="text-muted-foreground text-sm">{t('noPrograms')}</p>
                )}
                <ul className="divide-y rounded-lg border">
                  {programs.data?.map((p) => (
                    <li key={p.id} className="grid gap-3 px-3 py-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0">
                          <span className="block">
                            {p.name} <span className="text-muted-foreground font-mono text-xs">{p.code}</span>
                          </span>
                          {(p.durationYears || p.finalLevelCode) && (
                            <span className="text-muted-foreground block text-xs">
                              {[
                                p.durationYears
                                  ? t('programDurationYears', { years: p.durationYears })
                                  : null,
                                p.finalLevelCode ? t('programFinalIs', { level: p.finalLevelCode }) : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                        </span>
                        {manage && (
                          <span className="flex shrink-0 items-center">
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={tm('edit')}
                              aria-expanded={programEditing?.id === p.id}
                              onClick={() => {
                                setProgramError(null);
                                setProgramEditing(
                                  programEditing?.id === p.id
                                    ? null
                                    : { id: p.id, code: p.code, name: p.name, ...programConfigToDraft(p) },
                                );
                              }}
                            >
                              {programEditing?.id === p.id ? (
                                <X className="size-4" />
                              ) : (
                                <Pencil className="size-4" />
                              )}
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={tm('delete')}
                              disabled={removeProgram.isPending}
                              onClick={() => removeProgram.mutate(p.id)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </span>
                        )}
                      </div>
                      {vocationalSchool && (
                        <div className="grid gap-1.5">
                          <Label htmlFor={`program-conc-${p.id}`} className="text-xs">
                            {t('programConcentration')}
                          </Label>
                          <SelectField
                            id={`program-conc-${p.id}`}
                            className={TOUCH_SELECT}
                            disabled={!manage || linkConcentration.isPending}
                            value={
                              concentrations.data?.find((c) => c.linkedPrograms.some((l) => l.id === p.id))
                                ?.id ?? ''
                            }
                            onChange={(e) =>
                              linkConcentration.mutate({
                                programId: p.id,
                                concentrationId: e.target.value || null,
                              })
                            }
                          >
                            <option value="">{t('programConcentrationNone')}</option>
                            {concentrations.data?.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </SelectField>
                        </div>
                      )}
                      {manage && programEditing?.id === p.id && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <ProgramConfigFields
                            idPrefix={`program-edit-${p.id}`}
                            value={programEditing}
                            onChange={(next) => setProgramEditing({ ...programEditing, ...next })}
                            levels={levelList}
                          />
                          <Button
                            className="sm:col-span-2 sm:w-fit"
                            disabled={updateProgram.isPending}
                            onClick={() => updateProgram.mutate(programEditing)}
                          >
                            {tm('save')}
                          </Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                {manage && (
                  <form
                    className="grid gap-3 sm:grid-cols-[7rem_1fr] sm:items-start"
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!programValidation.attempt()) return;
                      createProgram.mutate();
                    }}
                  >
                    <div className="grid content-start gap-2">
                      <Label htmlFor={programValidation.idOf('code')}>{tm('code')}</Label>
                      <Input
                        {...programValidation.fieldProps('code')}
                        className={TOUCH_INPUT}
                        aria-required="true"
                        autoComplete="off"
                        maxLength={20}
                        value={programDraft.code}
                        onChange={(e) => setProgramDraft({ ...programDraft, code: e.target.value })}
                      />
                      <FieldError
                        id={programValidation.idOf('code')}
                        issue={programValidation.issue('code')}
                      />
                    </div>
                    <div className="grid content-start gap-2">
                      <Label htmlFor={programValidation.idOf('name')}>{tm('name')}</Label>
                      <Input
                        {...programValidation.fieldProps('name')}
                        className={TOUCH_INPUT}
                        aria-required="true"
                        autoComplete="off"
                        maxLength={80}
                        value={programDraft.name}
                        onChange={(e) => setProgramDraft({ ...programDraft, name: e.target.value })}
                      />
                      <FieldError
                        id={programValidation.idOf('name')}
                        issue={programValidation.issue('name')}
                      />
                    </div>
                    <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
                      <ProgramConfigFields
                        idPrefix="program-new"
                        value={programDraft}
                        onChange={(next) => setProgramDraft({ ...programDraft, ...next })}
                        levels={levelList}
                      />
                    </div>
                    <Button
                      type="submit"
                      className="h-10 sm:col-span-2 sm:w-fit md:h-8"
                      disabled={createProgram.isPending}
                    >
                      <Plus className="size-4" /> {tm('add')}
                    </Button>
                    {programValidation.summary && (
                      <p aria-live="polite" className="text-destructive text-sm sm:col-span-2">
                        {tv('summary')}
                      </p>
                    )}
                    {programError && (
                      <Alert variant="destructive" className="sm:col-span-2">
                        <AlertDescription>{programError}</AlertDescription>
                      </Alert>
                    )}
                  </form>
                )}
                {programError && programEditing && (
                  <Alert variant="destructive">
                    <AlertDescription>{programError}</AlertDescription>
                  </Alert>
                )}
              </DialogContent>
            </Dialog>
            {addButton}
          </>
        }
      />

      {years.isPending && <ListSkeleton rows={3} stats={4} />}
      {years.data?.length === 0 && (
        <EmptyPanel
          icon={CalendarDays}
          tone={MODULE_TONE.master}
          title={t('noYearsTitle')}
          body={t('noYears')}
          action={
            <Button variant="outline" nativeButton={false} render={<Link href="/academic-years" />}>
              <CalendarDays className="size-4" /> {t('goYears')}
            </Button>
          }
        />
      )}

      {hasYears && (
        <>
          {classes.data && (
            <StatGrid className={REVEAL}>
              <StatCard
                icon={School}
                tone="teal"
                label={t('statClasses')}
                value={classRows.length}
                hint={t('statClassesHint')}
              />
              <StatCard
                icon={Users}
                tone="sky"
                label={t('statStudents')}
                value={totalStudents}
                hint={t('statStudentsHint')}
              />
              <StatCard
                icon={Users}
                tone="violet"
                label={t('statAverage')}
                value={average}
                progress={(average / biggest) * 100}
                hint={t('statAverageHint', { max: biggest })}
              />
              <StatCard
                icon={UserX}
                tone={noHomeroom > 0 ? 'amber' : 'emerald'}
                label={t('statNoHomeroom')}
                value={noHomeroom}
                hint={noHomeroom > 0 ? t('statNoHomeroomHint') : t('statAllHomeroom')}
              />
            </StatGrid>
          )}

          <Toolbar>
            <SelectField
              aria-label={t('year')}
              className="sm:w-52"
              value={yearId}
              onChange={(e) => setYearChoice(e.target.value)}
            >
              {years.data?.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </SelectField>
            <SearchBox value={q} placeholder={t('searchPlaceholder')} onChange={setQ} />
            {classes.data && (
              <span className="text-muted-foreground ml-auto px-1 text-sm tabular-nums">
                {t('shown', { count: shown.length })}
              </span>
            )}
          </Toolbar>

          {classes.isPending && <ListSkeleton rows={4} />}
          {classes.data && classRows.length === 0 && (
            <EmptyState
              icon={School}
              tone={MODULE_TONE.master}
              title={t('emptyTitle')}
              body={t('emptyBody')}
              first={te('emptyState.pages.classes')}
              canAct={manage}
              action={addButton}
            />
          )}
          {classRows.length > 0 && shown.length === 0 && (
            <EmptyPanel
              icon={School}
              tone={MODULE_TONE.master}
              title={t('emptyFilteredTitle')}
              body={t('emptyFilteredBody')}
              action={
                <Button variant="outline" onClick={() => setQ('')}>
                  {t('clearFilters')}
                </Button>
              }
            />
          )}

          {shown.length > 0 && (
            <ul className={cn('grid gap-3 sm:grid-cols-2 xl:grid-cols-3', REVEAL)}>
              {shownPage.map((c) => (
                <li
                  key={c.id}
                  className="bg-card flex flex-col gap-3 rounded-2xl border p-4 transition-shadow hover:shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        'font-heading grid size-11 shrink-0 place-items-center rounded-xl text-sm font-semibold',
                        TONES.teal.soft,
                      )}
                    >
                      {c.level.slice(0, 4)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-heading truncate text-base font-semibold">{c.name}</p>
                      <p className="text-muted-foreground truncate text-xs">
                        {c.programName ?? t('noProgram')}
                      </p>
                    </div>
                    <RowMenu
                      label={tm('actionsFor', { name: c.name })}
                      actions={[
                        {
                          label: t('assignments'),
                          icon: UserCheck,
                          onSelect: () =>
                            setAssignFor({
                              id: c.id,
                              name: c.name,
                              level: c.level,
                              programId: c.programId ?? null,
                            }),
                        },
                        ...(manage
                          ? [
                              { label: tm('edit'), icon: Pencil, onSelect: () => openEdit(c) },
                              {
                                label: tm('delete'),
                                icon: Trash2,
                                destructive: true,
                                separated: true,
                                onSelect: () => setDeleting({ id: c.id, name: c.name }),
                              },
                            ]
                          : []),
                      ]}
                    />
                  </div>

                  {c.homeroomTeacherName ? (
                    <div className="flex items-center gap-2 text-sm">
                      <UserAvatar name={c.homeroomTeacherName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-muted-foreground text-[11px] leading-none">
                          {t('homeroomTeacher')}
                        </p>
                        <p className="truncate font-medium">{c.homeroomTeacherName}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm">
                      <span
                        aria-hidden
                        className="bg-muted text-muted-foreground grid size-7 place-items-center rounded-full"
                      >
                        <UserX className="size-3.5" />
                      </span>
                      <span className="text-muted-foreground">{t('noHomeroom')}</span>
                    </div>
                  )}

                  <div>
                    <div className="mb-1 flex items-baseline justify-between text-xs">
                      <span className="text-muted-foreground">{t('studentsHeading')}</span>
                      <span className="font-medium tabular-nums">{c.studentCount}</span>
                    </div>
                    <div
                      className="bg-muted h-1.5 overflow-hidden rounded-full"
                      role="img"
                      aria-label={t('students', { count: c.studentCount })}
                    >
                      <div
                        className={cn('h-full rounded-full transition-[width] duration-500', TONES.sky.bar)}
                        style={{ width: `${(c.studentCount / biggest) * 100}%` }}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pager pager={pager} />
        </>
      )}

      <ConfirmDelete
        name={deleting?.name ?? null}
        onClose={() => setDeleting(null)}
        pending={removeClass.isPending}
        onConfirm={async () => {
          if (deleting) await removeClass.mutateAsync(deleting.id);
        }}
      />

      <FormDialog
        open={editing !== null}
        title={t('editTitle')}
        submitLabel={tm('save')}
        error={editError}
        validation={validation}
        onOpenChange={(o) => {
          if (!o) setEditing(null);
        }}
        onSubmit={() => updateClass.mutateAsync()}
      >
        {fields('class-edit', editDraft, setEditDraft)}
      </FormDialog>

      <Dialog open={!!assignFor} onOpenChange={(open) => !open && setAssignFor(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">
              {t('assignments')} · {assignFor?.name}
            </DialogTitle>
          </DialogHeader>
          {assignFor && (
            <Assignments
              classId={assignFor.id}
              level={assignFor.level}
              programId={assignFor.programId}
              yearId={yearId}
            />
          )}
        </DialogContent>
      </Dialog>
    </PageBody>
  );
}
