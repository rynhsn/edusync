'use client';

import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';

/**
 * Guru pengampu satu mapel untuk semua kelas di tingkat (dan jurusan) yang dipilih di struktur mapel. Memakai endpoint
 * dan kunci cache yang sama dengan pengampu di halaman Kelas; guru pendamping tetap diatur di halaman Kelas.
 */
export function AssignDialog({
  subject,
  classes,
  yearId,
  onClose,
}: {
  subject: { id: string; name: string } | null;
  classes: { id: string; name: string }[];
  yearId: string;
  onClose: () => void;
}) {
  const t = useTranslations('curriculum');
  const te = useTranslations();
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const [all, setAll] = useState('');
  const [busy, setBusy] = useState(false);
  const keyOf = (classId: string) => ['assignments', school.schoolId, classId];

  const teachers = useQuery({
    queryKey: ['teachers', school.schoolId, ''],
    enabled: !!subject,
    queryFn: async () => unwrap(await api.GET('/v1/teachers', { params: { ...header, query: {} } })),
  });
  const perClass = useQueries({
    queries: classes.map((c) => ({
      queryKey: keyOf(c.id),
      enabled: !!subject,
      queryFn: async () =>
        unwrap(await api.GET('/v1/classes/{id}/assignments', { params: { ...header, path: { id: c.id } } })),
    })),
  });
  const teacherOf = (i: number) =>
    perClass[i]?.data?.find((a) => a.subjectId === subject?.id)?.teacherId ?? '';
  const active = (teachers.data ?? []).filter((x) => x.status === 'active');

  async function save(targets: { classId: string; teacherId: string }[]) {
    if (!subject) return;
    setBusy(true);
    try {
      await Promise.all(
        targets.map(async ({ classId, teacherId }) =>
          unwrap(
            teacherId
              ? await api.PUT('/v1/classes/{id}/assignments/{subjectId}', {
                  params: { ...header, path: { id: classId, subjectId: subject.id } },
                  body: { teacherId },
                })
              : await api.DELETE('/v1/classes/{id}/assignments/{subjectId}', {
                  params: { ...header, path: { id: classId, subjectId: subject.id } },
                }),
          ),
        ),
      );
    } catch (e) {
      toast.error(te(errorKey(e)));
    } finally {
      for (const { classId } of targets) queryClient.invalidateQueries({ queryKey: keyOf(classId) });
      // Pemetaan dipakai penyaring di banyak halaman dan hitungan pengampu di struktur mapel.
      queryClient.invalidateQueries({ queryKey: ['academic-mapping', school.schoolId, yearId] });
      setBusy(false);
    }
  }

  // Opsi harus anak langsung SelectField (bukan fragmen) supaya terbaca sebagai pilihan.
  const options = [
    <option key="" value="">
      {t('assignNone')}
    </option>,
    ...active.map((x) => (
      <option key={x.id} value={x.id}>
        {x.fullName}
      </option>
    )),
  ];

  return (
    <Dialog open={!!subject} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">
            {t('assignTitle', { name: subject?.name ?? '' })}
          </DialogTitle>
          <DialogDescription>{t('assignHint')}</DialogDescription>
        </DialogHeader>
        {classes.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t('assignNoClasses')}</p>
        ) : (
          <div className="grid gap-3">
            {classes.length > 1 && (
              <div className="flex flex-wrap items-end gap-2 rounded-xl border p-3">
                <div className="grid flex-1 gap-1">
                  <Label htmlFor="assign-all">{t('assignAll')}</Label>
                  <SelectField id="assign-all" value={all} onChange={(e) => setAll(e.target.value)}>
                    {options}
                  </SelectField>
                </div>
                <Button
                  variant="outline"
                  disabled={busy || !all}
                  onClick={() => save(classes.map((c) => ({ classId: c.id, teacherId: all })))}
                >
                  {t('assignApply')}
                </Button>
              </div>
            )}
            <ul className="grid gap-2">
              {classes.map((c, i) => (
                <li key={c.id} className="grid grid-cols-[6rem_1fr] items-center gap-2">
                  <Label htmlFor={`assign-${c.id}`}>{c.name}</Label>
                  <SelectField
                    id={`assign-${c.id}`}
                    value={teacherOf(i)}
                    disabled={busy || !perClass[i]?.data || !teachers.data}
                    onChange={(e) => save([{ classId: c.id, teacherId: e.target.value }])}
                  >
                    {options}
                  </SelectField>
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
