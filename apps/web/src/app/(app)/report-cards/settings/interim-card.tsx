'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, FileText, Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { IconTile } from '@/components/ui-kit';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { reportSettingsKey } from '../report-data';

const MAX_COLUMNS = 6;
const DEFAULT_TITLES = ['RAPOR SEMENTARA', 'ASESMEN SUMATIF TENGAH SEMESTER', 'TAHUN AJARAN {tahun}'];

interface Column {
  componentId: string;
  heading: string;
}
interface TemplateForm {
  columns: Column[];
  titles: string[];
  showGroupHeadings: boolean;
  signatures: { homeroom: boolean; principal: boolean; parent: boolean };
  place: string;
}

const EMPTY: TemplateForm = {
  columns: [],
  titles: DEFAULT_TITLES,
  showGroupHeadings: true,
  signatures: { homeroom: true, principal: false, parent: false },
  place: '',
};

/**
 * Templat rapor sementara (ATS): kolom nilai (komponen + judul), tiga baris judul, judul kelompok, penanda tangan, dan tempat.
 * Disimpan lewat PUT pengaturan rapor (isi pengaturan lain dikirim ulang apa adanya; `interimTemplate` saja yang berubah).
 */
export function InterimTemplateCard() {
  const t = useTranslations('reportCards');
  const te = useTranslations();
  const { school, can } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const manage = can('report_card:manage');
  const [form, setForm] = useState<TemplateForm>(EMPTY);
  const [dirty, setDirty] = useState(false);

  const key = reportSettingsKey(school.schoolId);
  const settings = useQuery({
    queryKey: key,
    enabled: manage,
    queryFn: async () => unwrap(await api.GET('/v1/report-cards/settings', { params: header })),
  });
  const components = useQuery({
    queryKey: ['grading-components', school.schoolId],
    enabled: manage,
    queryFn: async () => unwrap(await api.GET('/v1/grading/components', { params: header })),
  });
  const nameOf = (id: string) => components.data?.find((c) => c.id === id)?.name ?? '';

  useEffect(() => {
    const d = settings.data?.interimTemplate;
    if (!settings.data) return;
    setForm(
      d
        ? {
            columns: d.columns.map((c) => ({ componentId: c.componentId, heading: c.heading ?? '' })),
            titles: [...d.titles],
            showGroupHeadings: d.showGroupHeadings,
            signatures: d.signatures,
            place: d.place ?? '',
          }
        : EMPTY,
    );
    setDirty(false);
  }, [settings.data]);

  function patch(next: Partial<TemplateForm>) {
    setForm((f) => ({ ...f, ...next }));
    setDirty(true);
  }
  function move(i: number, by: -1 | 1) {
    const cols = [...form.columns];
    const [col] = cols.splice(i, 1);
    if (!col) return;
    cols.splice(i + by, 0, col);
    patch({ columns: cols });
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!settings.data) throw new Error('settings');
      const { signerPrincipal: _signer, interimTemplate: _old, ...rest } = settings.data;
      return unwrap(
        await api.PUT('/v1/report-cards/settings', {
          params: header,
          body: {
            ...rest,
            interimTemplate: {
              columns: form.columns.map((c) => ({
                componentId: c.componentId,
                heading: c.heading.trim() || null,
              })),
              titles: [form.titles[0] ?? '', form.titles[1] ?? '', form.titles[2] ?? ''],
              showGroupHeadings: form.showGroupHeadings,
              signatures: form.signatures,
              place: form.place.trim() || null,
            },
          },
        }),
      );
    },
    onSuccess: () => {
      toast.success(t('interimSaved'));
      setDirty(false);
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  if (!manage || !settings.data) return null;
  const unused = (components.data ?? []).filter((c) => !form.columns.some((x) => x.componentId === c.id));
  const sign = (k: 'homeroom' | 'principal' | 'parent', label: string) => (
    <div className="flex items-center gap-2">
      <Checkbox
        id={`interim-sign-${k}`}
        checked={form.signatures[k]}
        onCheckedChange={(v) => patch({ signatures: { ...form.signatures, [k]: v === true } })}
      />
      <Label htmlFor={`interim-sign-${k}`}>{label}</Label>
    </div>
  );

  return (
    <Card className="gap-4 p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
      <div className="flex items-start gap-3">
        <IconTile icon={FileText} tone="sky" />
        <div>
          <h2 className="font-heading text-lg font-semibold">{t('interimCardTitle')}</h2>
          <p className="text-muted-foreground text-sm">{t('interimCardHint')}</p>
        </div>
      </div>

      <div className="grid gap-2">
        <Label>{t('interimColumns')}</Label>
        {components.isError && (
          <Alert variant="destructive">
            <AlertDescription>{te(errorKey(components.error))}</AlertDescription>
          </Alert>
        )}
        {form.columns.length === 0 && (
          <p className="text-muted-foreground text-sm">{t('interimNoColumns')}</p>
        )}
        <ul className="grid gap-2">
          {form.columns.map((c, i) => (
            <li key={c.componentId} className="flex flex-wrap items-center gap-2">
              <span className="min-w-40 text-sm font-medium">{nameOf(c.componentId)}</span>
              <Input
                className="h-9 w-56"
                aria-label={t('interimHeadingLabel', { name: nameOf(c.componentId) })}
                placeholder={nameOf(c.componentId)}
                maxLength={40}
                value={c.heading}
                onChange={(e) =>
                  patch({
                    columns: form.columns.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)),
                  })
                }
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={t('interimMoveUp')}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowUp className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={t('interimMoveDown')}
                disabled={i === form.columns.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={t('interimRemove')}
                onClick={() => patch({ columns: form.columns.filter((_, j) => j !== i) })}
              >
                <X className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
        {form.columns.length < MAX_COLUMNS && unused.length > 0 && (
          <div className="flex items-center gap-2">
            <SelectField
              aria-label={t('interimAddComponent')}
              className="w-64"
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  patch({ columns: [...form.columns, { componentId: e.target.value, heading: '' }] });
                }
              }}
            >
              <option value="">{t('interimAddComponent')}</option>
              {unused.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectField>
            <Plus aria-hidden className="text-muted-foreground size-4" />
          </div>
        )}
        {form.columns.length >= MAX_COLUMNS && (
          <p className="text-muted-foreground text-sm">{t('interimMaxColumns', { max: MAX_COLUMNS })}</p>
        )}
      </div>

      <div className="grid gap-2">
        <Label>{t('interimTitles')}</Label>
        {[0, 1, 2].map((i) => (
          <Input
            key={i}
            aria-label={t('interimTitleLine', { n: i + 1 })}
            maxLength={120}
            value={form.titles[i] ?? ''}
            onChange={(e) => patch({ titles: form.titles.map((x, j) => (j === i ? e.target.value : x)) })}
          />
        ))}
        <p className="text-muted-foreground text-sm">{t('interimTitlesHint')}</p>
      </div>

      <div className="flex items-start gap-3">
        <Checkbox
          id="interim-groups"
          checked={form.showGroupHeadings}
          onCheckedChange={(v) => patch({ showGroupHeadings: v === true })}
        />
        <Label htmlFor="interim-groups">{t('interimShowGroups')}</Label>
      </div>

      <div className="grid gap-2">
        <Label>{t('interimSignatures')}</Label>
        {sign('homeroom', t('signHomeroom'))}
        {sign('principal', t('signPrincipal'))}
        {sign('parent', t('signParent'))}
      </div>

      <div className="grid max-w-sm gap-2">
        <Label htmlFor="interim-place">{t('interimPlace')}</Label>
        <Input
          id="interim-place"
          maxLength={80}
          value={form.place}
          onChange={(e) => patch({ place: e.target.value })}
        />
        <p className="text-muted-foreground text-sm">{t('interimPlaceHint')}</p>
      </div>

      {form.columns.length > 0 && (
        <div className="grid gap-1">
          <span className="text-muted-foreground text-xs">{t('interimPreview')}</span>
          <div className="flex overflow-x-auto rounded-lg border bg-muted/50 text-xs font-semibold">
            <span className="w-10 border-r p-2 text-center">{t('interimPreviewNo')}</span>
            <span className="min-w-40 flex-1 border-r p-2">{t('interimPreviewSubject')}</span>
            {form.columns.map((c) => (
              <span key={c.componentId} className="min-w-24 border-r p-2 text-center last:border-r-0">
                {c.heading.trim() || nameOf(c.componentId)}
              </span>
            ))}
          </div>
        </div>
      )}

      <div>
        <Button
          type="button"
          className="h-10 md:h-8"
          disabled={!dirty || form.columns.length === 0 || save.isPending}
          onClick={() => save.mutate()}
        >
          {t('save')}
        </Button>
      </div>
    </Card>
  );
}
