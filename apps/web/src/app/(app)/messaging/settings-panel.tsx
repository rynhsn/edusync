'use client';

import { composeMessage, MESSAGE_FRAME_MAX } from '@edusync/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { TabPanel, Tabs } from '@/components/ui/tabs';
import { TimeField } from '@/components/ui/time-field';
import { api, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { useMessagingCtx } from './shared';
import { WaBubble } from './wa-bubble';

/** Data contoh untuk pratinjau templat; hanya tampilan, tidak dikirim ke mana pun. */
const SAMPLE: Record<string, string> = {
  student: 'Ahmad Fauzi',
  class: '7A',
  time: '07:05',
  date: '12 Oktober 2026',
  subject: 'Matematika',
  amount: 'Rp 250.000',
  receipt: 'KW-000123',
  title: 'SPP Oktober',
  due: '10 Oktober 2026',
  semester: 'Ganjil 2026/2027',
};

const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z_]+)\s*\}\}/g;

function preview(body: string, schoolName: string): string {
  const sample: Record<string, string> = { ...SAMPLE, school: schoolName };
  return body.replace(PLACEHOLDER_RE, (whole, name: string) => sample[name] ?? whole);
}

interface TemplateRow {
  eventKey: string;
  body: string;
  enabled: boolean;
  isDefault: boolean;
  defaultBody: string;
  placeholders: string[];
}

function TemplateCard({
  tpl,
  canManage,
  onChanged,
}: {
  tpl: TemplateRow;
  canManage: boolean;
  onChanged: () => void;
}) {
  const t = useTranslations('messaging');
  const te = useTranslations();
  const { header, school } = useMessagingCtx();
  const [body, setBody] = useState(tpl.body);
  const [enabled, setEnabled] = useState(tpl.enabled);
  const [error, setError] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const dirty = body !== tpl.body || enabled !== tpl.enabled;

  const save = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.PUT('/v1/messaging/templates', {
          params: header,
          body: { eventKey: tpl.eventKey as never, body, enabled },
        }),
      ),
    onSuccess: () => {
      setError(null);
      toast.success(t('templateSaved'));
      onChanged();
    },
    onError: (e) => setError(te(errorKey(e))),
  });
  const reset = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/messaging/templates/{eventKey}/reset', {
          params: { ...header, path: { eventKey: tpl.eventKey as never } },
        }),
      ),
    onSuccess: () => {
      setError(null);
      setBody(tpl.defaultBody);
      toast.success(t('templateReset'));
      onChanged();
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  /** Sisipkan {{pengganti}} di posisi kursor (atau ganti teks yang dipilih). */
  function insert(name: string) {
    const el = area.current;
    const token = `{{${name}}}`;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    setBody(body.slice(0, start) + token + body.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <Card className="grid gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="flex items-center gap-2 text-base font-medium">
          <Checkbox checked={enabled} disabled={!canManage} onCheckedChange={(next) => setEnabled(next)} />
          {t(`event.${tpl.eventKey}` as 'event.arrival')}
        </Label>
        {tpl.isDefault && <Badge variant="outline">{t('templateDefault')}</Badge>}
      </div>
      <p className="text-muted-foreground -mt-2 text-xs">
        {t(`eventHint.${tpl.eventKey}` as 'eventHint.arrival')}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid content-start gap-2">
          <Label htmlFor={`tpl-${tpl.eventKey}`}>{t('templateBody')}</Label>
          <textarea
            id={`tpl-${tpl.eventKey}`}
            ref={area}
            rows={7}
            maxLength={1000}
            disabled={!canManage}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 min-h-24 w-full rounded-lg border bg-transparent px-2.5 py-2 text-base outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          />
          <p className="text-muted-foreground text-xs">{t('formatHint')}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground text-xs">{t('insertPlaceholder')}:</span>
            {tpl.placeholders.map((p) => (
              <Button
                key={p}
                type="button"
                size="xs"
                variant="outline"
                disabled={!canManage}
                onClick={() => insert(p)}
                title={`{{${p}}}`}
              >
                {t.has(`placeholder.${p}` as never) ? t(`placeholder.${p}` as never) : p}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid content-start gap-1">
          <p className="text-muted-foreground text-xs font-medium">{t('preview')}</p>
          <WaBubble body={preview(body, school.schoolName)} />
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {canManage && (
        <div className="flex flex-wrap gap-2">
          <Button disabled={!dirty || !body.trim() || save.isPending} onClick={() => save.mutate()}>
            {t('save')}
          </Button>
          <Button
            variant="outline"
            disabled={(tpl.isDefault && body === tpl.defaultBody) || reset.isPending}
            onClick={() => reset.mutate()}
          >
            {t('resetDefault')}
          </Button>
        </div>
      )}
    </Card>
  );
}

function GeneralSettings() {
  const t = useTranslations('messaging');
  const te = useTranslations();
  const { school, header, canManage } = useMessagingCtx();
  const queryClient = useQueryClient();
  const key = ['messaging-settings', school.schoolId];

  const settings = useQuery({
    queryKey: key,
    queryFn: async () => unwrap(await api.GET('/v1/messaging/settings', { params: header })),
  });
  const [draft, setDraft] = useState<NonNullable<typeof settings.data> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const value = draft ?? settings.data;

  const save = useMutation({
    mutationFn: async () => {
      if (!value) return;
      return unwrap(
        await api.PUT('/v1/messaging/settings', {
          params: header,
          body: {
            enabled: value.enabled,
            delayMinSeconds: value.delayMinSeconds,
            delayMaxSeconds: value.delayMaxSeconds,
            windowStart: value.windowStart,
            windowEnd: value.windowEnd,
            absentNoticeAt: value.absentNoticeAt,
            dailyLimit: value.dailyLimit,
          },
        }),
      );
    },
    onSuccess: () => {
      setError(null);
      setDraft(null);
      toast.success(t('settingsSaved'));
      queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  if (!value) return <Skeleton className="h-72 w-full" />;
  const set = (patch: Partial<typeof value>) => setDraft({ ...value, ...patch });
  const badDelay = value.delayMinSeconds > value.delayMaxSeconds;

  return (
    <Card className="grid gap-5 p-5">
      <form
        className="grid max-w-2xl gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <Label className="flex items-center gap-2 font-medium">
          <Checkbox
            checked={value.enabled}
            disabled={!canManage}
            onCheckedChange={(next) => set({ enabled: next })}
          />
          {t('enabled')}
        </Label>
        <p className="text-muted-foreground -mt-3 text-xs">{t('enabledHint')}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="msg-window-start">{t('windowStart')}</Label>
            <TimeField
              id="msg-window-start"
              disabled={!canManage}
              value={value.windowStart}
              onChange={(v) => set({ windowStart: v })}
            />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="msg-window-end">{t('windowEnd')}</Label>
            <TimeField
              id="msg-window-end"
              disabled={!canManage}
              value={value.windowEnd}
              onChange={(v) => set({ windowEnd: v })}
            />
          </div>
        </div>
        <p className="text-muted-foreground -mt-3 text-xs">{t('windowHint')}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="msg-delay-min">{t('delayMin')}</Label>
            <Input
              id="msg-delay-min"
              type="number"
              min={0}
              max={600}
              disabled={!canManage}
              value={value.delayMinSeconds}
              onChange={(e) => set({ delayMinSeconds: Number(e.target.value) })}
            />
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="msg-delay-max">{t('delayMax')}</Label>
            <Input
              id="msg-delay-max"
              type="number"
              min={0}
              max={600}
              disabled={!canManage}
              value={value.delayMaxSeconds}
              onChange={(e) => set({ delayMaxSeconds: Number(e.target.value) })}
            />
          </div>
        </div>
        <p className="text-muted-foreground -mt-3 text-xs">{t('delayHint')}</p>
        <div className="grid content-start gap-2 sm:w-1/2">
          <Label htmlFor="msg-daily-limit">{t('dailyLimit')}</Label>
          <Input
            id="msg-daily-limit"
            type="number"
            min={0}
            max={2000}
            disabled={!canManage}
            value={value.dailyLimit}
            onChange={(e) => set({ dailyLimit: Number(e.target.value) })}
          />
          <p className="text-muted-foreground text-xs">{t('dailyLimitHint')}</p>
        </div>
        {badDelay && (
          <Alert variant="destructive">
            <AlertDescription>{t('delayInvalid')}</AlertDescription>
          </Alert>
        )}

        <div className="grid content-start gap-2 sm:w-1/2">
          <Label htmlFor="msg-absent-at">{t('absentAt')}</Label>
          <TimeField
            id="msg-absent-at"
            disabled={!canManage || value.absentNoticeAt === null}
            value={value.absentNoticeAt ?? ''}
            onChange={(v) => set({ absentNoticeAt: v })}
          />
          <Label className="flex items-center gap-2 font-normal">
            <Checkbox
              checked={value.absentNoticeAt === null}
              disabled={!canManage}
              onCheckedChange={(next) => set({ absentNoticeAt: next ? null : '08:00' })}
            />
            {t('absentOff')}
          </Label>
          <p className="text-muted-foreground text-xs">{t('absentHint')}</p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {canManage && (
          <div>
            <Button type="submit" disabled={!draft || badDelay || save.isPending}>
              {t('save')}
            </Button>
          </div>
        )}
      </form>
    </Card>
  );
}

function FrameCard() {
  const t = useTranslations('messaging');
  const te = useTranslations();
  const { school, header, canManage } = useMessagingCtx();
  const queryClient = useQueryClient();
  const settings = useQuery({
    queryKey: ['messaging-settings', school.schoolId],
    queryFn: async () => unwrap(await api.GET('/v1/messaging/settings', { params: header })),
  });
  const [draft, setDraft] = useState<{ headerText: string; footerText: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const s = settings.data;
      if (!s || !draft) return;
      return unwrap(await api.PUT('/v1/messaging/settings', { params: header, body: { ...s, ...draft } }));
    },
    onSuccess: () => {
      setError(null);
      setDraft(null);
      toast.success(t('frameSaved'));
      queryClient.invalidateQueries({ queryKey: ['messaging-settings', school.schoolId] });
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  if (!settings.data) return <Skeleton className="h-72 w-full" />;
  const value = draft ?? {
    headerText: settings.data.headerText ?? '',
    footerText: settings.data.footerText ?? '',
  };
  const set = (patch: Partial<typeof value>) => setDraft({ ...value, ...patch });
  const fields = [
    { id: 'msg-frame-header', label: t('frameHeader'), key: 'headerText' },
    { id: 'msg-frame-footer', label: t('frameFooter'), key: 'footerText' },
  ] as const;

  return (
    <Card className="grid gap-4 p-5">
      <div className="grid content-start gap-1">
        <h2 className="font-heading text-lg font-semibold">{t('frameTitle')}</h2>
        <p className="text-muted-foreground max-w-2xl text-sm">{t('frameHint')}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid content-start gap-4">
          {fields.map((f) => (
            <div key={f.id} className="grid content-start gap-2">
              <Label htmlFor={f.id}>{f.label}</Label>
              <textarea
                id={f.id}
                rows={3}
                maxLength={MESSAGE_FRAME_MAX}
                disabled={!canManage}
                value={value[f.key]}
                onChange={(e) => set({ [f.key]: e.target.value })}
                className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 min-h-16 w-full rounded-lg border bg-transparent px-2.5 py-2 text-base outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
              />
              <p className="text-muted-foreground text-xs">
                {t('frameCount', { count: value[f.key].length, max: MESSAGE_FRAME_MAX })}
              </p>
            </div>
          ))}
          <p className="text-muted-foreground text-xs">{t('frameFormatHint', { tag: '{{school}}' })}</p>
        </div>
        <div className="grid content-start gap-1">
          <p className="text-muted-foreground text-xs font-medium">{t('preview')}</p>
          <WaBubble body={composeMessage(t('frameSample'), { ...value, schoolName: school.schoolName })} />
        </div>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {canManage && (
        <div>
          <Button disabled={!draft || save.isPending} onClick={() => save.mutate()}>
            {t('save')}
          </Button>
        </div>
      )}
    </Card>
  );
}

export function SettingsPanel() {
  const t = useTranslations('messaging');
  const { school, header, canManage } = useMessagingCtx();
  const queryClient = useQueryClient();
  const key = ['messaging-templates', school.schoolId];

  const templates = useQuery({
    queryKey: key,
    queryFn: async () => unwrap(await api.GET('/v1/messaging/templates', { params: header })),
  });
  const [tplTab, setTplTab] = useState('');
  const activeKey = templates.data?.some((x) => x.eventKey === tplTab)
    ? tplTab
    : (templates.data?.[0]?.eventKey ?? '');

  return (
    <div className="grid gap-6">
      <GeneralSettings />
      <FrameCard />
      <div className="grid content-start gap-1">
        <h2 className="font-heading text-lg font-semibold">{t('templatesTitle')}</h2>
        <p className="text-muted-foreground max-w-2xl text-sm">{t('templatesHint')}</p>
      </div>
      {templates.isPending && <Skeleton className="h-48 w-full" />}
      {templates.data && templates.data.length > 0 && (
        <Tabs
          idPrefix="msg-tpl"
          label={t('templateTabsLabel')}
          value={activeKey}
          onValueChange={setTplTab}
          tabs={templates.data.map((tpl) => ({
            id: tpl.eventKey,
            label: t(`event.${tpl.eventKey}` as 'event.arrival'),
          }))}
        />
      )}
      {templates.data?.map((tpl) => (
        <TabPanel key={tpl.eventKey} id={tpl.eventKey} value={activeKey} idPrefix="msg-tpl">
          <TemplateCard
            // Remount saat data server berubah agar isian lokal mengikuti hasil simpan/kembalikan.
            key={`${tpl.eventKey}:${tpl.body}:${tpl.enabled}`}
            tpl={tpl}
            canManage={canManage}
            onChanged={() => queryClient.invalidateQueries({ queryKey: key })}
          />
        </TabPanel>
      ))}
    </div>
  );
}
