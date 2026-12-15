'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { GitMerge } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { FormDialog } from '@/components/form-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';

interface SubjectLite {
  id: string;
  code: string;
  name: string;
}

function CheckList({
  idPrefix,
  items,
  picked,
  onChange,
}: {
  idPrefix: string;
  items: { id: string; label: string }[];
  picked: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="grid max-h-48 gap-1.5 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
      {items.map((i) => (
        <div key={i.id} className="flex items-center gap-2">
          <Checkbox
            id={`${idPrefix}-${i.id}`}
            checked={picked.includes(i.id)}
            onCheckedChange={(v) =>
              onChange(v === true ? [...picked, i.id] : picked.filter((x) => x !== i.id))
            }
          />
          <Label htmlFor={`${idPrefix}-${i.id}`} className="text-sm font-normal">
            {i.label}
          </Label>
        </div>
      ))}
    </div>
  );
}

/** Gabungkan mapel sebaran menjadi satu mapel kelompok (pengampu bersama) untuk kelas terpilih. */
export function MergeDialog({ subjects }: { subjects: SubjectLite[] }) {
  const t = useTranslations('subjects');
  const te = useTranslations();
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [sources, setSources] = useState<string[]>([]);
  const [classIds, setClassIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const years = useQuery({
    queryKey: ['academic-years', school.schoolId],
    enabled: open,
    queryFn: async () => unwrap(await api.GET('/v1/academic-years', { params: header })),
  });
  const activeYear = years.data?.find((y) => y.isActive);
  const classes = useQuery({
    queryKey: ['classes', school.schoolId, activeYear?.id],
    enabled: open && !!activeYear,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/classes', { params: { ...header, query: { academicYearId: activeYear?.id } } }),
      ),
  });

  const body = { targetSubjectId: target, sourceSubjectIds: sources.filter((s) => s !== target), classIds };
  const ready = !!target && body.sourceSubjectIds.length > 0 && classIds.length > 0;
  const preview = useQuery({
    queryKey: ['subject-merge-preview', school.schoolId, body],
    enabled: open && ready,
    queryFn: async () => unwrap(await api.POST('/v1/subjects/merge/preview', { params: header, body })),
  });
  const blockers = preview.data?.blockers ?? [];

  const reset = (next: boolean) => {
    setOpen(next);
    setTarget('');
    setSources([]);
    setClassIds([]);
    setError(null);
  };
  const submit = async () => {
    try {
      const res = unwrap(await api.POST('/v1/subjects/merge', { params: header, body }));
      toast.success(t('mergeDone', { classes: res.classes, assessments: res.assessments }));
      await queryClient.invalidateQueries();
    } catch (e) {
      setError(te(errorKey(e)));
      throw e;
    }
  };

  const label = (s: SubjectLite) => `${s.name} (${s.code})`;
  return (
    <FormDialog
      open={open}
      onOpenChange={reset}
      trigger={
        <Button variant="outline">
          <GitMerge className="size-4" /> {t('mergeButton')}
        </Button>
      }
      title={t('mergeTitle')}
      description={t('mergeDescription')}
      submitLabel={t('mergeSubmit')}
      size="wide"
      error={error}
      disabled={!ready || !preview.data || blockers.length > 0}
      onSubmit={submit}
    >
      <div className="grid gap-2">
        <Label htmlFor="merge-target">{t('mergeTarget')}</Label>
        <SelectField id="merge-target" value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="">—</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {label(s)}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="grid gap-2">
        <Label>{t('mergeSources')}</Label>
        <CheckList
          idPrefix="merge-src"
          items={subjects.filter((s) => s.id !== target).map((s) => ({ id: s.id, label: label(s) }))}
          picked={sources}
          onChange={setSources}
        />
      </div>
      <div className="grid gap-2">
        <Label>{t('mergeClasses')}</Label>
        {classes.data && classes.data.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t('mergeNoClasses')}</p>
        ) : (
          <CheckList
            idPrefix="merge-cls"
            items={(classes.data ?? []).map((c) => ({ id: c.id, label: c.name }))}
            picked={classIds}
            onChange={setClassIds}
          />
        )}
      </div>
      {ready && (
        <Alert variant={blockers.length > 0 ? 'destructive' : 'default'}>
          <AlertDescription className="grid gap-1">
            {!preview.data ? (
              t('mergeChecking')
            ) : (
              <>
                <span>
                  {t('mergePreview', {
                    assignments: preview.data.counts.assignments,
                    assessments: preview.data.counts.assessments,
                    schedule: preview.data.counts.scheduleEntries,
                    outcomes: preview.data.counts.outcomes,
                    flows: preview.data.counts.flows,
                  })}
                </span>
                {blockers.map((b) => (
                  <span key={b.code} className="font-medium">
                    {t(`mergeBlocker_${b.code}`, { detail: b.detail })}
                  </span>
                ))}
                {blockers.length === 0 && <span>{t('mergeIrreversible')}</span>}
              </>
            )}
          </AlertDescription>
        </Alert>
      )}
    </FormDialog>
  );
}
