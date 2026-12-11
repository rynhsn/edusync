'use client';

import {
  DEFAULT_INTERIM_LAYOUT,
  DEFAULT_REPORT_LAYOUT,
  type InterimLayout,
  type ReportLayout,
} from '@edusync/contracts';
import type { DocumentProps } from '@react-pdf/renderer';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createElement, type ReactElement, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { useUnsavedGuard } from '../../cards/editor/use-unsaved-guard';
import type { KopSource } from '../pdf/layout-pdf';
import { kopFromIdentity } from '../pdf/print';
import { useSignLabels } from '../pdf/use-sign-labels';
import { reportSettingsKey } from '../report-data';
import {
  InterimTemplateCard,
  type InterimTemplateForm,
  interimFormOf,
  interimTemplateBody,
} from '../settings/interim-card';
import { LayoutEditor, OrderList, Section } from './layout-editor';
import { sampleInterim, sampleReportDoc } from './sample';

const WEIGHTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** PDF contoh dirender ulang (ditunda sebentar) tiap tata letak berubah, lalu ditampilkan di iframe. */
function Preview({
  active,
  build,
  layout,
  kop,
  source,
}: {
  active: boolean;
  build: () => Promise<ReactElement<DocumentProps>> | null;
  /** Masukan yang memengaruhi PDF; pratinjau dirender ulang bila salah satunya berubah. */
  layout: unknown;
  kop: KopSource | null;
  source: unknown;
}) {
  const t = useTranslations('reportDesigner');
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `build` dibuat ulang tiap render; isinya ditentukan masukan di bawah.
  useEffect(() => {
    if (!active) return;
    let alive = true;
    const timer = setTimeout(async () => {
      const el = build();
      if (!el) return;
      try {
        const { pdf } = await import('@react-pdf/renderer');
        const blob = await pdf(await el).toBlob();
        if (!alive) return;
        const made = URL.createObjectURL(blob);
        // URL lama dilepas begitu yang baru siap, supaya iframe tidak sempat menunjuk blob yang sudah dibuang.
        setUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return made;
        });
        setFailed(false);
      } catch {
        if (alive) setFailed(true);
      }
    }, 500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [active, layout, kop, source]);

  return (
    <div className="bg-muted/40 sticky top-4 grid h-[calc(100vh-8rem)] min-h-[480px] place-items-stretch overflow-hidden rounded-2xl border">
      {failed ? (
        <p className="text-destructive p-4 text-sm">{t('previewError')}</p>
      ) : url ? (
        <iframe title={t('preview')} src={`${url}#toolbar=0&view=FitH`} className="size-full" />
      ) : (
        <Skeleton className="size-full" />
      )}
    </div>
  );
}

export type Doc = 'report' | 'interim';

/**
 * Isi dan desain satu dokumen rapor (tab di Pengaturan rapor): pengaturan isi, tata letak, dan pratinjau PDF, disimpan
 * sekali lewat PUT pengaturan rapor. Rapor sementara: templat kolom/judul ikut disimpan bersama tata letaknya.
 */
export function ReportDesignerView({ doc }: { doc: Doc }) {
  const t = useTranslations('reportDesigner');
  const tr = useTranslations('reportCards');
  const te = useTranslations();
  const { school, can } = useSchool();
  const manage = can('report_card:manage');
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const signLabels = useSignLabels();
  const [report, setReport] = useState<ReportLayout>(DEFAULT_REPORT_LAYOUT);
  const [interim, setInterim] = useState<InterimLayout>(DEFAULT_INTERIM_LAYOUT);
  const [tplForm, setTplForm] = useState<InterimTemplateForm>(interimFormOf(null));
  const [content, setContent] = useState({
    showCocurricular: false,
    showGuardianResponse: false,
    window: '',
  });
  const [dirty, setDirty] = useState(false);
  const [kop, setKop] = useState<KopSource | null>(null);
  const guard = useUnsavedGuard(dirty);

  const settings = useQuery({
    queryKey: reportSettingsKey(school.schoolId),
    enabled: manage,
    queryFn: async () => unwrap(await api.GET('/v1/report-cards/settings', { params: header })),
  });
  const identity = useQuery({
    queryKey: ['school-identity', school.schoolId],
    enabled: manage,
    queryFn: async () => unwrap(await api.GET('/v1/school/identity', { params: header })),
  });

  useEffect(() => {
    const d = settings.data;
    if (!d) return;
    setReport(d.reportLayout);
    setInterim(d.interimTemplate?.layout ?? DEFAULT_INTERIM_LAYOUT);
    setTplForm(interimFormOf(d.interimTemplate));
    setContent({
      showCocurricular: d.showCocurricular,
      showGuardianResponse: d.showGuardianResponse,
      window: d.responseWindowDays === null ? '' : String(d.responseWindowDays),
    });
    setDirty(false);
  }, [settings.data]);

  useEffect(() => {
    if (!identity.data) return;
    let alive = true;
    kopFromIdentity(identity.data, school.schoolId, settings.data?.address).then((k) => alive && setKop(k));
    return () => {
      alive = false;
    };
  }, [identity.data, settings.data?.address, school.schoolId]);

  const windowDays = content.window.trim() === '' ? null : Number(content.window);
  const windowValid =
    windowDays === null || (Number.isInteger(windowDays) && windowDays >= 1 && windowDays <= 365);

  const save = useMutation({
    mutationFn: async () => {
      if (!settings.data) throw new Error('settings');
      const { signerPrincipal: _s, interimTemplate: _t, reportLayout: _r, ...rest } = settings.data;
      return unwrap(
        await api.PUT('/v1/report-cards/settings', {
          params: header,
          body: {
            ...rest,
            showCocurricular: content.showCocurricular,
            showGuardianResponse: content.showGuardianResponse,
            responseWindowDays: windowDays,
            reportLayout: report,
            // Templat tanpa kolom belum bisa dipakai: yang tersimpan dibiarkan.
            ...(tplForm.columns.length
              ? { interimTemplate: { ...interimTemplateBody(tplForm), layout: interim } }
              : {}),
          },
        }),
      );
    },
    onSuccess: (data) => {
      queryClient.setQueryData(reportSettingsKey(school.schoolId), data);
      queryClient.invalidateQueries({ queryKey: ['report-card', school.schoolId] });
      setDirty(false);
      toast.success(t('saved'));
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  if (!manage) {
    return (
      <Alert>
        <AlertDescription>{t('noAccess')}</AlertDescription>
      </Alert>
    );
  }
  if (settings.isError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{te(errorKey(settings.error))}</AlertDescription>
      </Alert>
    );
  }
  if (!settings.data) return <Skeleton className="h-96 w-full rounded-2xl" />;

  const changeReport = (l: ReportLayout) => {
    setReport(l);
    setDirty(true);
  };
  const changeInterim = (l: InterimLayout) => {
    setInterim(l);
    setDirty(true);
  };
  const changeContent = (p: Partial<typeof content>) => {
    setContent((c) => ({ ...c, ...p }));
    setDirty(true);
  };
  const city = settings.data.city ?? null;
  const flagHint = (key: string) =>
    (key === 'cocurricular' && !content.showCocurricular) ||
    (key === 'guardianResponse' && !content.showGuardianResponse)
      ? t('blockFlagHint')
      : key === 'internship' || key === 'ukk'
        ? t('blockSmkHint')
        : undefined;

  const reportPreview = () =>
    kop
      ? import('../pdf/report-card-pdf').then(
          ({ ReportCardDocument }) =>
            createElement(ReportCardDocument, {
              docs: [sampleReportDoc({ name: kop.name, city })],
              labels: signLabels,
              display: {
                showCocurricular: content.showCocurricular,
                showGuardianResponse: content.showGuardianResponse,
              },
              layout: report,
              kop,
            }) as unknown as ReactElement<DocumentProps>,
        )
      : null;

  const interimPreview = () =>
    kop
      ? import('../pdf/interim-pdf').then(
          ({ InterimDocument }) =>
            createElement(InterimDocument, {
              data: sampleInterim(
                { name: kop.name, address: kop.address, city },
                {
                  layout: interim,
                  titles: tplForm.titles.map((x) =>
                    x.replaceAll('{tahun}', '2026/2027').replaceAll('{semester}', 'Ganjil'),
                  ),
                  showGroupHeadings: tplForm.showGroupHeadings,
                  place: tplForm.place.trim() || city,
                  columns: (tplForm.columns.length
                    ? tplForm.columns
                    : [{ componentId: 'contoh', heading: '' }]
                  ).map((c, i) => ({ componentId: c.componentId, heading: c.heading || `Nilai ${i + 1}` })),
                },
              ),
              date: new Date().toLocaleDateString('sv-SE'),
              kop,
            }) as unknown as ReactElement<DocumentProps>,
        )
      : null;

  const hasLogo = !!identity.data?.logoUrl;
  const colLabel = (k: string) => t(`col_${k}` as 'col_no');

  return (
    <div className="grid gap-4">
      <div className="bg-background/95 sticky top-0 z-10 flex flex-wrap items-center gap-2 py-2 backdrop-blur">
        <Button
          type="button"
          disabled={!dirty || save.isPending || !windowValid}
          onClick={() => save.mutate()}
        >
          {tr('save')}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            doc === 'report' ? changeReport(DEFAULT_REPORT_LAYOUT) : changeInterim(DEFAULT_INTERIM_LAYOUT)
          }
        >
          <RotateCcw className="size-4" /> {t('reset')}
        </Button>
        {doc === 'interim' && tplForm.columns.length === 0 && (
          <span className="text-muted-foreground text-sm">{t('interimNeedsColumns')}</span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {doc === 'report' ? (
          <LayoutEditor
            idPrefix="lhb"
            value={report}
            onChange={changeReport}
            hasLogo={hasLogo}
            blockHint={flagHint}
            before={
              <Section title={tr('extraTitle')} hint={tr('extraHint')}>
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="rc-showCocurricular"
                    checked={content.showCocurricular}
                    onCheckedChange={(v) => changeContent({ showCocurricular: v === true })}
                  />
                  <div className="grid gap-0.5">
                    <Label htmlFor="rc-showCocurricular">{tr('showCocurricular')}</Label>
                    <p className="text-muted-foreground text-sm">{tr('showCocurricularHint')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="rc-showGuardianResponse"
                    checked={content.showGuardianResponse}
                    onCheckedChange={(v) => changeContent({ showGuardianResponse: v === true })}
                  />
                  <div className="grid gap-0.5">
                    <Label htmlFor="rc-showGuardianResponse">{tr('showGuardianResponse')}</Label>
                    <p className="text-muted-foreground text-sm">{tr('showGuardianResponseHint')}</p>
                  </div>
                </div>
                <div className="grid max-w-xs content-start gap-2">
                  <Label htmlFor="rc-responseWindowDays">{tr('responseWindowDays')}</Label>
                  <Input
                    id="rc-responseWindowDays"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={3}
                    aria-invalid={!windowValid}
                    placeholder={tr('responseWindowPlaceholder')}
                    value={content.window}
                    onChange={(e) => changeContent({ window: e.target.value })}
                  />
                  <p className={windowValid ? 'text-muted-foreground text-sm' : 'text-destructive text-sm'}>
                    {tr('responseWindowHint')}
                  </p>
                </div>
              </Section>
            }
            extra={
              <Section title={t('table')} hint={t('tableHint')}>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="lhb-groups"
                    checked={report.grades.showGroupHeadings}
                    onCheckedChange={(v) =>
                      changeReport({
                        ...report,
                        grades: { ...report.grades, showGroupHeadings: v === true },
                      })
                    }
                  />
                  <Label htmlFor="lhb-groups">{t('groupHeadings')}</Label>
                </div>
                <OrderList
                  items={report.grades.columns}
                  label={(c) => colLabel(c.key)}
                  onChange={(columns) => changeReport({ ...report, grades: { ...report.grades, columns } })}
                  render={(c, i) => {
                    const patch = (p: Partial<typeof c>) =>
                      changeReport({
                        ...report,
                        grades: {
                          ...report.grades,
                          columns: report.grades.columns.map((x, j) => (j === i ? { ...x, ...p } : x)),
                        },
                      });
                    return (
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex min-w-40 flex-1 items-center gap-2">
                          <Checkbox
                            id={`lhb-col-${c.key}`}
                            checked={c.visible}
                            disabled={c.key === 'subject'}
                            onCheckedChange={(v) => patch({ visible: v === true })}
                          />
                          <Label htmlFor={`lhb-col-${c.key}`}>{colLabel(c.key)}</Label>
                        </div>
                        <SelectField
                          aria-label={t('colWidth', { name: colLabel(c.key) })}
                          className="w-28"
                          value={String(c.weight)}
                          onChange={(e) => patch({ weight: Number(e.target.value) })}
                        >
                          {WEIGHTS.map((w) => (
                            <option key={w} value={w}>
                              {t('widthOption', { n: w })}
                            </option>
                          ))}
                        </SelectField>
                      </div>
                    );
                  }}
                />
              </Section>
            }
          />
        ) : (
          <LayoutEditor
            idPrefix="interim"
            value={interim}
            onChange={changeInterim}
            hasLogo={hasLogo}
            before={
              <InterimTemplateCard
                form={tplForm}
                onChange={(f) => {
                  setTplForm(f);
                  setDirty(true);
                }}
              />
            }
            extra={
              <Section title={t('table')} hint={t('interimTableHint')}>
                <div className="grid max-w-xs gap-1.5">
                  <Label htmlFor="interim-subject-w">{t('subjectWidth')}</Label>
                  <SelectField
                    id="interim-subject-w"
                    value={String(interim.subjectWeight)}
                    onChange={(e) => changeInterim({ ...interim, subjectWeight: Number(e.target.value) })}
                  >
                    {WEIGHTS.map((w) => (
                      <option key={w} value={w}>
                        {t('widthOption', { n: w })}
                      </option>
                    ))}
                  </SelectField>
                  <p className="text-muted-foreground text-xs">{t('subjectWidthHint')}</p>
                </div>
              </Section>
            }
          />
        )}
        <Preview
          active
          build={doc === 'report' ? reportPreview : interimPreview}
          layout={doc === 'report' ? [report, content] : [interim, tplForm]}
          kop={kop}
          source={doc}
        />
      </div>

      <ConfirmDialog
        open={!!guard.pending}
        onOpenChange={(open) => !open && guard.stay()}
        title={t('leaveTitle')}
        description={t('leaveBody')}
        confirmLabel={t('leaveConfirm')}
        destructive
        onConfirm={async () => guard.leave()}
      />
    </div>
  );
}
