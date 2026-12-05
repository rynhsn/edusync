'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Blocks } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { Checkbox } from '@/components/ui/checkbox';
import { IconTile } from '@/components/ui-kit';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';

/** Sakelar modul berbayar milik sekolah: modul yang dimatikan hilang dari menu, portal, dan API tanpa menghapus data. */
export function ModulesPanel() {
  const t = useTranslations('schoolSettings.modules');
  const te = useTranslations();
  const { school, can } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const key = ['school-modules', school.schoolId];
  const modules = useQuery({
    queryKey: key,
    queryFn: async () => unwrap(await api.GET('/v1/school/modules', { params: header })),
    enabled: can('school:manage'),
  });
  const toggle = useMutation({
    mutationFn: async (v: { key: string; enabled: boolean }) =>
      unwrap(
        await api.PUT('/v1/school/modules/{key}', {
          params: { ...header, path: { key: v.key } },
          body: { enabled: v.enabled },
        }),
      ),
    onSuccess: (data, v) => {
      queryClient.setQueryData(key, data);
      // Menu mengikuti daftar modul di /v1/me.
      queryClient.invalidateQueries({ queryKey: ['me'] });
      toast.success(v.enabled ? t('turnedOn') : t('turnedOff'));
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  const items = modules.data?.items ?? [];
  if (!can('school:manage') || items.length === 0) return null;

  return (
    <section className="bg-card grid content-start gap-4 rounded-2xl border p-5">
      <div className="flex items-start gap-3">
        <IconTile icon={Blocks} tone="violet" className="size-10" />
        <div>
          <h2 className="font-heading font-semibold">{t('title')}</h2>
          <p className="text-muted-foreground text-sm">{t('body')}</p>
        </div>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((m) => (
          <li key={m.key}>
            <label
              htmlFor={`mod-${m.key}`}
              className="hover:bg-muted/50 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2"
            >
              <Checkbox
                id={`mod-${m.key}`}
                checked={m.enabled}
                disabled={toggle.isPending}
                onCheckedChange={(enabled) => toggle.mutate({ key: m.key, enabled })}
              />
              <span className="flex-1 text-sm font-medium">{m.name}</span>
              <span className={m.enabled ? 'text-xs text-emerald-600' : 'text-muted-foreground text-xs'}>
                {m.enabled ? t('on') : t('off')}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
