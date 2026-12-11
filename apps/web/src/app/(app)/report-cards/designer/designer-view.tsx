'use client';

import {
  DEFAULT_INTERIM_LAYOUT,
  DEFAULT_REPORT_LAYOUT,
  type InterimLayout,
  type ReportLayout,
} from '@edusync/contracts';
import type { DocumentProps } from '@react-pdf/renderer';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LayoutTemplate, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createElement, type ReactElement, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { BackLink } from '@/components/back-link';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PageBody, PageHeader } from '@/components/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { TabPanel, Tabs } from '@/components/ui/tabs';
import { MODULE_TONE } from '@/components/ui-kit';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { useUnsavedGuard } from '../../cards/editor/use-unsaved-guard';
import type { KopSource } from '../pdf/layout-pdf';
import { kopFromIdentity } from '../pdf/print';
import { useSignLabels } from '../pdf/use-sign-labels';
import { reportSettingsKey } from '../report-data';
import { LayoutEditor, OrderList, Section } from './layout-editor';
import { sampleInterim, sampleReportDoc } from './sample';

type Doc = 'report' | 'interim';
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

export function ReportDesignerView() {
  const t = useTranslations('reportDesigner');
  const tr = useTranslations('reportCards');
  const te = useTranslations();
  const { school, can } = useSchool();
  const manage = can('report_card:manage');
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const header = { header: schoolHeader(school.schoolId) };
  const signLabels = useSignLabels();
  const [doc, setDoc] = useState<Doc>(params.get('doc') === 'interim' ? 'interim' : 'report');
  const [report, setReport] = useState<ReportLayout>(DEFAULT_REPORT_LAYOUT);
  const [interim, setInterim] = useState<InterimLayout>(DEFAULT_INTERIM_LAYOUT);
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
    if (!settings.data) return;
    setReport(settings.data.reportLayout);
    if (settings.data.interimTemplate?.layout) setInterim(settings.data.interimTemplate.layout);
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

  const save = useMutation({
    mutationFn: async () => {
      if (!settings.data) throw new Error('settings');
      const { signerPrincipal: _s, interimTemplate: tpl, reportLayout: _r, ...rest } = settings.data;
      return unwrap(
        await api.PUT('/v1/report-cards/settings', {
          params: header,
          body: {
            ...rest,
            reportLayout: report,
            ...(tpl ? { interimTemplate: { ...tpl, layout: interim } } : {}),
          },
        }),
      );
    },
    onSuccess: (data) => {
      queryClient.setQueryData(reportSettingsKey(school.schoolId), data);
      setDirty(false);
      toast.success(t('saved'));
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  if (!manage) {
    return (
      <PageBody>
        <Alert>
          <AlertDescription>{t('noAccess')}</AlertDescription>
        </Alert>
      </PageBody>
    );
  }

  const changeReport = (l: ReportLayout) => {
    setReport(l);
    setDirty(true);
  };
  const changeInterim = (l: InterimLayout) => {
    setInterim(l);
    setDirty(true);
  };
  const tpl = settings.data?.interimTemplate ?? null;
  const city = settings.data?.city ?? null;
  const flagHint = (key: string) =>
    (key === 'cocurricular' && !settings.data?.showCocurricular) ||
    (key === 'guardianResponse' && !settings.data?.showGuardianResponse)
      ? t('blockFlagHint')
      : key === 'internship' || key === 'ukk'
        ? t('blockSmkHint')
        : undefined;

  const reportPreview = () =>
    kop && settings.data
      ? import('../pdf/report-card-pdf').then(
          ({ ReportCardDocument }) =>
            createElement(ReportCardDocument, {
              docs: [sampleReportDoc({ name: kop.name, city })],
              labels: signLabels,
              display: { showCocurricular: true, showGuardianResponse: true },
              layout: report,
              kop,
            }) as unknown as ReactElement<DocumentProps>,
        )
      : null;

  const interimPreview = () =>
    kop && tpl
      ? import('../pdf/interim-pdf').then(
          ({ InterimDocument }) =>
            createElement(InterimDocument, {
              data: sampleInterim(
                { name: kop.name, address: kop.address, city },
                {
                  layout: interim,
                  titles: tpl.titles.map((x) =>
                    x.replaceAll('{tahun}', '2026/2027').replaceAll('{semester}', 'Ganjil'),
                  ),
                  showGroupHeadings: tpl.showGroupHeadings,
                  place: tpl.place || city,
                  columns: tpl.columns.map((c, i) => ({
                    componentId: c.componentId,
                    heading: c.heading || `Nilai ${i + 1}`,
                  })),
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
    <PageBody>
      <PageHeader
        icon={LayoutTemplate}
        tone={MODULE_TONE.academic}
        title={t('title')}
        description={t('subtitle')}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (doc === 'report') changeReport(DEFAULT_REPORT_LAYOUT);
                else changeInterim(DEFAULT_INTERIM_LAYOUT);
              }}
            >
              <RotateCcw className="size-4" /> {t('reset')}
            </Button>
            <Button
              type="button"
              disabled={!dirty || save.isPending || !settings.data}
              onClick={() => save.mutate()}
            >
              {t('save')}
            </Button>
            <BackLink href="/report-cards/settings" />
          </>
        }
      />

      {settings.isError && (
        <Alert variant="destructive">
          <AlertDescription>{te(errorKey(settings.error))}</AlertDescription>
        </Alert>
      )}

      <Tabs
        idPrefix="designer"
        label={t('title')}
        value={doc}
        onValueChange={(v) => setDoc(v as Doc)}
        tabs={[
          { id: 'report', label: t('docReport') },
          { id: 'interim', label: t('docInterim') },
        ]}
      />

      {!settings.data ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : (
        <>
          <TabPanel
            idPrefix="designer"
            id="report"
            value={doc}
            className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
          >
            <LayoutEditor
              idPrefix="lhb"
              value={report}
              onChange={changeReport}
              hasLogo={hasLogo}
              blockHint={flagHint}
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
            <Preview
              active={doc === 'report'}
              build={reportPreview}
              layout={report}
              kop={kop}
              source={settings.data}
            />
          </TabPanel>

          <TabPanel
            idPrefix="designer"
            id="interim"
            value={doc}
            className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
          >
            {tpl ? (
              <>
                <LayoutEditor
                  idPrefix="interim"
                  value={interim}
                  onChange={changeInterim}
                  hasLogo={hasLogo}
                  extra={
                    <Section title={t('table')} hint={t('interimTableHint')}>
                      <div className="grid max-w-xs gap-1.5">
                        <Label htmlFor="interim-subject-w">{t('subjectWidth')}</Label>
                        <SelectField
                          id="interim-subject-w"
                          value={String(interim.subjectWeight)}
                          onChange={(e) =>
                            changeInterim({ ...interim, subjectWeight: Number(e.target.value) })
                          }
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
                <Preview
                  active={doc === 'interim'}
                  build={interimPreview}
                  layout={interim}
                  kop={kop}
                  source={tpl}
                />
              </>
            ) : (
              <Alert className="lg:col-span-2">
                <AlertDescription>
                  {tr('interimMissing')}{' '}
                  <Link
                    href="/report-cards/settings"
                    className="text-primary font-medium underline underline-offset-2"
                  >
                    {tr('interimMissingLink')}
                  </Link>
                </AlertDescription>
              </Alert>
            )}
          </TabPanel>
        </>
      )}

      <ConfirmDialog
        open={!!guard.pending}
        onOpenChange={(open) => !open && guard.stay()}
        title={t('leaveTitle')}
        description={t('leaveBody')}
        confirmLabel={t('leaveConfirm')}
        destructive
        onConfirm={async () => guard.leave()}
      />
    </PageBody>
  );
}
