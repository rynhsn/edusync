'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Trash2, UserPlus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { FormDialog } from '@/components/form-dialog';
import { FieldError, TOUCH_INPUT, TOUCH_SELECT, useFormValidation } from '@/components/form-field-error';
import { DataRows } from '@/components/master-kit';
import { Pager, usePaged } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToneBadge } from '@/components/ui-kit';
import type { Locale } from '@/i18n/config';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { formatCalendarDate } from '@/lib/format-date';
import { isReadOnlyRow } from '@/lib/read-only-rows';
import { ADD_MEMBERS_ORDER, type AddMembersField, validateAddMembers } from '../extracurricular-validation';

/** Dialog pilih kelas lalu centang siswa yang akan ditambahkan sebagai anggota. */
function AddMembers({ id, memberIds }: { id: string; memberIds: Set<string> }) {
  const t = useTranslations('extracurricular');
  const te = useTranslations();
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const [classId, setClassId] = useState('');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const validation = useFormValidation<AddMembersField>({
    errors: validateAddMembers({ classId, picked: picked.length }),
    order: ADD_MEMBERS_ORDER,
    idPrefix: 'ek-add',
  });

  const years = useQuery({
    queryKey: ['academic-years', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/academic-years', { params: header })),
  });
  const activeYear = years.data?.find((y) => y.isActive);
  const classes = useQuery({
    queryKey: ['classes', school.schoolId, activeYear?.id],
    enabled: !!activeYear,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/classes', { params: { ...header, query: { academicYearId: activeYear?.id } } }),
      ),
  });
  const students = useQuery({
    queryKey: ['students', school.schoolId, 'extracurricular-add', classId],
    enabled: !!classId,
    queryFn: async () =>
      unwrap(await api.GET('/v1/students', { params: { ...header, query: { classId, limit: 100 } } })),
  });

  const needle = q.trim().toLowerCase();
  const list = (students.data?.items ?? []).filter(
    (s) => s.status === 'active' && (!needle || s.name.toLowerCase().includes(needle)),
  );

  const add = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/extracurriculars/{id}/members', {
          params: { ...header, path: { id } },
          body: { studentIds: picked },
        }),
      ),
    onSuccess: () => {
      toast.success(t('membersAdded', { count: picked.length }));
      queryClient.invalidateQueries({ queryKey: ['extracurricular-members', school.schoolId, id] });
      queryClient.invalidateQueries({ queryKey: ['extracurriculars', school.schoolId] });
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  const toggle = (sid: string, on: boolean) =>
    setPicked((p) => (on ? [...p.filter((x) => x !== sid), sid] : p.filter((x) => x !== sid)));
  const pickable = list.filter((s) => !memberIds.has(s.id)).map((s) => s.id);
  const allPicked = pickable.length > 0 && pickable.every((sid) => picked.includes(sid));
  const toggleAll = (on: boolean) =>
    setPicked((p) => [...p.filter((x) => !pickable.includes(x)), ...(on ? pickable : [])]);

  return (
    <FormDialog
      trigger={
        <Button>
          <Plus className="size-4" /> {t('addMembers')}
        </Button>
      }
      title={t('addMembers')}
      description={t('addMembersHint')}
      submitLabel={t('addSelected')}
      error={error}
      validation={validation}
      onOpenChange={() => {
        setClassId('');
        setQ('');
        setPicked([]);
        setError(null);
      }}
      onSubmit={() => add.mutateAsync()}
    >
      <div className="grid content-start gap-2">
        <Label htmlFor="ek-add-classId">{t('class')}</Label>
        <SelectField
          {...validation.fieldProps('classId')}
          className={TOUCH_SELECT}
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
        >
          <option value="">{t('chooseClass')}</option>
          {classes.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectField>
        <FieldError id={validation.idOf('classId')} issue={validation.issue('classId')} />
      </div>
      {classId && (
        <>
          <div className="relative">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              aria-label={t('searchStudent')}
              className={`${TOUCH_INPUT} pl-8`}
              placeholder={t('searchStudent')}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {students.isPending && <Skeleton className="h-32 w-full" />}
          {students.data && list.length === 0 && (
            <p className="text-muted-foreground text-sm">{t('noStudents')}</p>
          )}
          <div className="flex items-center gap-2 px-1">
            <Checkbox
              id="ek-add-all"
              checked={allPicked}
              disabled={pickable.length === 0}
              onCheckedChange={(v) => toggleAll(v === true)}
            />
            <Label htmlFor="ek-add-all" className="text-sm font-normal">
              {t('selectAllShown')}
            </Label>
          </div>
          <ul
            id={validation.idOf('picked')}
            tabIndex={-1}
            aria-describedby={validation.issue('picked') ? `${validation.idOf('picked')}-error` : undefined}
            className="grid max-h-72 gap-1 overflow-y-auto outline-none"
          >
            {list.map((s) => {
              const already = memberIds.has(s.id);
              return (
                <li key={s.id}>
                  <Label
                    htmlFor={`ek-add-${s.id}`}
                    className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm font-normal"
                  >
                    <Checkbox
                      id={`ek-add-${s.id}`}
                      disabled={already}
                      checked={already || picked.includes(s.id)}
                      onCheckedChange={(next) => toggle(s.id, next)}
                    />
                    <span className="min-w-0 flex-1 truncate">{s.name}</span>
                    {already && <span className="text-muted-foreground text-xs">{t('alreadyMember')}</span>}
                  </Label>
                </li>
              );
            })}
          </ul>
          <FieldError id={validation.idOf('picked')} issue={validation.issue('picked')} />
        </>
      )}
      {picked.length > 0 && (
        <p className="text-muted-foreground text-sm">{t('selectedCount', { count: picked.length })}</p>
      )}
    </FormDialog>
  );
}

export function MembersPanel({ id, canWrite }: { id: string; canWrite: boolean }) {
  const t = useTranslations('extracurricular');
  const te = useTranslations();
  const locale = useLocale() as Locale;
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const key = ['extracurricular-members', school.schoolId, id];

  const members = useQuery({
    queryKey: key,
    queryFn: async () =>
      unwrap(await api.GET('/v1/extracurriculars/{id}/members', { params: { ...header, path: { id } } })),
  });
  const remove = useMutation({
    mutationFn: async (studentId: string) =>
      unwrap(
        await api.DELETE('/v1/extracurriculars/{id}/members/{studentId}', {
          params: { ...header, path: { id, studentId } },
        }),
      ),
    onSuccess: () => {
      toast.success(t('removed'));
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: ['extracurriculars', school.schoolId] });
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  const memberIds = new Set((members.data ?? []).map((m) => m.studentId));
  const [classFilter, setClassFilter] = useState('');
  const classNames = [...new Set((members.data ?? []).map((m) => m.className ?? '-'))].sort((a, b) =>
    a.localeCompare(b, 'id', { numeric: true }),
  );
  const filtered = (members.data ?? []).filter((m) => !classFilter || (m.className ?? '-') === classFilter);
  const { rows: shown, pager } = usePaged(filtered);
  const hasReadOnly = (members.data ?? []).some(isReadOnlyRow);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {classNames.length > 1 ? (
          <SelectField
            aria-label={t('className')}
            className={`${TOUCH_SELECT} w-auto min-w-40`}
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option value="">{t('allClasses')}</option>
            {classNames.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </SelectField>
        ) : (
          <span />
        )}
        {canWrite && <AddMembers id={id} memberIds={memberIds} />}
      </div>
      {hasReadOnly && <p className="text-muted-foreground text-xs">{t('graduatedHint')}</p>}
      {members.isPending && <Skeleton className="h-40 w-full" />}
      {members.data?.length === 0 && (
        <Card className="text-muted-foreground p-10 text-center text-sm">
          <UserPlus className="mx-auto mb-2 size-5" />
          {t('noMembers')}
        </Card>
      )}
      {members.data && members.data.length > 0 && (
        <>
          <div className="hidden lg:block">
            <Card className="overflow-hidden p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('student')}</TableHead>
                    <TableHead>{t('nis')}</TableHead>
                    <TableHead>{t('className')}</TableHead>
                    <TableHead>{t('joinedOn')}</TableHead>
                    {canWrite && <TableHead className="w-16" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((m) => (
                    <TableRow key={m.studentId} className={isReadOnlyRow(m) ? 'bg-muted/40' : undefined}>
                      <TableCell className="font-medium">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{m.name}</span>
                          {isReadOnlyRow(m) && (
                            <ToneBadge tone="slate" dot={false}>
                              {t('graduatedBadge')}
                            </ToneBadge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono text-xs">
                        {m.nis ?? '-'}
                      </TableCell>
                      <TableCell>{m.className ?? '-'}</TableCell>
                      <TableCell className="tabular-nums">{formatCalendarDate(locale, m.joinedOn)}</TableCell>
                      {canWrite && (
                        <TableCell className="text-right">
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`${t('remove')} ${m.name}`}
                            title={t('remove')}
                            disabled={remove.isPending || isReadOnlyRow(m)}
                            onClick={() => remove.mutate(m.studentId)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
          <DataRows
            cardsOnly
            paginate={false}
            cardsBelow="lg"
            rows={shown}
            rowKey={(m) => m.studentId}
            actionsHeader=""
            columns={[
              {
                key: 'name',
                header: t('student'),
                cell: (m) => (
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    <span className="break-words">{m.name}</span>
                    {isReadOnlyRow(m) && (
                      <ToneBadge tone="slate" dot={false}>
                        {t('graduatedBadge')}
                      </ToneBadge>
                    )}
                  </div>
                ),
              },
              {
                key: 'nis',
                header: t('nis'),
                cell: (m) => <span className="font-mono text-xs">{m.nis ?? '-'}</span>,
              },
              { key: 'class', header: t('className'), cell: (m) => m.className ?? '-' },
              {
                key: 'joined',
                header: t('joinedOn'),
                cell: (m) => <span className="tabular-nums">{formatCalendarDate(locale, m.joinedOn)}</span>,
              },
            ]}
            actions={
              canWrite
                ? (m) => (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`${t('remove')} ${m.name}`}
                      title={t('remove')}
                      disabled={remove.isPending || isReadOnlyRow(m)}
                      onClick={() => remove.mutate(m.studentId)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )
                : undefined
            }
          />
          <Pager pager={pager} />
        </>
      )}
    </div>
  );
}
