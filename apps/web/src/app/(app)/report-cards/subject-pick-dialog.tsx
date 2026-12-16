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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { useSubjectGroups } from '@/lib/use-subject-groups';
import { InterimMissingAlert, today, useInterimMissing } from './interim-download';

const NO_GROUP = '';

/** Kunci mapel rapor sekolah; layar pengaturan dan dialog unduh memakai kunci yang sama. */
export const schoolReportKey = (schoolId: string) => ['report-card-settings', schoolId, 'school-report'];

/** Mapel rapor sekolah yang diatur di Pengaturan rapor; null = belum diatur (semua mapel). */
export function useSchoolReportSubjects(enabled = true) {
  const { school } = useSchool();
  return useQuery({
    queryKey: schoolReportKey(school.schoolId),
    enabled,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/report-cards/settings/school-report', {
          params: { header: schoolHeader(school.schoolId) },
        }),
      ).subjectIds,
  });
}

/** Centang mapel per kelompok mapel (kotak kelompok memilih semua mapelnya). */
export function SubjectGroupPicker({
  subjects,
  picked,
  onChange,
  idPrefix,
}: {
  subjects: { subjectId: string; name: string }[];
  picked: Set<string>;
  onChange: (next: Set<string>) => void;
  idPrefix: string;
}) {
  const t = useTranslations('reportCards');
  const { school } = useSchool();
  const { labelOf } = useSubjectGroups();
  const all = useQuery({
    queryKey: ['subjects', school.schoolId],
    queryFn: async () =>
      unwrap(await api.GET('/v1/subjects', { params: { header: schoolHeader(school.schoolId) } })),
  });
  const groupOf = new Map((all.data ?? []).map((s) => [s.id, s.subjectGroup ?? NO_GROUP]));
  const groups = [...new Set(subjects.map((s) => groupOf.get(s.subjectId) ?? NO_GROUP))].map((key) => ({
    key,
    label: key ? labelOf(key) : t('pickNoGroup'),
    items: subjects.filter((s) => (groupOf.get(s.subjectId) ?? NO_GROUP) === key),
  }));
  const setMany = (ids: string[], on: boolean) => {
    const n = new Set(picked);
    for (const id of ids) on ? n.add(id) : n.delete(id);
    onChange(n);
  };

  return (
    <div className="grid gap-4">
      {groups.map((g) => {
        const ids = g.items.map((s) => s.subjectId);
        const on = ids.filter((id) => picked.has(id)).length;
        const gid = `${idPrefix}-group-${g.key || 'none'}`;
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
                    id={`${idPrefix}-${s.subjectId}`}
                    checked={picked.has(s.subjectId)}
                    onCheckedChange={(v) => setMany([s.subjectId], v === true)}
                  />
                  <Label htmlFor={`${idPrefix}-${s.subjectId}`} className="text-sm font-normal">
                    {s.name}
                  </Label>
                </li>
              ))}
            </ul>
          </fieldset>
        );
      })}
    </div>
  );
}

/** Pilihan unduhan: `school` = mapel rapor sekolah (null = tidak diunduh), `date` = tanggal cetak semua jenis rapor. */
export type DownloadChoice = {
  report: boolean;
  school: Set<string> | null;
  interim: boolean;
  supplement: boolean;
  ledger: boolean;
  date: string;
};

/**
 * Satu dialog untuk semua unduhan rapor: rapor, rapor sekolah (mapel terpilih, mis. yang tidak dicetak di
 * e-Rapor), rapor sementara, dan leger (hanya sekelas). Mapel rapor sekolah mulai dari Pengaturan rapor; perubahan di sini hanya
 * untuk unduhan ini.
 */
export function DownloadDialog({
  open,
  studentName,
  subjects,
  busyLabel,
  onClose,
  onDownload,
}: {
  open: boolean;
  /** Nama murid untuk unduhan per murid; null = sekelas (leger ikut ditawarkan). */
  studentName: string | null;
  /** Mapel rapor kelas, urut seperti di rapor. */
  subjects: { subjectId: string; name: string }[];
  /** Teks tombol saat unduhan berjalan; null = tidak sedang mengunduh. */
  busyLabel: string | null;
  onClose: () => void;
  onDownload: (choice: DownloadChoice) => void;
}) {
  const t = useTranslations('reportCards');
  const [report, setReport] = useState(true);
  const [school, setSchool] = useState(false);
  const [ledger, setLedger] = useState(false);
  const [interim, setInterim] = useState(false);
  const [supplement, setSupplement] = useState(false);
  const [date, setDate] = useState(today);
  const interimMissing = useInterimMissing(open && interim);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const saved = useSchoolReportSubjects(open);
  const classWide = studentName === null;

  // Saat dibuka: mapel pengaturan sekolah yang ada di kelas ini, selain itu semua mapel kelas.
  const subjectKey = subjects.map((s) => s.subjectId).join(',');
  const savedKey = saved.data?.join(',') ?? '';
  useEffect(() => {
    if (!open) return;
    const ids = new Set(subjectKey.split(',').filter(Boolean));
    const kept = savedKey.split(',').filter((id) => ids.has(id));
    setPicked(new Set(kept.length ? kept : ids));
  }, [open, subjectKey, savedKey]);

  const kinds = [
    { id: 'dl-report', label: t('kindReport'), checked: report, set: setReport, show: true },
    {
      id: 'dl-school',
      label: t('kindSchool'),
      hint: t('kindSchoolHint'),
      checked: school,
      set: setSchool,
      show: subjects.length > 0,
    },
    {
      id: 'dl-interim',
      label: t('kindInterim'),
      hint: t('kindInterimHint'),
      checked: interim,
      set: setInterim,
      show: true,
    },
    {
      id: 'dl-supplement',
      label: t('kindSupplement'),
      hint: t('kindSupplementHint'),
      checked: supplement,
      set: setSupplement,
      show: true,
    },
    { id: 'dl-ledger', label: t('ledger'), checked: ledger, set: setLedger, show: classWide },
  ].filter((k) => k.show);
  const wantSchool = school && subjects.length > 0;
  const wantLedger = ledger && classWide;
  const nothing = !report && !wantSchool && !interim && !supplement && !wantLedger;
  const interimBlocked = interim && interimMissing !== false;
  const wantDate = report || wantSchool || supplement || (interim && interimMissing === false);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">
            {classWide ? t('downloadTitle') : t('downloadStudentTitle', { name: studentName })}
          </DialogTitle>
          <DialogDescription>{t('downloadHint')}</DialogDescription>
        </DialogHeader>
        <ul className="grid gap-2">
          {kinds.map((k) => (
            <li key={k.id} className="flex items-start gap-2 rounded-xl border p-3">
              <Checkbox id={k.id} checked={k.checked} onCheckedChange={(v) => k.set(v === true)} />
              <div className="grid gap-0.5">
                <Label htmlFor={k.id}>{k.label}</Label>
                {k.hint && <p className="text-muted-foreground text-xs">{k.hint}</p>}
              </div>
            </li>
          ))}
        </ul>
        {wantSchool && (
          <div className="grid gap-2">
            <p className="text-muted-foreground text-sm">{t('pickHint')}</p>
            <SubjectGroupPicker subjects={subjects} picked={picked} onChange={setPicked} idPrefix="pick" />
            <p className="text-muted-foreground text-sm">
              {t('pickCount', { count: picked.size, total: subjects.length })}
            </p>
          </div>
        )}
        {interim && interimMissing && <InterimMissingAlert />}
        {wantDate && (
          <div className="grid gap-2">
            <Label htmlFor="dl-date">{t('interimDate')}</Label>
            <Input id="dl-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        )}
        <DialogFooter>
          <Button
            disabled={
              nothing ||
              interimBlocked ||
              (wantSchool && (picked.size === 0 || saved.isPending)) ||
              !!busyLabel
            }
            onClick={() =>
              onDownload({
                report,
                school: wantSchool ? picked : null,
                interim,
                supplement,
                ledger: wantLedger,
                date: date || today(),
              })
            }
          >
            <Download className="size-4" /> {busyLabel ?? t('download')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
