'use client';

import {
  type CatalogItem,
  formatFactor,
  NPSN_LENGTH,
  QuoteError,
  quoteUnits,
  slugify,
  withRequirements,
} from '@edusync/contracts';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BundleCards, type BundleOption, useLineLabel } from '@/components/bundle-cards';
import { EducationProfileSelect } from '@/components/education-profile-select';
import { PasswordInput } from '@/components/password-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, api, unwrap } from '@/lib/api';
import { authClient } from '@/lib/auth-client';
import { applyBundle, keepBundle, sellablePresets } from '@/lib/bundle-logic';
import { errorKey } from '@/lib/errors';
import { parseRegisterQuery } from '@/lib/marketing-pricing';
import { checkPasswords } from '@/lib/password';
import { useConfig } from '@/lib/site';
import { cn } from '@/lib/utils';
import { SlugField, type SlugStatus } from './slug-field';

interface Unit {
  id: string;
  name: string;
  slug: string;
  slugTouched: boolean;
  npsn: string;
  educationProfile: string;
  modules: string[];
  tier: string;
  /** Paket (bundle) terpilih; null = harga per modul. */
  preset: string | null;
}

const newUnit = (): Unit => ({
  id: crypto.randomUUID(),
  name: '',
  slug: '',
  slugTouched: false,
  npsn: '',
  educationProfile: '',
  modules: [],
  tier: 't300',
  preset: null,
});

export function RegisterForm() {
  const t = useTranslations('register');
  const tm = useTranslations('modules');
  const tt = useTranslations('tiers');
  const te = useTranslations();
  const locale = useLocale();

  const [foundationName, setFoundationName] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [units, setUnits] = useState<Unit[]>([newUnit()]);
  const [slugStatus, setSlugStatus] = useState<Record<string, SlugStatus>>({});
  const [account, setAccount] = useState({ name: '', email: '', password: '', confirm: '' });
  const [touched, setTouched] = useState({ password: false });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // NPSN yang ditolak server (409 npsn_taken); galat inline hilang begitu isiannya diubah.
  const [npsnTaken, setNpsnTaken] = useState<string[]>([]);
  // Kupon: hasil pratinjau dari server (hanya untuk pengguna yang sudah masuk); server tetap menghitung ulang saat kirim.
  const [couponCode, setCouponCode] = useState('');
  const [couponInfo, setCouponInfo] = useState<{ code: string; subtotal: number; discount: number } | null>(
    null,
  );
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);

  const catalog = useQuery({
    queryKey: ['catalog'],
    queryFn: async () => unwrap(await api.GET('/v1/catalog')),
  });

  const config = useConfig();

  // 401 berarti belum masuk, bukan kesalahan: form akan membuatkan akun.
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await api.GET('/v1/me');
      return res.response.status === 401 ? null : unwrap(res);
    },
  });
  const signedIn = me.data?.user;

  const items: CatalogItem[] = useMemo(
    () => (catalog.data?.items ?? []).map((i, sort) => ({ ...i, sort })),
    [catalog.data],
  );
  const modules = items.filter((i) => i.kind === 'module');
  const tiers = items.filter((i) => i.kind === 'tier');
  const bundles: BundleOption[] = useMemo(
    () =>
      sellablePresets(catalog.data?.plans ?? []).map(({ key, name, description, modules, priceMonthly }) => ({
        key,
        name,
        description,
        modules,
        priceMonthly,
      })),
    [catalog.data],
  );

  const money = useMemo(
    () =>
      new Intl.NumberFormat(locale === 'su' ? 'id' : locale, {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }),
    [locale],
  );
  const moduleName = (key: string, fallback: string) => (tm.has(key as never) ? tm(key as never) : fallback);
  const tierName = (key: string, fallback: string) => (tt.has(key as never) ? tt(key as never) : fallback);

  const yearlyMonths = catalog.data?.yearlyMonths;
  const quote = useMemo(() => {
    if (items.length === 0) return null;
    try {
      return quoteUnits(
        items,
        units.map((u) => ({ name: u.name || '…', modules: u.modules, tier: u.tier, preset: u.preset })),
        period,
        { ...(yearlyMonths ? { yearlyMonths } : {}), presets: bundles },
      );
    } catch (e) {
      if (e instanceof QuoteError) return null;
      throw e;
    }
  }, [items, units, period, yearlyMonths, bundles]);

  // Pratinjau hanya berlaku bila jumlahnya masih sama dengan yang dihitung server; selain itu perlu dicek ulang.
  const coupon = couponInfo && quote && couponInfo.subtotal === quote.total ? couponInfo : null;
  const payable = quote ? quote.total - (coupon?.discount ?? 0) : null;

  async function checkCoupon() {
    if (!quote || !couponCode.trim()) return;
    setCouponChecking(true);
    setCouponError(null);
    setCouponInfo(null);
    try {
      const res = unwrap(
        await api.POST('/v1/coupons/validate', {
          body: {
            code: couponCode.trim(),
            scope: 'registration',
            subtotal: quote.total,
            tiers: [...new Set(units.map((u) => u.tier))],
          },
        }),
      );
      setCouponInfo({ code: res.code, subtotal: quote.total, discount: res.discount ?? 0 });
    } catch (e) {
      setCouponError(te(errorKey(e)));
    } finally {
      setCouponChecking(false);
    }
  }

  const lineLabel = useLineLabel(
    tiers.map((x) => x.key),
    (key) => moduleName(key, items.find((i) => i.key === key)?.name ?? key),
  );
  /** Ubah modul sebuah unit; paket gugur bila salah satu modul isinya dilepas. */
  const setModules = (id: string, preset: string | null, next: string[]) =>
    update(id, { modules: next, preset: keepBundle(next, preset, bundles, items) });

  const update = (id: string, patch: Partial<Unit>) =>
    setUnits((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)));

  // Pilihan dari halaman harga (?preset=&tier=&modules=&period=) mengisi unit pertama sekali saja.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || items.length === 0) return;
    prefilled.current = true;
    const pre = parseRegisterQuery(window.location.search, items, bundles);
    if (pre.period) setPeriod(pre.period);
    setUnits((list) =>
      list.map((u, i) =>
        i === 0
          ? {
              ...u,
              modules: pre.modules.length > 0 ? pre.modules : u.modules,
              preset: pre.preset,
              tier: pre.tier ?? u.tier,
            }
          : u,
      ),
    );
  }, [items, bundles]);

  const setStatusFor = useCallback(
    (id: string, status: SlugStatus) => setSlugStatus((s) => (s[id] === status ? s : { ...s, [id]: status })),
    [],
  );

  const slugsOk =
    units.every((u) => slugStatus[`${u.id}-slug`] === 'available') &&
    new Set(units.map((u) => u.slug)).size === units.length;
  // Galat NPSN per unit: format (bukan 8 angka), kembar dalam satu pendaftaran, atau ditolak server.
  const npsnError = (u: Unit): string | null => {
    if (u.npsn.length > 0 && u.npsn.length !== NPSN_LENGTH) return t('npsnInvalid');
    if (u.npsn.length === NPSN_LENGTH && units.filter((x) => x.npsn === u.npsn).length > 1) {
      return t('npsnDuplicate');
    }
    if (npsnTaken.includes(u.npsn)) return te('errors.npsn_taken');
    return null;
  };
  const profilesOk = units.every((u) => u.educationProfile !== '');
  const npsnOk = units.every((u) => u.npsn.length === NPSN_LENGTH && npsnError(u) === null);
  const passwordCheck = checkPasswords(account.password, account.confirm);
  // Kesalahan panjang baru ditampilkan setelah kolom ditinggalkan, supaya tidak muncul saat masih mengetik.
  const showShort = passwordCheck.tooShort && touched.password;
  const accountOk = signedIn || (account.name.trim().length >= 2 && account.email && passwordCheck.ok);
  const canSubmit =
    !pending &&
    quote &&
    slugsOk &&
    npsnOk &&
    profilesOk &&
    accountOk &&
    foundationName.trim().length >= 3 &&
    units.every((u) => u.name.trim().length >= 3);

  // Tombol nonaktif tanpa penjelasan membingungkan: sebutkan persis apa yang masih kurang.
  const missing: string[] = [];
  if (!signedIn) {
    if (account.name.trim().length < 2) missing.push(t('missingName'));
    if (!account.email) missing.push(t('missingEmail'));
    if (!passwordCheck.ok) missing.push(t('missingPassword'));
  }
  if (foundationName.trim().length < 3) missing.push(t('missingFoundation'));
  units.forEach((u, i) => {
    if (u.name.trim().length < 3) missing.push(t('missingUnitName', { n: i + 1 }));
    const duplicate = units.filter((x) => x.slug === u.slug).length > 1;
    if (slugStatus[`${u.id}-slug`] !== 'available' || duplicate) missing.push(t('missingSlug', { n: i + 1 }));
    if (u.npsn.length !== NPSN_LENGTH || npsnError(u) !== null) missing.push(t('missingNpsn', { n: i + 1 }));
    if (u.educationProfile === '') missing.push(t('missingEducationProfile', { n: i + 1 }));
  });

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      if (!signedIn) {
        const res = await authClient.signUp.email({
          name: account.name.trim(),
          email: account.email.trim(),
          password: account.password,
        });
        if (res.error) {
          const code = res.error.code ?? '';
          setError(
            code.includes('EXISTS')
              ? t('emailTaken')
              : code.includes('PASSWORD')
                ? t('weakPassword')
                : te('errors.unknown'),
          );
          return;
        }
      }
      const created = unwrap(
        await api.POST('/v1/registrations', {
          body: {
            foundationName: foundationName.trim(),
            period,
            units: units.map((u) => ({
              name: u.name.trim(),
              slug: u.slug,
              npsn: u.npsn,
              educationProfile: u.educationProfile,
              modules: u.modules,
              tier: u.tier,
              ...(u.preset ? { preset: u.preset } : {}),
            })),
            ...(couponCode.trim() ? { couponCode: couponCode.trim() } : {}),
          },
        }),
      );
      try {
        sessionStorage.removeItem('edusync.payReturn');
        sessionStorage.setItem('edusync.pendingRegistration', created.registrationId);
      } catch {
        // Tanpa penyimpanan sesi, halaman status tetap bisa dibuka lewat tautan dari penyedia pembayaran.
      }
      // Tagihan 0 (kupon 100%): sekolah sudah aktif, langsung ke halaman status tanpa pembayaran.
      window.location.assign(created.paymentUrl ?? `/register/status/${created.registrationId}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'npsn_taken') {
        // Server tidak menyebut unit mana; tandai semua NPSN yang dikirim, dan pesan tampil di bawah isiannya.
        setNpsnTaken(units.map((u) => u.npsn));
        setError(null);
        return;
      }
      setError(te(errorKey(e)));
      if (!(e instanceof ApiError)) setError(te('errors.unknown'));
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto grid w-full max-w-6xl gap-8 p-4 pb-16 lg:grid-cols-[1fr_22rem]"
    >
      <div className="grid gap-6">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance">{t('title')}</h1>
          <p className="text-muted-foreground mt-2 max-w-prose text-sm">{t('subtitle')}</p>
        </div>

        {error && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{t('account')}</CardTitle>
          </CardHeader>
          <CardContent>
            {me.isPending ? (
              <Skeleton className="h-10 w-full" />
            ) : signedIn ? (
              <p className="text-sm">{t('signedInAs', { email: signedIn.email })}</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid content-start gap-2">
                  <Label htmlFor="name">{t('name')}</Label>
                  <Input
                    id="name"
                    autoComplete="name"
                    value={account.name}
                    onChange={(e) => setAccount({ ...account, name: e.target.value })}
                    required
                  />
                </div>
                <div className="grid content-start gap-2">
                  <Label htmlFor="email">{t('email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={account.email}
                    onChange={(e) => setAccount({ ...account, email: e.target.value })}
                    required
                  />
                </div>
                <div className="grid content-start gap-2">
                  <Label htmlFor="password">{t('password')}</Label>
                  <PasswordInput
                    id="password"
                    autoComplete="new-password"
                    value={account.password}
                    onChange={(e) => setAccount({ ...account, password: e.target.value })}
                    onBlur={() => setTouched((s) => ({ ...s, password: true }))}
                    aria-invalid={showShort}
                    aria-describedby="password-hint"
                    required
                  />
                  <p
                    id="password-hint"
                    aria-live="polite"
                    className={cn('text-xs', showShort ? 'text-destructive' : 'text-muted-foreground')}
                  >
                    {showShort ? t('weakPassword') : t('passwordHint')}
                  </p>
                </div>
                <div className="grid content-start gap-2">
                  <Label htmlFor="passwordConfirm">{t('passwordConfirm')}</Label>
                  <PasswordInput
                    id="passwordConfirm"
                    autoComplete="new-password"
                    value={account.confirm}
                    onChange={(e) => setAccount({ ...account, confirm: e.target.value })}
                    aria-invalid={passwordCheck.mismatch}
                    aria-describedby="password-confirm-hint"
                    required
                  />
                  <p
                    id="password-confirm-hint"
                    aria-live="polite"
                    className="text-destructive min-h-4 text-xs"
                  >
                    {passwordCheck.mismatch ? t('passwordMismatch') : ''}
                  </p>
                </div>
                <p className="text-muted-foreground text-sm sm:col-span-2">
                  {t('haveAccount')}{' '}
                  <Link href="/login" className="text-primary font-medium underline-offset-4 hover:underline">
                    {t('signIn')}
                  </Link>
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('foundation')}</CardTitle>
            <CardDescription>{t('foundationHelp')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid content-start gap-2">
              <Label htmlFor="foundationName">{t('foundationName')}</Label>
              <Input
                id="foundationName"
                value={foundationName}
                onChange={(e) => setFoundationName(e.target.value)}
                aria-invalid={foundationName.trim().length > 0 && foundationName.trim().length < 3}
                required
                minLength={3}
              />
              {foundationName.trim().length > 0 && foundationName.trim().length < 3 && (
                <p className="text-destructive text-xs">{t('nameTooShort')}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <h2 className="font-heading text-xl font-semibold">{t('units')}</h2>
          {catalog.isPending && <Skeleton className="h-64 w-full" />}
          {catalog.isError && (
            <Alert variant="destructive">
              <AlertDescription>{te(errorKey(catalog.error))}</AlertDescription>
            </Alert>
          )}
          {catalog.data &&
            units.map((unit, index) => {
              const extra = withRequirements(unit.modules, items).filter((m) => !unit.modules.includes(m));
              return (
                <Card key={unit.id}>
                  <CardHeader className="flex-row items-center justify-between">
                    <CardTitle>{t('unit', { n: index + 1 })}</CardTitle>
                    {units.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setUnits((l) => l.filter((u) => u.id !== unit.id))}
                      >
                        <Trash2 className="size-4" /> {t('removeUnit')}
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="grid gap-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="grid content-start gap-2">
                        <Label htmlFor={`${unit.id}-name`}>{t('unitName')}</Label>
                        <Input
                          id={`${unit.id}-name`}
                          value={unit.name}
                          onChange={(e) =>
                            update(unit.id, {
                              name: e.target.value,
                              ...(unit.slugTouched ? {} : { slug: slugify(e.target.value) }),
                            })
                          }
                          aria-invalid={unit.name.trim().length > 0 && unit.name.trim().length < 3}
                          required
                          minLength={3}
                        />
                        {unit.name.trim().length > 0 && unit.name.trim().length < 3 && (
                          <p className="text-destructive text-xs">{t('nameTooShort')}</p>
                        )}
                      </div>
                      <SlugField
                        id={`${unit.id}-slug`}
                        value={unit.slug}
                        onChange={(value) => update(unit.id, { slug: value, slugTouched: true })}
                        status={slugStatus[`${unit.id}-slug`]}
                        onStatus={setStatusFor}
                        baseDomain={config.data?.baseDomain}
                      />
                      <div className="grid content-start gap-2">
                        <Label htmlFor={`${unit.id}-npsn`}>{t('npsn')}</Label>
                        <Input
                          id={`${unit.id}-npsn`}
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={NPSN_LENGTH}
                          value={unit.npsn}
                          onChange={(e) =>
                            update(unit.id, { npsn: e.target.value.replace(/\D/g, '').slice(0, NPSN_LENGTH) })
                          }
                          aria-invalid={npsnError(unit) !== null}
                          aria-describedby={`${unit.id}-npsn-hint`}
                          required
                        />
                        <p
                          id={`${unit.id}-npsn-hint`}
                          aria-live="polite"
                          className={cn(
                            'text-xs',
                            npsnError(unit) ? 'text-destructive' : 'text-muted-foreground',
                          )}
                        >
                          {npsnError(unit) ?? t('npsnHint')}
                        </p>
                      </div>
                      <div className="grid content-start gap-2">
                        <Label htmlFor={`${unit.id}-profile`}>{t('educationProfile')}</Label>
                        <EducationProfileSelect
                          id={`${unit.id}-profile`}
                          value={unit.educationProfile}
                          onChange={(key) => update(unit.id, { educationProfile: key })}
                          describedBy={`${unit.id}-profile-hint`}
                        />
                        <p id={`${unit.id}-profile-hint`} className="text-muted-foreground text-xs">
                          {t('educationProfileHint')}
                        </p>
                      </div>
                    </div>

                    <BundleCards
                      idPrefix={unit.id}
                      bundles={bundles}
                      items={items}
                      selected={unit.preset}
                      money={(n) => money.format(n)}
                      moduleName={(key) => moduleName(key, items.find((i) => i.key === key)?.name ?? key)}
                      onSelect={(key) => {
                        const picked = bundles.find((b) => b.key === key);
                        update(unit.id, {
                          preset: picked ? picked.key : null,
                          modules: picked ? applyBundle(unit.modules, picked, items) : unit.modules,
                        });
                      }}
                    />

                    <fieldset className="grid content-start gap-2">
                      <legend className="text-sm font-medium">{t('modulesTitle')}</legend>
                      <p className="text-muted-foreground text-xs">{t('modulesNote')}</p>
                      <div className="mt-1 grid gap-2 sm:grid-cols-2">
                        {modules.map((m) => {
                          const checked = unit.modules.includes(m.key) || extra.includes(m.key);
                          return (
                            <label
                              key={m.key}
                              htmlFor={`mod-${unit.id}-${m.key}`}
                              className={cn(
                                'flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors',
                                checked ? 'border-primary/50 bg-accent/50' : 'hover:bg-muted/50',
                              )}
                            >
                              <Checkbox
                                id={`mod-${unit.id}-${m.key}`}
                                checked={checked}
                                disabled={extra.includes(m.key)}
                                onCheckedChange={(next) =>
                                  setModules(
                                    unit.id,
                                    unit.preset,
                                    next ? [...unit.modules, m.key] : unit.modules.filter((x) => x !== m.key),
                                  )
                                }
                              />
                              <span className="flex-1">{moduleName(m.key, m.name)}</span>
                              <span className="text-muted-foreground text-xs tabular-nums">
                                +{money.format(m.priceMonthly)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      {extra.length > 0 && (
                        <p className="text-muted-foreground text-xs">
                          {t('alsoIncluded', { modules: extra.map((k) => moduleName(k, k)).join(', ') })}
                        </p>
                      )}
                    </fieldset>

                    <div className="grid content-start gap-2 sm:max-w-xs">
                      <Label htmlFor={`${unit.id}-tier`}>{t('tier')}</Label>
                      <SelectField
                        id={`${unit.id}-tier`}
                        value={unit.tier}
                        onChange={(e) => update(unit.id, { tier: e.target.value })}
                      >
                        {tiers.map((tier) => (
                          <option key={tier.key} value={tier.key}>
                            {tierName(tier.key, tier.name)}
                            {(tier.priceFactor ?? 1) !== 1
                              ? ` (×${formatFactor(tier.priceFactor ?? 1)})`
                              : ''}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          {catalog.data && units.length < 10 && (
            <Button
              type="button"
              variant="outline"
              className="justify-self-start"
              onClick={() => setUnits((l) => [...l, newUnit()])}
            >
              <Plus className="size-4" /> {t('addUnit')}
            </Button>
          )}
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>{t('summary')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5">
            <fieldset className="grid content-start gap-2">
              <legend className="text-sm font-medium">{t('period')}</legend>
              <div className="grid grid-cols-2 gap-2">
                {(['monthly', 'yearly'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={period === p}
                    onClick={() => setPeriod(p)}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-sm transition-colors',
                      period === p
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'hover:bg-muted/50',
                    )}
                  >
                    {t(p)}
                  </button>
                ))}
              </div>
              {period === 'yearly' && (catalog.data?.yearlyMonths ?? 10) < 12 && (
                <p className="text-primary text-xs font-medium">
                  {t('yearlyNote', {
                    months: catalog.data?.yearlyMonths ?? 10,
                    saved: 12 - (catalog.data?.yearlyMonths ?? 10),
                  })}
                </p>
              )}
            </fieldset>

            <ul className="grid content-start gap-2 text-sm">
              {quote?.lines.map((line) => (
                <li key={line.key} className="flex justify-between gap-3">
                  <span className="text-muted-foreground">{lineLabel(line)}</span>
                  <span className="tabular-nums">{money.format(line.amount)}</span>
                </li>
              ))}
            </ul>

            <div className="grid gap-2 border-t pt-4">
              <Label htmlFor="coupon">{t('couponLabel')}</Label>
              <div className="flex gap-2">
                <Input
                  id="coupon"
                  autoComplete="off"
                  maxLength={40}
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value.toUpperCase());
                    setCouponInfo(null);
                    setCouponError(null);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={!signedIn || !quote || !couponCode.trim() || couponChecking}
                  onClick={checkCoupon}
                >
                  {couponChecking ? t('couponChecking') : t('couponApply')}
                </Button>
              </div>
              {!signedIn && <p className="text-muted-foreground text-xs">{t('couponSignInHint')}</p>}
              {couponError && (
                <p role="alert" className="text-destructive text-xs">
                  {couponError}
                </p>
              )}
              {coupon && (
                <p role="status" className="text-primary text-xs font-medium">
                  {t('couponApplied', { code: coupon.code })}
                </p>
              )}
            </div>
            {coupon && (
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{t('couponDiscount')}</span>
                <span className="tabular-nums">−{money.format(coupon.discount)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t pt-4">
              <span className="font-medium">{t('total')}</span>
              <span className="font-heading text-2xl font-semibold tabular-nums">
                {payable == null ? '–' : money.format(payable)}
              </span>
            </div>
            {payable === 0 && <p className="text-muted-foreground text-xs">{t('couponFreeNote')}</p>}

            {!pending && missing.length > 0 && (
              <div
                role="status"
                className="border-destructive/30 bg-destructive/5 grid gap-1 rounded-lg border p-3 text-xs"
              >
                <p className="text-destructive font-medium">{t('missingTitle')}</p>
                <ul className="text-muted-foreground list-disc pl-4">
                  {missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            <Button type="submit" size="lg" className="h-10" disabled={!canSubmit}>
              {pending ? t('submitting') : payable === 0 ? t('submitFree') : t('submit')}
            </Button>
            <p className="text-muted-foreground text-xs">{t('priceNote')}</p>
          </CardContent>
        </Card>
      </aside>
    </form>
  );
}
