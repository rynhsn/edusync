'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History, Pencil, Plus, Ticket, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormDialog } from '@/components/form-dialog';
import { PageBody, PageHeader } from '@/components/page-header';
import { Pager, usePaged } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { api, unwrap } from '@/lib/api';
import type { paths } from '@/lib/api-types';
import { errorKey } from '@/lib/errors';
import { useStaff } from '../../platform-shell';
import { QueryError, useMoney } from '../platform-kit';

type Coupon = paths['/v1/platform/coupons']['get']['responses']['200']['content']['application/json'][number];

interface Draft {
  /** Kosong saat membuat; terisi (dan terkunci) saat mengubah. */
  id: string | null;
  code: string;
  description: string;
  kind: 'percent' | 'fixed';
  value: string;
  maxDiscount: string;
  appliesTo: 'registration' | 'renewal' | 'both';
  tiers: string[];
  startsAt: string;
  endsAt: string;
  quotaTotal: string;
  quotaPerHolder: string;
  active: boolean;
}

const EMPTY: Draft = {
  id: null,
  code: '',
  description: '',
  kind: 'percent',
  value: '10',
  maxDiscount: '',
  appliesTo: 'both',
  tiers: [],
  startsAt: '',
  endsAt: '',
  quotaTotal: '',
  quotaPerHolder: '',
  active: true,
};

/** Isian angka opsional: kosong = null (tanpa batas). */
const optInt = (v: string) => (v.trim() === '' ? null : Math.max(1, Math.round(Number(v) || 1)));
const localDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('sv') : '');
const startOfDay = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : null);
const endOfDay = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null);

const toDraft = (c: Coupon): Draft => ({
  id: c.id,
  code: c.code,
  description: c.description,
  kind: c.kind,
  value: String(c.value),
  maxDiscount: c.maxDiscount == null ? '' : String(c.maxDiscount),
  appliesTo: c.appliesTo,
  tiers: c.tiers,
  startsAt: localDate(c.startsAt),
  endsAt: localDate(c.endsAt),
  quotaTotal: c.quotaTotal == null ? '' : String(c.quotaTotal),
  quotaPerHolder: c.quotaPerHolder == null ? '' : String(c.quotaPerHolder),
  active: c.active,
});

const toBody = (d: Draft) => ({
  description: d.description.trim(),
  kind: d.kind,
  value: Math.max(1, Math.round(Number(d.value) || 1)),
  maxDiscount: d.kind === 'percent' ? optInt(d.maxDiscount) : null,
  appliesTo: d.appliesTo,
  tiers: d.tiers,
  startsAt: startOfDay(d.startsAt),
  endsAt: endOfDay(d.endsAt),
  quotaTotal: optInt(d.quotaTotal),
  quotaPerHolder: optInt(d.quotaPerHolder),
  active: d.active,
});

const SCOPE_KEY = {
  registration: 'scopeRegistration',
  renewal: 'scopeRenewal',
  both: 'scopeBoth',
} as const;

function CouponFields({
  draft,
  onChange,
  tiers,
}: {
  draft: Draft;
  onChange: (d: Draft) => void;
  tiers: { key: string; name: string }[];
}) {
  const t = useTranslations('platformCoupons');
  const set = (patch: Partial<Draft>) => onChange({ ...draft, ...patch });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-code">{t('code')}</Label>
        <Input
          id="cp-code"
          required
          disabled={draft.id !== null}
          placeholder="HEMAT10"
          maxLength={40}
          value={draft.code}
          onChange={(e) => set({ code: e.target.value.toUpperCase() })}
        />
        <p className="text-muted-foreground text-xs">{t('codeHint')}</p>
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-desc">{t('description')}</Label>
        <Input
          id="cp-desc"
          maxLength={200}
          value={draft.description}
          onChange={(e) => set({ description: e.target.value })}
        />
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-kind">{t('kind')}</Label>
        <SelectField
          id="cp-kind"
          value={draft.kind}
          onChange={(e) => set({ kind: e.target.value as Draft['kind'] })}
        >
          <option value="percent">{t('kindPercent')}</option>
          <option value="fixed">{t('kindFixed')}</option>
        </SelectField>
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-value">{draft.kind === 'percent' ? t('valuePercent') : t('valueFixed')}</Label>
        <Input
          id="cp-value"
          type="number"
          required
          min={1}
          max={draft.kind === 'percent' ? 100 : undefined}
          value={draft.value}
          onChange={(e) => set({ value: e.target.value })}
        />
      </div>
      {draft.kind === 'percent' && (
        <div className="grid content-start gap-2">
          <Label htmlFor="cp-max">{t('maxDiscount')}</Label>
          <Input
            id="cp-max"
            type="number"
            min={1}
            placeholder={t('noLimit')}
            value={draft.maxDiscount}
            onChange={(e) => set({ maxDiscount: e.target.value })}
          />
        </div>
      )}
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-scope">{t('appliesTo')}</Label>
        <SelectField
          id="cp-scope"
          value={draft.appliesTo}
          onChange={(e) => set({ appliesTo: e.target.value as Draft['appliesTo'] })}
        >
          <option value="both">{t('scopeBoth')}</option>
          <option value="registration">{t('scopeRegistration')}</option>
          <option value="renewal">{t('scopeRenewal')}</option>
        </SelectField>
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-from">{t('startsAt')}</Label>
        <Input
          id="cp-from"
          type="date"
          value={draft.startsAt}
          onChange={(e) => set({ startsAt: e.target.value })}
        />
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-to">{t('endsAt')}</Label>
        <Input
          id="cp-to"
          type="date"
          value={draft.endsAt}
          onChange={(e) => set({ endsAt: e.target.value })}
        />
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-quota">{t('quotaTotal')}</Label>
        <Input
          id="cp-quota"
          type="number"
          min={1}
          placeholder={t('noLimit')}
          value={draft.quotaTotal}
          onChange={(e) => set({ quotaTotal: e.target.value })}
        />
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="cp-holder">{t('quotaPerHolder')}</Label>
        <Input
          id="cp-holder"
          type="number"
          min={1}
          placeholder={t('noLimit')}
          value={draft.quotaPerHolder}
          onChange={(e) => set({ quotaPerHolder: e.target.value })}
        />
        <p className="text-muted-foreground text-xs">{t('quotaPerHolderHint')}</p>
      </div>
      {tiers.length > 0 && (
        <fieldset className="grid content-start gap-2 sm:col-span-2">
          <legend className="text-sm font-medium">{t('tiers')}</legend>
          <p className="text-muted-foreground text-xs">{t('tiersHint')}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {tiers.map((tier) => (
              <label
                key={tier.key}
                htmlFor={`cp-tier-${tier.key}`}
                className="flex items-center gap-2 text-sm"
              >
                <Checkbox
                  id={`cp-tier-${tier.key}`}
                  checked={draft.tiers.includes(tier.key)}
                  onCheckedChange={(next) =>
                    set({
                      tiers: next ? [...draft.tiers, tier.key] : draft.tiers.filter((x) => x !== tier.key),
                    })
                  }
                />
                {tier.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label htmlFor="cp-active" className="flex items-center gap-2 text-sm sm:col-span-2">
        <Checkbox id="cp-active" checked={draft.active} onCheckedChange={(next) => set({ active: next })} />
        {t('active')}
      </label>
    </div>
  );
}

function RedemptionsDialog({ coupon, onClose }: { coupon: Coupon | null; onClose: () => void }) {
  const t = useTranslations('platformCoupons');
  const locale = useLocale();
  const money = useMoney();
  const list = useQuery({
    queryKey: ['platform-coupon-redemptions', coupon?.id],
    enabled: !!coupon,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/platform/coupons/{id}/redemptions', {
          params: { path: { id: (coupon as Coupon).id } },
        }),
      ),
  });
  return (
    <Dialog open={!!coupon} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">
            {t('redemptionsTitle', { code: coupon?.code ?? '' })}
          </DialogTitle>
        </DialogHeader>
        {list.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : list.isError ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : list.data.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t('redemptionsEmpty')}</p>
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('redeemedBy')}</TableHead>
                  <TableHead>{t('foundation')}</TableHead>
                  <TableHead className="text-right">{t('discount')}</TableHead>
                  <TableHead>{t('invoice')}</TableHead>
                  <TableHead>{t('when')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.data.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-medium">{r.userName}</div>
                      <div className="text-muted-foreground text-xs">{r.userEmail}</div>
                    </TableCell>
                    <TableCell>{r.foundationName ?? '-'}</TableCell>
                    <TableCell className="text-right tabular-nums">{money.format(r.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === 'released' ? 'destructive' : 'secondary'}>
                        {r.status === 'released' ? t('released') : t(`invoice_${r.invoiceStatus}`)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(r.createdAt).toLocaleDateString(locale)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function CouponsView() {
  const t = useTranslations('platformCoupons');
  const te = useTranslations();
  const locale = useLocale();
  const money = useMoney();
  const { role } = useStaff();
  const canEdit = role === 'admin';
  const queryClient = useQueryClient();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);

  const coupons = useQuery({
    queryKey: ['platform-coupons'],
    queryFn: async () => unwrap(await api.GET('/v1/platform/coupons')),
  });
  const catalog = useQuery({
    queryKey: ['platform-catalog'],
    queryFn: async () => unwrap(await api.GET('/v1/platform/catalog')),
  });
  const tiers = (catalog.data?.items ?? []).filter((i) => i.kind === 'tier' && i.active);
  const tierName = (key: string) =>
    catalog.data?.items.find((i) => i.kind === 'tier' && i.key === key)?.name ?? key;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['platform-coupons'] });

  const save = useMutation({
    mutationFn: async (d: Draft) =>
      d.id
        ? unwrap(
            await api.PUT('/v1/platform/coupons/{id}', { params: { path: { id: d.id } }, body: toBody(d) }),
          )
        : unwrap(await api.POST('/v1/platform/coupons', { body: { code: d.code.trim(), ...toBody(d) } })),
    onSuccess: () => {
      toast.success(t('saved'));
      refresh();
    },
    onError: (e) => setError(te(errorKey(e))),
  });
  const remove = useMutation({
    mutationFn: async (c: Coupon) =>
      unwrap(await api.DELETE('/v1/platform/coupons/{id}', { params: { path: { id: c.id } } })),
    onSuccess: () => {
      toast.success(t('deleted'));
      refresh();
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  const benefit = (c: Coupon) =>
    c.kind === 'percent'
      ? `${c.value}%${c.maxDiscount ? ` (${t('maxShort')} ${money.format(c.maxDiscount)})` : ''}`
      : money.format(c.value);
  const period = (c: Coupon) =>
    !c.startsAt && !c.endsAt
      ? t('always')
      : `${c.startsAt ? new Date(c.startsAt).toLocaleDateString(locale) : '…'} – ${
          c.endsAt ? new Date(c.endsAt).toLocaleDateString(locale) : '…'
        }`;

  const { rows: shown, pager } = usePaged(coupons.data ?? []);

  return (
    <PageBody>
      <PageHeader
        icon={Ticket}
        tone="violet"
        title={t('title')}
        description={canEdit ? t('subtitle') : `${t('subtitle')} ${t('readOnly')}`}
        actions={
          canEdit && (
            <Button
              onClick={() => {
                setError(null);
                setDraft(EMPTY);
              }}
            >
              <Plus className="size-4" /> {t('add')}
            </Button>
          )
        }
      />

      {coupons.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : coupons.isError ? (
        <QueryError error={coupons.error} onRetry={() => coupons.refetch()} />
      ) : coupons.data.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('empty')}</p>
      ) : (
        <Card className="overflow-hidden p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('code')}</TableHead>
                <TableHead>{t('discount')}</TableHead>
                <TableHead>{t('appliesTo')}</TableHead>
                <TableHead>{t('period')}</TableHead>
                <TableHead>{t('used')}</TableHead>
                <TableHead>{t('status')}</TableHead>
                <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="font-mono font-medium">{c.code}</div>
                    {c.description && <div className="text-muted-foreground text-xs">{c.description}</div>}
                  </TableCell>
                  <TableCell className="tabular-nums">{benefit(c)}</TableCell>
                  <TableCell>
                    <div className="text-sm">{t(SCOPE_KEY[c.appliesTo])}</div>
                    {c.tiers.length > 0 && (
                      <div className="text-muted-foreground text-xs">{c.tiers.map(tierName).join(', ')}</div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{period(c)}</TableCell>
                  <TableCell className="tabular-nums">
                    {c.quotaTotal == null ? c.usedCount : `${c.usedCount} / ${c.quotaTotal}`}
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.active ? 'secondary' : 'destructive'}>
                      {c.active ? t('active') : t('inactive')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t('redemptions')}
                      onClick={() => setViewing(c)}
                    >
                      <History className="size-4" />
                    </Button>
                    {canEdit && (
                      <>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={t('edit')}
                          onClick={() => {
                            setError(null);
                            setDraft(toDraft(c));
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={t('delete')}
                          onClick={() => setDeleting(c)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager pager={pager} className="border-t px-3" />
        </Card>
      )}

      <FormDialog
        size="wide"
        open={!!draft}
        title={draft?.id ? `${t('edit')} · ${draft.code}` : t('add')}
        submitLabel={t('save')}
        error={error}
        onOpenChange={(open) => !open && setDraft(null)}
        onSubmit={() => (draft ? save.mutateAsync(draft) : Promise.resolve())}
      >
        {draft && <CouponFields draft={draft} onChange={setDraft} tiers={tiers} />}
      </FormDialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        destructive
        title={t('deleteTitle', { code: deleting?.code ?? '' })}
        description={t('deleteBody')}
        confirmLabel={t('delete')}
        onConfirm={() => (deleting ? remove.mutateAsync(deleting) : Promise.resolve())}
      />

      <RedemptionsDialog coupon={viewing} onClose={() => setViewing(null)} />
    </PageBody>
  );
}
