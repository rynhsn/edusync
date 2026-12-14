'use client';

import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useSchool } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { useSubjectGroups } from '@/lib/use-subject-groups';

const NO_GROUP = '';

/**
 * Pilih kelompok dan mapel untuk rapor sekolah, mis. hanya mapel yang tidak dicetak di e-Rapor. Pilihan terakhir
 * disimpan di peramban per sekolah supaya unduhan berikutnya tinggal klik.
 */
export function SubjectPickDialog({
  open,
  subjects,
  busyLabel,
  onClose,
  onDownload,
}: {
  open: boolean;
  /** Mapel rapor kelas, urut seperti di rapor. */
  subjects: { subjectId: string; name: string }[];
  /** Teks tombol saat unduhan berjalan; null = tidak sedang mengunduh. */
  busyLabel: string | null;
  onClose: () => void;
  onDownload: (subjectIds: Set<string>) => void;
}) {
  const t = useTranslations('reportCards');
  const { school } = useSchool();
  const { labelOf } = useSubjectGroups();
  const storageKey = `edusync:report-subjects:${school.schoolId}`;
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const all = useQuery({
    queryKey: ['subjects', school.schoolId],
    queryFn: async () =>
      unwrap(await api.GET('/v1/subjects', { params: { header: schoolHeader(school.schoolId) } })),
    enabled: open,
  });
  const groupOf = new Map((all.data ?? []).map((s) => [s.id, s.subjectGroup ?? NO_GROUP]));
  const groups = [...new Set(subjects.map((s) => groupOf.get(s.subjectId) ?? NO_GROUP))].map((key) => ({
    key,
    label: key ? labelOf(key) : t('pickNoGroup'),
    items: subjects.filter((s) => (groupOf.get(s.subjectId) ?? NO_GROUP) === key),
  }));

  // Saat dibuka: pakai pilihan tersimpan yang masih ada di kelas ini, selain itu semua mapel.
  const subjectKey = subjects.map((s) => s.subjectId).join(',');
  useEffect(() => {
    if (!open) return;
    const ids = new Set(subjectKey.split(',').filter(Boolean));
    let saved: string[] = [];
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    } catch {}
    const kept = saved.filter((id) => ids.has(id));
    setPicked(new Set(kept.length ? kept : ids));
  }, [open, subjectKey, storageKey]);

  const setMany = (ids: string[], on: boolean) =>
    setPicked((p) => {
      const n = new Set(p);
      for (const id of ids) on ? n.add(id) : n.delete(id);
      return n;
    });

  const submit = () => {
    localStorage.setItem(storageKey, JSON.stringify([...picked]));
    onDownload(picked);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">{t('pickTitle')}</DialogTitle>
          <DialogDescription>{t('pickHint')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {groups.map((g) => {
            const ids = g.items.map((s) => s.subjectId);
            const on = ids.filter((id) => picked.has(id)).length;
            const gid = `pick-group-${g.key || 'none'}`;
            return (
              <fieldset key={g.key || 'none'} className="grid gap-1.5 rounded-xl border p-3">
                <legend className="sr-only">{g.label}</legend>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={gid}
                    checked={on === ids.length}
                    indeterminate={on > 0 && on < ids.length}
                    onCheckedChange={(v) => setMany(ids, v === true)}
                  />
                  <Label htmlFor={gid} className="font-semibold">
                    {g.label}
                  </Label>
                  <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                    {on}/{ids.length}
                  </span>
                </div>
                <ul className="grid gap-1 pl-6 sm:grid-cols-2">
                  {g.items.map((s) => (
                    <li key={s.subjectId} className="flex items-center gap-2">
                      <Checkbox
                        id={`pick-${s.subjectId}`}
                        checked={picked.has(s.subjectId)}
                        onCheckedChange={(v) => setMany([s.subjectId], v === true)}
                      />
                      <Label htmlFor={`pick-${s.subjectId}`} className="text-sm font-normal">
                        {s.name}
                      </Label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            );
          })}
        </div>
        <DialogFooter>
          <span className="text-muted-foreground mr-auto self-center text-sm">
            {t('pickCount', { count: picked.size, total: subjects.length })}
          </span>
          <Button disabled={picked.size === 0 || !!busyLabel} onClick={submit}>
            <Download className="size-4" /> {busyLabel ?? t('pickDownload')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
