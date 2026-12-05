'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormDialog } from '@/components/form-dialog';
import { PageBody, PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { api, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { useStaff } from '../../platform-shell';
import { QueryError } from '../platform-kit';

type Kind = 'base' | 'module' | 'tier';
interface ItemDraft {
  name: string;
  priceMonthly: string;
  sort: string;
  active: boolean;
  /** Kunci modul syarat (hanya modul). */
  requires: string[];
  /** Batas siswa aktif sebagai teks; kosong = tanpa batas (hanya tingkat). */
  maxStudents: string;
  /** Pengali harga unit sebagai teks (koma atau titik desimal), hanya tingkat. */
  priceFactor: string;
}
interface PlanDraft {
  name: string;
  description: string;
  modules: string[];
  tier: string;
  sort: string;
  active: boolean;
  /** Harga paket per bulan; kosong = tanpa diskon paket. */
  priceMonthly: string;
}

const KIND_KEY = { base: 'kindBase', module: 'kindModule', tier: 'kindTier' } as const;
const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));
/** Batas siswa: kosong = null (tanpa batas), selain itu bilangan bulat minimal 1. */
const limit = (v: string) => (v.trim() === '' ? null : Math.max(1, Math.round(Number(v) || 1)));
/** Bidang aturan yang dikirim menurut jenis item: syarat untuk modul, batas siswa untuk tingkat. */
const factor = (v: string) =>
  Math.min(99, Math.max(0.01, Math.round((Number(v.replace(',', '.')) || 1) * 100) / 100));
const planPrice = (v: string) => (v.trim() === '' ? null : num(v));
const rulesOf = (kind: Kind, d: Pick<ItemDraft, 'requires' | 'maxStudents' | 'priceFactor'>) =>
  kind === 'module'
    ? { requires: d.requires }
    : kind === 'tier'
      ? { maxStudents: limit(d.maxStudents), priceFactor: factor(d.priceFactor) }
      : {};

function ItemFields({
  idPrefix,
  draft,
  onChange,
  withActive,
  lockActive,
  kind,
  moduleOptions,
}: {
  idPrefix: string;
  draft: ItemDraft;
  onChange: (d: ItemDraft) => void;
  withActive?: boolean;
  lockActive?: boolean;
  kind: Kind;
  /** Modul yang boleh dipilih sebagai syarat (tanpa item ini sendiri). */
  moduleOptions: { key: string; name: string }[];
}) {
  const t = useTranslations('platformCatalog');
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid content-start gap-2 sm:col-span-2">
        <Label htmlFor={`${idPrefix}-name`}>{t('name')}</Label>
        <Input
          id={`${idPrefix}-name`}
          required
          value={draft.name}
          onChange={(e) => onChange({ ...draft, name: e.target.value })}
        />
      </div>
      {kind === 'tier' ? (
        <div className="grid content-start gap-2">
          <Label htmlFor={`${idPrefix}-factor`}>{t('priceFactor')}</Label>
          <Input
            id={`${idPrefix}-factor`}
            inputMode="decimal"
            value={draft.priceFactor}
            onChange={(e) => onChange({ ...draft, priceFactor: e.target.value })}
          />
          <p className="text-muted-foreground text-xs">{t('priceFactorHint')}</p>
        </div>
      ) : (
        <div className="grid content-start gap-2">
          <Label htmlFor={`${idPrefix}-price`}>{t('price')}</Label>
          <Input
            id={`${idPrefix}-price`}
            inputMode="numeric"
            value={draft.priceMonthly}
            onChange={(e) => onChange({ ...draft, priceMonthly: e.target.value })}
          />
        </div>
      )}
      <div className="grid content-start gap-2">
        <Label htmlFor={`${idPrefix}-sort`}>{t('sort')}</Label>
        <Input
          id={`${idPrefix}-sort`}
          inputMode="numeric"
          value={draft.sort}
          onChange={(e) => onChange({ ...draft, sort: e.target.value })}
        />
      </div>
      {kind === 'tier' && (
        <div className="grid content-start gap-2 sm:col-span-2">
          <Label htmlFor={`${idPrefix}-max`}>{t('maxStudents')}</Label>
          <Input
            id={`${idPrefix}-max`}
            inputMode="numeric"
            placeholder={t('maxStudentsPlaceholder')}
            value={draft.maxStudents}
            onChange={(e) => onChange({ ...draft, maxStudents: e.target.value })}
          />
          <p className="text-muted-foreground text-xs">{t('maxStudentsHint')}</p>
        </div>
      )}
      {kind === 'module' && moduleOptions.length > 0 && (
        <fieldset className="grid content-start gap-2 sm:col-span-2">
          <legend className="mb-1 text-sm font-medium">{t('requires')}</legend>
          <p className="text-muted-foreground -mt-1 text-xs">{t('requiresHint')}</p>
          <div className="grid content-start gap-2 sm:grid-cols-2">
            {moduleOptions.map((m) => (
              <label
                key={m.key}
                htmlFor={`${idPrefix}-r-${m.key}`}
                className="flex items-center gap-2 text-sm"
              >
                <Checkbox
                  id={`${idPrefix}-r-${m.key}`}
                  checked={draft.requires.includes(m.key)}
                  onCheckedChange={(next) =>
                    onChange({
                      ...draft,
                      requires: next ? [...draft.requires, m.key] : draft.requires.filter((x) => x !== m.key),
                    })
                  }
                />
                {m.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {withActive && (
        <label htmlFor={`${idPrefix}-active`} className="flex items-center gap-2 text-sm sm:col-span-2">
          <Checkbox
            id={`${idPrefix}-active`}
            checked={draft.active}
            disabled={lockActive}
            onCheckedChange={(next) => onChange({ ...draft, active: next })}
          />
          {t('active')}
        </label>
      )}
    </div>
  );
}

function PlanFields({
  draft,
  onChange,
  prefix,
  modules,
  tiers,
  withActive,
}: {
  draft: PlanDraft;
  onChange: (d: PlanDraft) => void;
  prefix: string;
  modules: { key: string; name: string }[];
  tiers: { key: string; name: string }[];
  withActive?: boolean;
}) {
  const t = useTranslations('platformCatalog');
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid content-start gap-2 sm:col-span-2">
          <Label htmlFor={`${prefix}-name`}>{t('name')}</Label>
          <Input
            id={`${prefix}-name`}
            required
            value={draft.name}
            maxLength={40}
            onChange={(e) => onChange({ ...draft, name: e.target.value })}
          />
        </div>
        <div className="grid content-start gap-2">
          <Label htmlFor={`${prefix}-sort`}>{t('sort')}</Label>
          <Input
            id={`${prefix}-sort`}
            inputMode="numeric"
            value={draft.sort}
            onChange={(e) => onChange({ ...draft, sort: e.target.value })}
          />
        </div>
        <div className="grid content-start gap-2 sm:col-span-3">
          <Label htmlFor={`${prefix}-bprice`}>{t('bundlePrice')}</Label>
          <Input
            id={`${prefix}-bprice`}
            inputMode="numeric"
            placeholder={t('bundlePricePlaceholder')}
            value={draft.priceMonthly}
            onChange={(e) => onChange({ ...draft, priceMonthly: e.target.value })}
          />
          <p className="text-muted-foreground text-xs">{t('bundlePriceHint')}</p>
        </div>
        <div className="grid content-start gap-2 sm:col-span-3">
          <Label htmlFor={`${prefix}-desc`}>{t('description')}</Label>
          <Input
            id={`${prefix}-desc`}
            value={draft.description}
            maxLength={200}
            onChange={(e) => onChange({ ...draft, description: e.target.value })}
          />
        </div>
        <div className="grid content-start gap-2 sm:col-span-3">
          <Label htmlFor={`${prefix}-tier`}>{t('tier')}</Label>
          <SelectField
            id={`${prefix}-tier`}
            value={draft.tier}
            onChange={(e) => onChange({ ...draft, tier: e.target.value })}
          >
            {tiers.map((x) => (
              <option key={x.key} value={x.key}>
                {x.name}
              </option>
            ))}
          </SelectField>
        </div>
      </div>
      <fieldset className="grid content-start gap-2">
        <legend className="mb-1 text-sm font-medium">{t('modules')}</legend>
        <div className="grid content-start gap-2 sm:grid-cols-2">
          {modules.map((m) => (
            <label key={m.key} htmlFor={`${prefix}-m-${m.key}`} className="flex items-center gap-2 text-sm">
              <Checkbox
                id={`${prefix}-m-${m.key}`}
                checked={draft.modules.includes(m.key)}
                onCheckedChange={(next) =>
                  onChange({
                    ...draft,
                    modules: next ? [...draft.modules, m.key] : draft.modules.filter((x) => x !== m.key),
                  })
                }
              />
              {m.name}
            </label>
          ))}
        </div>
      </fieldset>
      {withActive && (
        <label htmlFor={`${prefix}-active`} className="flex items-center gap-2 text-sm">
          <Checkbox
            id={`${prefix}-active`}
            checked={draft.active}
            onCheckedChange={(next) => onChange({ ...draft, active: next })}
          />
          {t('active')}
        </label>
      )}
    </div>
  );
}

export function CatalogView() {
  const t = useTranslations('platformCatalog');
  const te = useTranslations();
  const locale = useLocale();
  const { role } = useStaff();
  const queryClient = useQueryClient();
  const canEdit = role === 'admin';
  const money = new Intl.NumberFormat(locale === 'su' ? 'id' : locale, {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });

  const catalog = useQuery({
    queryKey: ['platform-catalog'],
    queryFn: async () => unwrap(await api.GET('/v1/platform/catalog')),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['platform-catalog'] });

  const [editingItem, setEditingItem] = useState<({ kind: Kind; key: string } & ItemDraft) | null>(null);
  const [newItem, setNewItem] = useState({
    kind: 'module' as 'module' | 'tier',
    key: '',
    name: '',
    priceMonthly: '0',
    sort: '50',
    active: true,
    requires: [] as string[],
    maxStudents: '',
    priceFactor: '1',
  });
  const [itemError, setItemError] = useState<string | null>(null);
  const [editingPlan, setEditingPlan] = useState<({ key: string } & PlanDraft) | null>(null);
  const [newPlan, setNewPlan] = useState({
    key: '',
    name: '',
    description: '',
    modules: [] as string[],
    tier: 't300',
    sort: '50',
    active: true,
    priceMonthly: '',
  });
  const [planError, setPlanError] = useState<string | null>(null);

  const saveItem = useMutation({
    mutationFn: async (v: NonNullable<typeof editingItem>) =>
      unwrap(
        await api.PUT('/v1/platform/catalog/items/{kind}/{key}', {
          params: { path: { kind: v.kind, key: v.key } },
          body: {
            name: v.name,
            priceMonthly: num(v.priceMonthly),
            sort: num(v.sort),
            active: v.active,
            ...rulesOf(v.kind, v),
          },
        }),
      ),
    onSuccess: () => {
      toast.success(t('saved'));
      refresh();
    },
    onError: (e) => setItemError(te(errorKey(e))),
  });
  const addItem = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/platform/catalog/items', {
          body: {
            kind: newItem.kind,
            key: newItem.key,
            name: newItem.name,
            priceMonthly: num(newItem.priceMonthly),
            sort: num(newItem.sort),
            ...rulesOf(newItem.kind, newItem),
          },
        }),
      ),
    onSuccess: () => {
      toast.success(t('added'));
      refresh();
    },
    onError: (e) => setItemError(te(errorKey(e))),
  });
  const savePlan = useMutation({
    mutationFn: async (v: NonNullable<typeof editingPlan>) =>
      unwrap(
        await api.PUT('/v1/platform/catalog/plans/{key}', {
          params: { path: { key: v.key } },
          body: {
            name: v.name,
            description: v.description,
            modules: v.modules,
            tier: v.tier,
            sort: num(v.sort),
            active: v.active,
            priceMonthly: planPrice(v.priceMonthly),
          },
        }),
      ),
    onSuccess: () => {
      toast.success(t('saved'));
      refresh();
    },
    onError: (e) => setPlanError(te(errorKey(e))),
  });
  const addPlan = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/platform/catalog/plans', {
          body: {
            key: newPlan.key,
            name: newPlan.name,
            description: newPlan.description,
            modules: newPlan.modules,
            tier: newPlan.tier,
            sort: num(newPlan.sort),
            priceMonthly: planPrice(newPlan.priceMonthly),
          },
        }),
      ),
    onSuccess: () => {
      toast.success(t('added'));
      refresh();
    },
    onError: (e) => setPlanError(te(errorKey(e))),
  });
  const removePlan = useMutation({
    mutationFn: async (key: string) =>
      unwrap(await api.DELETE('/v1/platform/catalog/plans/{key}', { params: { path: { key } } })),
    onSuccess: () => {
      toast.success(t('deleted'));
      refresh();
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  if (catalog.isPending) return <Skeleton className="h-64 w-full rounded-2xl" />;
  if (!catalog.data) return <QueryError error={catalog.error} onRetry={() => catalog.refetch()} />;
  const { items, plans } = catalog.data;
  const modules = items.filter((i) => i.kind === 'module');
  const tiers = items.filter((i) => i.kind === 'tier');
  const moduleName = (key: string) => modules.find((m) => m.key === key)?.name ?? key;

  return (
    <PageBody>
      <PageHeader
        icon={Package}
        tone="violet"
        title={t('title')}
        description={canEdit ? t('subtitle') : `${t('subtitle')} ${t('readOnly')}`}
        actions={
          canEdit && (
            <>
              <FormDialog
                trigger={
                  <Button variant="outline">
                    <Plus className="size-4" /> {t('addItemTitle')}
                  </Button>
                }
                title={t('addItemTitle')}
                description={t('addItemHint')}
                submitLabel={t('add')}
                error={itemError}
                onOpenChange={() => {
                  setItemError(null);
                  setNewItem({
                    ...newItem,
                    key: '',
                    name: '',
                    priceMonthly: '0',
                    requires: [],
                    maxStudents: '',
                    priceFactor: '1',
                  });
                }}
                onSubmit={() => addItem.mutateAsync()}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid content-start gap-2">
                    <Label htmlFor="ni-kind">{t('kind')}</Label>
                    <SelectField
                      id="ni-kind"
                      value={newItem.kind}
                      onChange={(e) => setNewItem({ ...newItem, kind: e.target.value as 'module' | 'tier' })}
                    >
                      <option value="module">{t('kindModule')}</option>
                      <option value="tier">{t('kindTier')}</option>
                    </SelectField>
                  </div>
                  <div className="grid content-start gap-2">
                    <Label htmlFor="ni-key">{t('key')}</Label>
                    <Input
                      id="ni-key"
                      required
                      placeholder="library"
                      value={newItem.key}
                      onChange={(e) => setNewItem({ ...newItem, key: e.target.value })}
                    />
                  </div>
                </div>
                <ItemFields
                  idPrefix="ni"
                  kind={newItem.kind}
                  moduleOptions={modules}
                  draft={newItem}
                  onChange={(d) => setNewItem({ ...newItem, ...d })}
                />
              </FormDialog>
              <FormDialog
                size="wide"
                trigger={
                  <Button>
                    <Plus className="size-4" /> {t('addPlanTitle')}
                  </Button>
                }
                title={t('addPlanTitle')}
                submitLabel={t('add')}
                error={planError}
                onOpenChange={() => {
                  setPlanError(null);
                  setNewPlan({
                    ...newPlan,
                    key: '',
                    name: '',
                    description: '',
                    modules: [],
                    priceMonthly: '',
                  });
                }}
                onSubmit={() => addPlan.mutateAsync()}
              >
                <div className="grid content-start gap-2 sm:max-w-xs">
                  <Label htmlFor="np-key">{t('key')}</Label>
                  <Input
                    id="np-key"
                    required
                    placeholder="premium"
                    value={newPlan.key}
                    onChange={(e) => setNewPlan({ ...newPlan, key: e.target.value })}
                  />
                </div>
                <PlanFields
                  modules={modules}
                  tiers={tiers}
                  draft={newPlan}
                  prefix="np"
                  onChange={(d) => setNewPlan({ ...newPlan, ...d })}
                />
              </FormDialog>
            </>
          )
        }
      />

      <section className="grid gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">{t('plansTitle')}</h2>
          <p className="text-muted-foreground text-sm">{t('plansHint')}</p>
        </div>
        {plans.length === 0 && (
          <Card className="text-muted-foreground p-8 text-center text-sm">{t('noPlans')}</Card>
        )}
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {plans.map((p) => (
            <Card key={p.key} className="gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-semibold">{p.name}</h3>
                    <span className="text-muted-foreground font-mono text-xs">{p.key}</span>
                    {!p.active && <Badge variant="destructive">{t('inactive')}</Badge>}
                  </div>
                  <p className="text-muted-foreground text-sm">{p.description}</p>
                  <p className="mt-1 text-sm tabular-nums">
                    {p.priceMonthly == null ? (
                      <span className="text-muted-foreground">{t('noBundlePrice')}</span>
                    ) : (
                      <>
                        {money.format(p.priceMonthly)}{' '}
                        <span className="text-muted-foreground text-xs">{t('perMonth')}</span>
                      </>
                    )}
                  </p>
                </div>
                {canEdit && (
                  <div className="flex gap-1">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t('edit')}
                      onClick={() => {
                        setPlanError(null);
                        setEditingPlan({
                          key: p.key,
                          name: p.name,
                          description: p.description,
                          modules: p.modules,
                          tier: p.tier,
                          sort: String(p.sort),
                          active: p.active,
                          priceMonthly: p.priceMonthly == null ? '' : String(p.priceMonthly),
                        });
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <ConfirmDialog
                      destructive
                      title={t('deletePlanTitle', { name: p.name })}
                      description={t('deletePlanBody')}
                      confirmLabel={t('delete')}
                      pending={removePlan.isPending}
                      onConfirm={() => removePlan.mutateAsync(p.key)}
                      trigger={
                        <Button size="icon-sm" variant="ghost" aria-label={t('delete')}>
                          <Trash2 className="size-4" />
                        </Button>
                      }
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.modules.map((m) => (
                  <Badge key={m} variant="secondary">
                    {moduleName(m)}
                  </Badge>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">{t('itemsTitle')}</h2>
          <p className="text-muted-foreground text-sm">{t('itemsHint')}</p>
        </div>
        <Card className="overflow-hidden p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('name')}</TableHead>
                <TableHead>{t('kind')}</TableHead>
                <TableHead>{t('rules')}</TableHead>
                <TableHead className="text-right">{t('price')}</TableHead>
                <TableHead>{t('active')}</TableHead>
                {canEdit && <TableHead className="w-16" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((i) => (
                <TableRow key={`${i.kind}-${i.key}`}>
                  <TableCell>
                    <div className="font-medium">{i.name}</div>
                    <div className="text-muted-foreground font-mono text-xs">{i.key}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{t(KIND_KEY[i.kind])}</Badge>
                  </TableCell>
                  <TableCell>
                    {i.kind === 'module' && i.requires.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-muted-foreground text-xs">{t('requiresShort')}</span>
                        {i.requires.map((r) => (
                          <Badge key={r} variant="secondary">
                            {moduleName(r)}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {i.kind === 'tier' && (
                      <span className="text-sm tabular-nums">
                        {i.maxStudents == null
                          ? t('unlimited')
                          : t('upToStudents', { count: i.maxStudents.toLocaleString(locale) })}
                      </span>
                    )}
                    {i.kind === 'base' || (i.kind === 'module' && i.requires.length === 0) ? (
                      <span className="text-muted-foreground text-xs">-</span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {i.kind === 'tier' ? (
                      <span>{t('factorValue', { factor: String(i.priceFactor).replace('.', ',') })}</span>
                    ) : (
                      <>
                        {money.format(i.priceMonthly)}{' '}
                        <span className="text-muted-foreground text-xs">{t('perMonth')}</span>
                      </>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={i.active ? 'secondary' : 'destructive'}>
                      {i.active ? t('active') : t('inactive')}
                    </Badge>
                  </TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t('edit')}
                        onClick={() => {
                          setItemError(null);
                          setEditingItem({
                            kind: i.kind,
                            key: i.key,
                            name: i.name,
                            priceMonthly: String(i.priceMonthly),
                            sort: String(i.sort),
                            active: i.active,
                            requires: i.requires,
                            maxStudents: i.maxStudents == null ? '' : String(i.maxStudents),
                            priceFactor: String(i.priceFactor).replace('.', ','),
                          });
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>

      <FormDialog
        open={!!editingItem}
        title={`${t('edit')} · ${editingItem?.name ?? ''}`}
        submitLabel={t('save')}
        error={itemError}
        onOpenChange={(open) => !open && setEditingItem(null)}
        onSubmit={() => (editingItem ? saveItem.mutateAsync(editingItem) : Promise.resolve())}
      >
        {editingItem && (
          <ItemFields
            idPrefix="ei"
            kind={editingItem.kind}
            moduleOptions={modules.filter((m) => m.key !== editingItem.key)}
            draft={editingItem}
            withActive
            lockActive={editingItem.kind === 'base'}
            onChange={(d) => setEditingItem({ ...editingItem, ...d })}
          />
        )}
      </FormDialog>

      <FormDialog
        size="wide"
        open={!!editingPlan}
        title={`${t('edit')} · ${editingPlan?.name ?? ''}`}
        submitLabel={t('save')}
        error={planError}
        onOpenChange={(open) => !open && setEditingPlan(null)}
        onSubmit={() => (editingPlan ? savePlan.mutateAsync(editingPlan) : Promise.resolve())}
      >
        {editingPlan && (
          <PlanFields
            modules={modules}
            tiers={tiers}
            draft={editingPlan}
            prefix="ep"
            withActive
            onChange={(d) => setEditingPlan({ key: editingPlan.key, ...d })}
          />
        )}
      </FormDialog>
    </PageBody>
  );
}
