'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ListChecks } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { IconTile, MODULE_TONE } from '@/components/ui-kit';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { SubjectGroupPicker, schoolReportKey, useSchoolReportSubjects } from '../subject-pick-dialog';

/** Mapel rapor sekolah (unduhan "pilih mapel"), sama untuk semua guru; disimpan lewat endpoint sendiri. */
export function SchoolReportCard() {
  const t = useTranslations('reportCards');
  const te = useTranslations();
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const saved = useSchoolReportSubjects();
  const all = useQuery({
    queryKey: ['subjects', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/subjects', { params: header })),
  });
  const subjects = (all.data ?? []).map((s) => ({ subjectId: s.id, name: s.name }));
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);

  const savedKey = saved.data?.join(',') ?? '';
  useEffect(() => {
    setPicked(new Set(savedKey.split(',').filter(Boolean)));
    setDirty(false);
  }, [savedKey]);

  const save = useMutation({
    mutationFn: async (subjectIds: string[] | null) =>
      unwrap(
        await api.PUT('/v1/report-cards/settings/school-report', { params: header, body: { subjectIds } }),
      ),
    onSuccess: (d) => {
      toast.success(t('schoolReportSaved'));
      queryClient.setQueryData(schoolReportKey(school.schoolId), d.subjectIds);
      setDirty(false);
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  const error = saved.error ?? all.error;
  return (
    <Card className="gap-4 p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
      <div className="flex items-start gap-3">
        <IconTile icon={ListChecks} tone={MODULE_TONE.academic} />
        <div>
          <h2 className="font-heading text-lg font-semibold">{t('schoolReportTitle')}</h2>
          <p className="text-muted-foreground text-sm">{t('schoolReportHint')}</p>
        </div>
      </div>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{te(errorKey(error))}</AlertDescription>
        </Alert>
      ) : (
        <>
          {saved.data === null && <p className="text-muted-foreground text-sm">{t('schoolReportUnset')}</p>}
          <SubjectGroupPicker
            subjects={subjects}
            picked={picked}
            onChange={(n) => {
              setPicked(n);
              setDirty(true);
            }}
            idPrefix="school-report"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              className="h-10 md:h-8"
              disabled={!dirty || picked.size === 0 || save.isPending}
              onClick={() => save.mutate([...picked])}
            >
              {t('save')}
            </Button>
            {saved.data && (
              <Button
                variant="outline"
                className="h-10 md:h-8"
                disabled={save.isPending}
                onClick={() => save.mutate(null)}
              >
                {t('schoolReportReset')}
              </Button>
            )}
            <span className="text-muted-foreground text-sm">
              {t('pickCount', { count: picked.size, total: subjects.length })}
            </span>
          </div>
        </>
      )}
    </Card>
  );
}
