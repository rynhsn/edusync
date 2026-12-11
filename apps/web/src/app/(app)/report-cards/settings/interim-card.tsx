'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, FileText, Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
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

const MAX_COLUMNS = 6;
const DEFAULT_TITLES = ['RAPOR SEMENTARA', 'ASESMEN SUMATIF TENGAH SEMESTER', 'TAHUN AJARAN {tahun}'];

interface Column {
  componentId: string;
  heading: string;
}
export interface InterimTemplateForm {
  columns: Column[];
  titles: string[];
  showGroupHeadings: boolean;
  place: string;
}

type Stored = {
  columns: { componentId: string; heading: string | null }[];
  titles: string[];
  showGroupHeadings: boolean;
  place: string | null;
} | null;

/** Isian dari templat tersimpan (null = belum diatur). */
export function interimFormOf(d: Stored | undefined): InterimTemplateForm {
  return d
    ? {
        columns: d.columns.map((c) => ({ componentId: c.componentId, heading: c.heading ?? '' })),
        titles: [...d.titles],
        showGroupHeadings: d.showGroupHeadings,
        place: d.place ?? '',
      }
    : { columns: [], titles: DEFAULT_TITLES, showGroupHeadings: true, place: '' };
}

/** Bentuk simpan templat (tanpa tata letak). */
export function interimTemplateBody(form: InterimTemplateForm) {
  return {
    columns: form.columns.map((c) => ({ componentId: c.componentId, heading: c.heading.trim() || null })),
    titles: [form.titles[0] ?? '', form.titles[1] ?? '', form.titles[2] ?? ''] as [string, string, string],
    showGroupHeadings: form.showGroupHeadings,
    place: form.place.trim() || null,
  };
}

/**
 * Isi templat rapor sementara: kolom nilai (komponen + judul), tiga baris judul, judul kelompok, dan tempat. Dikendalikan
 * designer (disimpan bersama tata letaknya).
 */
export function InterimTemplateCard({
  form,
  onChange,
}: {
  form: InterimTemplateForm;
  onChange: (next: InterimTemplateForm) => void;
}) {
  const t = useTranslations('reportCards');
  const te = useTranslations();
  const { school } = useSchool();
  const header = { header: schoolHeader(school.schoolId) };
  const components = useQuery({
    queryKey: ['grading-components', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/grading/components', { params: header })),
  });
  const nameOf = (id: string) => components.data?.find((c) => c.id === id)?.name ?? '';
  const patch = (next: Partial<InterimTemplateForm>) => onChange({ ...form, ...next });
  function move(i: number, by: -1 | 1) {
    const cols = [...form.columns];
    const [col] = cols.splice(i, 1);
    if (!col) return;
    cols.splice(i + by, 0, col);
    patch({ columns: cols });
  }
  const unused = (components.data ?? []).filter((c) => !form.columns.some((x) => x.componentId === c.id));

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
    </Card>
  );
}
