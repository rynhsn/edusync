'use client';

import type { SchoolKop } from '@edusync/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { KopEditor } from '@/components/kop-editor';
import { HtmlKop } from '@/components/kop-html';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { kopSourceOf } from '@/lib/kop';

/** Kop sekolah bersama: dipakai rapor, lembar ujian, surat, kwitansi, dan SKL yang memilih kop sekolah. */
export function KopPanel() {
  const t = useTranslations('schoolSettings.kop');
  const te = useTranslations();
  const { school, can } = useSchool();
  const header = { header: schoolHeader(school.schoolId) };
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<SchoolKop | null>(null);
  const identity = useQuery({
    queryKey: ['school-identity', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/school/identity', { params: header })),
  });
  const save = useMutation({
    mutationFn: async (kop: SchoolKop) =>
      unwrap(await api.PUT('/v1/school/kop', { params: header, body: kop })),
    onSuccess: (data) => {
      queryClient.setQueryData(['school-identity', school.schoolId], data);
      setDraft(null);
      toast.success(t('saved'));
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });
  if (!identity.data) return <Skeleton className="h-64 w-full rounded-2xl" />;
  const kop = draft ?? identity.data.kop;
  const src = kopSourceOf({ ...identity.data, kop });
  const canManage = can('school:manage');

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="gap-3 p-4">
        <div>
          <h2 className="font-heading font-semibold">{t('title')}</h2>
          <p className="text-muted-foreground text-sm">{t('subtitle')}</p>
        </div>
        <fieldset disabled={!canManage} className="grid gap-3">
          <KopEditor value={kop} onChange={setDraft} idPrefix="school" hasLogo={!!identity.data.logoUrl} />
        </fieldset>
        {canManage && (
          <Button
            type="button"
            className="w-fit"
            disabled={!draft || save.isPending}
            onClick={() => draft && save.mutate(draft)}
          >
            {t('save')}
          </Button>
        )}
      </Card>
      <Card className="gap-3 p-4">
        <h2 className="font-heading font-semibold">{t('preview')}</h2>
        <div className="rounded-md border bg-white p-6 text-[13px]">
          {kop.enabled ? (
            <HtmlKop kop={kop} src={src} />
          ) : (
            <p className="text-muted-foreground">{t('off')}</p>
          )}
        </div>
        <p className="text-muted-foreground text-xs">{t('usedBy')}</p>
      </Card>
    </div>
  );
}
