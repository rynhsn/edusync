'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LayoutTemplate, RotateCcw } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { useStaff } from '../platform-shell';
import { QueryError } from './platform-kit';

const KEY = ['platform-school-template'];

/** Template bawaan sekolah baru: sekolah asal, waktu, dan tombol kembali ke bawaan Edusync. */
export function SchoolTemplateCard() {
  const t = useTranslations('platform');
  const te = useTranslations();
  const format = useFormatter();
  const { role } = useStaff();
  const queryClient = useQueryClient();
  const current = useQuery({
    queryKey: KEY,
    queryFn: async () => unwrap(await api.GET('/v1/platform/school-template')),
  });
  const reset = useMutation({
    mutationFn: async () => unwrap(await api.DELETE('/v1/platform/school-template')),
    onSuccess: () => {
      toast.success(t('tplResetDone'));
      queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });
  if (current.isError) return <QueryError error={current.error} onRetry={() => current.refetch()} />;
  const tpl = current.data?.template;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading flex items-center gap-2 text-base">
          <LayoutTemplate className="size-4" /> {t('tplTitle')}
        </CardTitle>
        <CardDescription>{t('tplSubtitle')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          {tpl
            ? t('tplCurrent', {
                school: tpl.sourceSchoolName,
                date: format.dateTime(new Date(tpl.updatedAt), { dateStyle: 'medium' }),
              })
            : t('tplDefault')}
        </p>
        {tpl && role === 'admin' && (
          <ConfirmDialog
            trigger={
              <Button size="sm" variant="outline">
                <RotateCcw /> {t('tplReset')}
              </Button>
            }
            title={t('tplReset')}
            description={t('tplResetConfirm')}
            onConfirm={() => reset.mutateAsync()}
            pending={reset.isPending}
          />
        )}
      </CardContent>
    </Card>
  );
}

/** Tombol di baris unit: jadikan format sekolah ini template bawaan. */
export function MakeTemplateButton({ schoolId, schoolName }: { schoolId: string; schoolName: string }) {
  const t = useTranslations('platform');
  const te = useTranslations();
  const queryClient = useQueryClient();
  const set = useMutation({
    mutationFn: async () => unwrap(await api.POST('/v1/platform/school-template', { body: { schoolId } })),
    onSuccess: () => {
      toast.success(t('tplSetDone', { school: schoolName }));
      queryClient.invalidateQueries({ queryKey: KEY });
      queryClient.invalidateQueries({ queryKey: ['platform-audit'] });
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="outline">
          <LayoutTemplate /> {t('tplMake')}
        </Button>
      }
      title={t('tplMake')}
      description={t('tplMakeConfirm', { school: schoolName })}
      onConfirm={() => set.mutateAsync()}
      pending={set.isPending}
    />
  );
}
