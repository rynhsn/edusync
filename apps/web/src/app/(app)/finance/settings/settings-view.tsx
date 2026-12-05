'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins, Pencil, Plus, Settings2, Tags, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { BackLink } from '@/components/back-link';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { FormDialog } from '@/components/form-dialog';
import { FieldError, TOUCH_INPUT, useFormValidation } from '@/components/form-field-error';
import { PageBody, PageHeader } from '@/components/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TabPanel, Tabs } from '@/components/ui/tabs';
import { EmptyPanel, MODULE_TONE, ToneBadge } from '@/components/ui-kit';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { withoutBlur } from '@/lib/area-rules';
import { errorKey } from '@/lib/errors';
import { formatRupiah } from '@/lib/money';
import { useSchoolLevels } from '@/lib/school-settings';
import { scopeBody, summarizeTargets } from '../fee-scope';
import { digitsOnly, KIND_HINT_KEY, KIND_KEY, KINDS, type Kind, useFinanceYear, YearSelect } from '../shared';
import { ListSkeleton, Money, RowMenu, SectionCard } from '../ui';
import { AutoBillingCard } from './auto-billing-card';
import { BankAccountsCard } from './bank-accounts-card';
import { DiscountsCard } from './discounts-card';
import { FeeScopePicker, type ScopeValue } from './fee-scope-picker';
import { LateFeeCard } from './late-fee-card';
import { PaymentMethodsCard } from './payment-methods-card';
import {
  FEE_TYPE_ORDER,
  type FeeTypeField,
  PLAN_ORDER,
  type PlanField,
  validateFeeType,
  validatePlan,
} from './settings-validation';

interface FeeDraft extends ScopeValue {
  id: string | null;
  name: string;
  kind: Kind;
  active: boolean;
}
const EMPTY_FEE: FeeDraft = {
  id: null,
  name: '',
  kind: 'monthly',
  active: true,
  scope: 'all',
  classIds: [],
  students: [],
};

interface PlanDraft {
  feeTypeId: string;
  level: string;
  amount: string;
  /** Mengubah tarif yang sudah ada: jenis biaya dan tingkat dikunci (kuncinya menentukan barisnya). */
  editing: boolean;
}
const EMPTY_PLAN: PlanDraft = { feeTypeId: '', level: '', amount: '', editing: false };

/** Pengaturan keuangan: jenis biaya, dan tarif per tahun ajaran, jenis biaya, dan tingkat. */
export function FinanceSettingsView() {
  const t = useTranslations('finance');
  const tm = useTranslations('masterData');
  const te = useTranslations();
  const { school, can } = useSchool();
  const queryClient = useQueryClient();
  const header = { header: schoolHeader(school.schoolId) };
  const manage = can('finance:manage');
  const { years, yearId, setYear } = useFinanceYear();

  const [tab, setTab] = useState('fees');
  const [fee, setFee] = useState<FeeDraft>(EMPTY_FEE);
  const [plan, setPlan] = useState<PlanDraft>(EMPTY_PLAN);
  const [error, setError] = useState<string | null>(null);
  const [deletingFee, setDeletingFee] = useState<{ id: string; name: string } | null>(null);
  const [deletingPlan, setDeletingPlan] = useState<{ id: string; name: string } | null>(null);

  const feeTypes = useQuery({
    queryKey: ['finance', school.schoolId, 'fee-types'],
    enabled: manage,
    queryFn: async () => unwrap(await api.GET('/v1/finance/fee-types', { params: header })),
  });
  const plans = useQuery({
    queryKey: ['finance', school.schoolId, 'fee-plans', yearId],
    enabled: manage && !!yearId,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/finance/fee-plans', { params: { ...header, query: { academicYearId: yearId } } }),
      ),
  });
  const classes = useQuery({
    queryKey: ['classes', school.schoolId, yearId],
    enabled: can('class:read') && !!yearId,
    queryFn: async () =>
      unwrap(await api.GET('/v1/classes', { params: { ...header, query: { academicYearId: yearId } } })),
  });

  const feeList = feeTypes.data ?? [];
  const planList = plans.data ?? [];
  const feeName = (id: string) => feeList.find((f) => f.id === id)?.name ?? '-';
  // Tingkat dari daftar tingkat sekolah (Pengaturan sekolah) bila sudah diatur; selain itu dari kelas pada tahun
  // ajaran terpilih. Tingkat yang sudah punya tarif selalu ikut.
  const schoolLevels = useSchoolLevels().data ?? [];
  const levels =
    schoolLevels.length > 0
      ? [
          ...new Set([
            ...schoolLevels.map((l) => l.code),
            ...planList.flatMap((p) => (p.level ? [p.level] : [])),
          ]),
        ]
      : [
          ...new Set([
            ...(classes.data ?? []).map((c) => c.level),
            ...planList.flatMap((p) => (p.level ? [p.level] : [])),
          ]),
        ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['finance', school.schoolId] });

  const saveFee = useMutation({
    mutationFn: async (v: FeeDraft) => {
      const body = {
        name: v.name.trim(),
        kind: v.kind,
        active: v.active,
        ...scopeBody({ scope: v.scope, classIds: v.classIds, studentIds: v.students.map((s) => s.id) }),
      };
      if (v.id) {
        return unwrap(
          await api.PUT('/v1/finance/fee-types/{id}', { params: { ...header, path: { id: v.id } }, body }),
        );
      }
      return unwrap(await api.POST('/v1/finance/fee-types', { params: header, body }));
    },
    onSuccess: (_d, v) => {
      toast.success(v.id ? tm('saved') : tm('created'));
      refresh();
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  const removeFee = useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.DELETE('/v1/finance/fee-types/{id}', { params: { ...header, path: { id } } })),
    onSuccess: () => {
      toast.success(tm('deleted'));
      refresh();
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  const savePlan = useMutation({
    mutationFn: async (v: PlanDraft) =>
      unwrap(
        await api.PUT('/v1/finance/fee-plans', {
          params: header,
          body: {
            academicYearId: yearId,
            feeTypeId: v.feeTypeId,
            level: v.level || null,
            amount: Number(v.amount),
          },
        }),
      ),
    onSuccess: (_d, v) => {
      toast.success(v.editing ? tm('saved') : tm('created'));
      refresh();
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  const removePlan = useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.DELETE('/v1/finance/fee-plans/{id}', { params: { ...header, path: { id } } })),
    onSuccess: () => {
      toast.success(tm('deleted'));
      refresh();
    },
    onError: (e) => toast.error(te(errorKey(e))),
  });

  const feeValidation = useFormValidation<FeeTypeField>({
    errors: validateFeeType({
      name: fee.name,
      scope: fee.scope,
      classIds: fee.classIds,
      studentIds: fee.students.map((s) => s.id),
    }),
    order: FEE_TYPE_ORDER,
    idPrefix: 'fee',
  });
  const planValidation = useFormValidation<PlanField>({
    errors: validatePlan({ feeTypeId: plan.feeTypeId, amount: plan.amount }),
    order: PLAN_ORDER,
    idPrefix: 'plan',
  });

  /** Buka dialog ubah; nama siswa sasaran dimuat belakangan karena daftar jenis biaya hanya memuat id-nya. */
  const editFee = (f: NonNullable<typeof feeTypes.data>[number]) => {
    setError(null);
    setFee({
      id: f.id,
      name: f.name,
      kind: f.kind,
      active: f.active,
      scope: f.scope,
      classIds: f.classIds,
      students: f.studentIds.map((id) => ({ id, name: '…' })),
    });
    if (f.studentIds.length === 0) return;
    void (async () => {
      const found: Record<string, string> = {};
      for (let i = 0; i < f.studentIds.length; i += 20) {
        await Promise.all(
          f.studentIds.slice(i, i + 20).map(async (id) => {
            try {
              const s = unwrap(await api.GET('/v1/students/{id}', { params: { ...header, path: { id } } }));
              found[id] = s.name;
            } catch {
              // nama gagal dimuat: chip tetap tampil dengan penanda
            }
          }),
        );
      }
      setFee((cur) =>
        cur.id === f.id
          ? { ...cur, students: cur.students.map((s) => ({ id: s.id, name: found[s.id] ?? s.name })) }
          : cur,
      );
    })();
  };

  const feeFields = (
    <div className="grid items-start gap-4 sm:grid-cols-2">
      <div className="grid content-start gap-2 sm:col-span-2">
        <Label htmlFor={feeValidation.idOf('name')}>{tm('name')}</Label>
        <Input
          {...feeValidation.fieldProps('name')}
          className={TOUCH_INPUT}
          aria-required="true"
          maxLength={80}
          value={fee.name}
          onChange={(e) => setFee({ ...fee, name: e.target.value })}
        />
        <FieldError id={feeValidation.idOf('name')} issue={feeValidation.issue('name')} />
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="fee-kind">{t('kind')}</Label>
        <SelectField
          id="fee-kind"
          value={fee.kind}
          onChange={(e) => setFee({ ...fee, kind: e.target.value as Kind })}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {t(KIND_KEY[k])}
            </option>
          ))}
        </SelectField>
        <p className="text-muted-foreground text-xs">{t(KIND_HINT_KEY[fee.kind])}</p>
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="fee-active">{t('status')}</Label>
        <SelectField
          id="fee-active"
          value={fee.active ? 'active' : 'inactive'}
          onChange={(e) => setFee({ ...fee, active: e.target.value === 'active' })}
        >
          <option value="active">{t('active')}</option>
          <option value="inactive">{t('inactive')}</option>
        </SelectField>
      </div>
      <FeeScopePicker
        value={fee}
        onChange={(v) => setFee({ ...fee, ...v })}
        classes={(classes.data ?? []).map((c) => ({ id: c.id, name: c.name }))}
        scopeProps={{
          'aria-invalid': feeValidation.issue('scope') !== undefined,
          'aria-describedby': feeValidation.issue('scope')
            ? `${feeValidation.idOf('scope')}-error`
            : undefined,
        }}
        error={<FieldError id={feeValidation.idOf('scope')} issue={feeValidation.issue('scope')} />}
      />
      <div className="bg-muted/40 text-muted-foreground rounded-xl border p-3 text-xs sm:col-span-2">
        <p className="text-foreground font-medium">{t('feeScopeExamplesTitle')}</p>
        <ul className="mt-1 list-disc pl-4">
          <li>{t('feeScopeExampleClass')}</li>
          <li>{t('feeScopeExampleStudent')}</li>
        </ul>
      </div>
    </div>
  );

  const planFields = (
    <div className="grid items-start gap-4 sm:grid-cols-2">
      <div className="grid content-start gap-2">
        <Label htmlFor={planValidation.idOf('feeTypeId')}>{t('feeType')}</Label>
        <SelectField
          {...withoutBlur(planValidation.fieldProps('feeTypeId'))}
          disabled={plan.editing}
          value={plan.feeTypeId}
          placeholder={t('chooseFeeType')}
          onChange={(e) => {
            setPlan({ ...plan, feeTypeId: e.target.value });
            planValidation.touch('feeTypeId');
          }}
        >
          {feeList.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </SelectField>
        <FieldError id={planValidation.idOf('feeTypeId')} issue={planValidation.issue('feeTypeId')} />
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="plan-level">{t('level')}</Label>
        <SelectField
          id="plan-level"
          disabled={plan.editing}
          value={plan.level}
          onChange={(e) => setPlan({ ...plan, level: e.target.value })}
        >
          <option value="">{t('allLevels')}</option>
          {levels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="grid content-start gap-2 sm:col-span-2">
        <Label htmlFor={planValidation.idOf('amount')}>{t('amountRupiah')}</Label>
        <Input
          {...planValidation.fieldProps('amount')}
          className={TOUCH_INPUT}
          aria-required="true"
          inputMode="numeric"
          autoComplete="off"
          value={plan.amount}
          onChange={(e) => setPlan({ ...plan, amount: digitsOnly(e.target.value) })}
        />
        <FieldError id={planValidation.idOf('amount')} issue={planValidation.issue('amount')} />
        {plan.amount && <p className="text-muted-foreground text-xs">{formatRupiah(Number(plan.amount))}</p>}
      </div>
    </div>
  );

  type PlanRow = NonNullable<typeof plans.data>[number];
  const planMenu = (p: PlanRow) => (
    <RowMenu
      label={t('rowActions')}
      items={[
        {
          key: 'edit',
          label: tm('edit'),
          icon: Pencil,
          onClick: () => {
            setError(null);
            setPlan({
              feeTypeId: p.feeTypeId,
              level: p.level ?? '',
              amount: String(p.amount),
              editing: true,
            });
          },
        },
        {
          key: 'delete',
          label: tm('delete'),
          icon: Trash2,
          destructive: true,
          onClick: () =>
            setDeletingPlan({
              id: p.id,
              name: `${feeName(p.feeTypeId)} · ${p.level ?? t('allLevels')}`,
            }),
        },
      ]}
    />
  );

  return (
    <PageBody>
      <PageHeader
        icon={Settings2}
        tone={MODULE_TONE.finance}
        title={t('settingsTitle')}
        description={t('settingsSubtitle')}
        actions={<BackLink href="/finance" />}
      />

      {!manage && (
        <Alert variant="destructive">
          <AlertDescription>{te('errors.forbidden')}</AlertDescription>
        </Alert>
      )}

      {manage && (
        <>
          <Tabs
            idPrefix="fin-set"
            label={t('tabsLabel')}
            value={tab}
            onValueChange={setTab}
            tabs={[
              { id: 'fees', label: t('tabFees') },
              { id: 'discounts', label: t('tabDiscounts') },
              { id: 'billing', label: t('tabBilling') },
              { id: 'payments', label: t('tabPayments') },
            ]}
          />
          <TabPanel id="fees" value={tab} idPrefix="fin-set" className="grid gap-6">
            <SectionCard
              icon={Tags}
              tone="amber"
              title={t('feeTypes')}
              description={t('feeTypesHint')}
              actions={
                <FormDialog
                  trigger={
                    <Button>
                      <Plus className="size-4" /> {t('addFeeType')}
                    </Button>
                  }
                  title={t('addFeeType')}
                  submitLabel={tm('add')}
                  size="wide"
                  validation={feeValidation}
                  error={error}
                  onOpenChange={() => {
                    setFee(EMPTY_FEE);
                    setError(null);
                  }}
                  onSubmit={() => saveFee.mutateAsync(fee)}
                >
                  {feeFields}
                </FormDialog>
              }
            >
              {feeTypes.isPending && <ListSkeleton rows={3} />}
              {feeTypes.isError && (
                <Alert variant="destructive">
                  <AlertDescription>{te(errorKey(feeTypes.error))}</AlertDescription>
                </Alert>
              )}
              {feeTypes.data?.length === 0 && (
                <EmptyPanel icon={Tags} tone="amber" title={t('noFeeTypes')} body={t('noFeeTypesHint')} />
              )}
              {feeList.length > 0 && (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {feeList.map((f) => (
                    <li
                      key={f.id}
                      className={`bg-background flex items-start gap-3 rounded-xl border p-3 ${f.active ? '' : 'opacity-70'}`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{f.name}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <ToneBadge tone="sky" dot={false}>
                            {t(KIND_KEY[f.kind])}
                          </ToneBadge>
                          <ToneBadge tone={f.active ? 'emerald' : 'slate'}>
                            {f.active ? t('active') : t('inactive')}
                          </ToneBadge>
                          <ToneBadge tone={f.scope === 'all' ? 'slate' : 'violet'} dot={false}>
                            {t(
                              f.scope === 'all'
                                ? 'feeScopeAll'
                                : f.scope === 'class'
                                  ? 'feeScopeClass'
                                  : 'feeScopeStudent',
                            )}
                          </ToneBadge>
                        </div>
                        {f.scope !== 'all' && f.targetCount > 0 && (
                          <p className="text-muted-foreground mt-1.5 text-xs">
                            {summarizeTargets(f.targetNames, f.targetCount).shown.join(', ')}
                            {summarizeTargets(f.targetNames, f.targetCount).more > 0 &&
                              ` ${t('feeScopeMore', { count: summarizeTargets(f.targetNames, f.targetCount).more })}`}
                          </p>
                        )}
                      </div>
                      <RowMenu
                        label={t('rowActions')}
                        items={[
                          {
                            key: 'edit',
                            label: tm('edit'),
                            icon: Pencil,
                            onClick: () => editFee(f),
                          },
                          {
                            key: 'delete',
                            label: tm('delete'),
                            icon: Trash2,
                            destructive: true,
                            onClick: () => setDeletingFee({ id: f.id, name: f.name }),
                          },
                        ]}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              icon={Coins}
              tone="emerald"
              title={t('plans')}
              description={t('plansHint')}
              actions={
                <>
                  <YearSelect className="sm:w-44" years={years} yearId={yearId} onChange={setYear} />
                  <FormDialog
                    trigger={
                      <Button disabled={feeList.length === 0 || !yearId}>
                        <Plus className="size-4" /> {t('addPlan')}
                      </Button>
                    }
                    title={t('addPlan')}
                    submitLabel={tm('add')}
                    error={error}
                    validation={planValidation}
                    onOpenChange={() => {
                      setPlan(EMPTY_PLAN);
                      setError(null);
                    }}
                    onSubmit={() => savePlan.mutateAsync(plan)}
                  >
                    {planFields}
                  </FormDialog>
                </>
              }
            >
              {plans.isPending && <ListSkeleton rows={3} />}
              {plans.isError && (
                <Alert variant="destructive">
                  <AlertDescription>{te(errorKey(plans.error))}</AlertDescription>
                </Alert>
              )}
              {plans.data?.length === 0 && (
                <EmptyState
                  icon={Coins}
                  tone="emerald"
                  title={t('noPlans')}
                  body={t('noPlansHint')}
                  first={te('emptyState.pages.plans')}
                  canAct={manage}
                />
              )}
              {planList.length > 0 && (
                <>
                  <div className="hidden overflow-hidden rounded-xl border md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('feeType')}</TableHead>
                          <TableHead>{t('level')}</TableHead>
                          <TableHead className="text-right">{t('amount')}</TableHead>
                          <TableHead className="w-10">
                            <span className="sr-only">{t('rowActions')}</span>
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {planList.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">{feeName(p.feeTypeId)}</TableCell>
                            <TableCell>
                              <ToneBadge tone={p.level ? 'violet' : 'slate'} dot={false}>
                                {p.level ?? t('allLevels')}
                              </ToneBadge>
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              <Money value={p.amount} />
                            </TableCell>
                            <TableCell className="text-right">{planMenu(p)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <ul className="grid content-start gap-2 md:hidden">
                    {planList.map((p) => (
                      <li key={p.id} className="bg-background flex items-center gap-3 rounded-xl border p-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{feeName(p.feeTypeId)}</p>
                          <ToneBadge tone={p.level ? 'violet' : 'slate'} dot={false} className="mt-1">
                            {p.level ?? t('allLevels')}
                          </ToneBadge>
                        </div>
                        <Money value={p.amount} className="font-semibold" />
                        {planMenu(p)}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </SectionCard>
          </TabPanel>

          <TabPanel id="discounts" value={tab} idPrefix="fin-set" className="grid gap-6">
            <DiscountsCard
              feeTypes={feeList.map((f) => ({ id: f.id, name: f.name }))}
              classes={(classes.data ?? []).map((c) => ({ id: c.id, name: c.name }))}
            />
          </TabPanel>

          <TabPanel id="billing" value={tab} idPrefix="fin-set" className="grid gap-6">
            <AutoBillingCard
              feeTypes={feeList.map((f) => ({ id: f.id, name: f.name, kind: f.kind, active: f.active }))}
              classes={(classes.data ?? []).map((c) => ({ id: c.id, name: c.name }))}
            />

            <LateFeeCard feeTypes={feeList.map((f) => ({ id: f.id, name: f.name, active: f.active }))} />
          </TabPanel>

          <TabPanel id="payments" value={tab} idPrefix="fin-set" className="grid gap-6">
            <PaymentMethodsCard />

            <BankAccountsCard />
          </TabPanel>
        </>
      )}

      <FormDialog
        open={!!fee.id}
        title={t('editFeeType')}
        submitLabel={tm('save')}
        size="wide"
        validation={feeValidation}
        error={error}
        onOpenChange={(o) => !o && setFee(EMPTY_FEE)}
        onSubmit={() => saveFee.mutateAsync(fee)}
      >
        {feeFields}
      </FormDialog>

      <FormDialog
        open={plan.editing}
        title={t('editPlan')}
        submitLabel={tm('save')}
        error={error}
        validation={planValidation}
        onOpenChange={(o) => !o && setPlan(EMPTY_PLAN)}
        onSubmit={() => savePlan.mutateAsync(plan)}
      >
        {planFields}
      </FormDialog>

      <ConfirmDialog
        open={!!deletingFee}
        destructive
        title={`${tm('delete')} · ${deletingFee?.name ?? ''}`}
        confirmLabel={tm('delete')}
        pending={removeFee.isPending}
        onOpenChange={(o) => !o && setDeletingFee(null)}
        onConfirm={() => (deletingFee ? removeFee.mutateAsync(deletingFee.id) : Promise.resolve())}
      />

      <ConfirmDialog
        open={!!deletingPlan}
        destructive
        title={`${tm('delete')} · ${deletingPlan?.name ?? ''}`}
        confirmLabel={tm('delete')}
        pending={removePlan.isPending}
        onOpenChange={(o) => !o && setDeletingPlan(null)}
        onConfirm={() => (deletingPlan ? removePlan.mutateAsync(deletingPlan.id) : Promise.resolve())}
      />
    </PageBody>
  );
}
