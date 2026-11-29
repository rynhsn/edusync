import { DEFAULT_CATALOG, quoteUnits } from '@edusync/contracts';
import { inArray, outbox, platformStaff, sql, user } from '@edusync/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { pinDefaultCatalog } from './catalog-fixture';
import { loadEnv } from './env';
import { testNpsn } from './npsn-lib';

try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch {
  // CI mengisi variabel langsung.
}

const run = Math.random().toString(36).slice(2, 8);
const RUN = run.toUpperCase();
const password = 'kata-sandi-uji-12345';
const origin = 'http://localhost:3000';
const env = loadEnv({ ...process.env, NODE_ENV: 'test', PAYMENT_PROVIDER: 'dev', MIDTRANS_SERVER_KEY: '' });

let app: Awaited<ReturnType<typeof buildApp>>;
const userIds: string[] = [];
let admin = '';
let readOnly = '';
let outsider = '';
let restoreCatalog: (() => Promise<void>) | undefined;

const ids = (xs: string[]) =>
  sql.join(
    xs.map((x) => sql`${x}`),
    sql`, `,
  );

async function makeUser(label: string, staff?: 'admin' | 'read_only') {
  const email = `${label}-${run}@example.test`;
  const res = await app.auth.api.signUpEmail({ body: { name: label, email, password } });
  userIds.push(res.user.id);
  if (staff) await app.platformDb.insert(platformStaff).values({ userId: res.user.id, role: staff });
  const login = await app.inject({
    method: 'POST',
    url: '/api/auth/sign-in/email',
    headers: { origin, 'content-type': 'application/json' },
    payload: { email, password },
  });
  return login.cookies.map((c) => `${c.name}=${c.value}`).join('; ');
}

const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, cookie: string, payload?: object) =>
  app.inject({
    method,
    url,
    headers: { cookie, origin, ...(payload ? { 'content-type': 'application/json' } : {}) },
    ...(payload ? { payload } : {}),
  });

const unit = (label: string) => ({
  name: 'SMP Kupon',
  slug: `smp-${label}-${run}`,
  npsn: testNpsn(`smp-${label}-${run}`),
  educationProfile: 'smp',
  modules: ['attendance'],
  tier: 't300',
});
const subtotal = quoteUnits(DEFAULT_CATALOG, [unit('x')], 'monthly').total;

const register = (cookie: string, label: string, couponCode?: string) =>
  call('POST', '/v1/registrations', cookie, {
    foundationName: 'Yayasan Kupon',
    period: 'monthly',
    units: [unit(label)],
    ...(couponCode ? { couponCode } : {}),
  });

let seq = 0;
async function makeCoupon(over: Record<string, unknown> = {}) {
  const code = `UJI${++seq}${RUN}`;
  const res = await call('POST', '/v1/platform/coupons', admin, {
    code,
    kind: 'percent',
    value: 10,
    ...over,
  });
  expect(res.statusCode).toBe(201);
  return { code, id: res.json().id as string };
}
const usedCount = async (id: string) =>
  (await app.platformDb.execute<{ n: number }>(sql`select used_count as n from coupon where id = ${id}`))
    .rows[0]?.n;

beforeAll(async () => {
  app = await buildApp(env);
  await app.ready();
  admin = await makeUser('staf-admin-kupon', 'admin');
  readOnly = await makeUser('staf-baca-kupon', 'read_only');
  outsider = await makeUser('bukan-staf-kupon');
  restoreCatalog = await pinDefaultCatalog(app.platformDb);
});

afterAll(async () => {
  const db = app.platformDb;
  await restoreCatalog?.();
  const couponIds = sql`select id from coupon where code like ${`UJI%${RUN}`}`;
  await db.execute(sql`delete from coupon_redemption where coupon_id in (${couponIds})`);
  await db.execute(sql`delete from coupon where code like ${`UJI%${RUN}`}`);
  const foundationIds = (
    await db.execute<{ id: string }>(
      sql`select distinct foundation_id as id from school where slug like ${`%-${run}`}`,
    )
  ).rows.map((r) => r.id);
  const schoolIds = (
    await db.execute<{ id: string }>(sql`select id from school where slug like ${`%-${run}`}`)
  ).rows.map((r) => r.id);
  await db.delete(outbox).where(sql`${outbox.payload}->>'to' like ${`%-${run}@example.test`}`);
  const invoicesOf = sql`select i.id from invoice i left join registration r on r.id = i.registration_id where r.user_id in (${ids(userIds)})${
    foundationIds.length > 0 ? sql` or i.foundation_id in (${ids(foundationIds)})` : sql``
  }`;
  await db.execute(sql`delete from payment where invoice_id in (${invoicesOf})`);
  await db.execute(sql`delete from invoice where id in (${invoicesOf})`);
  for (const sid of schoolIds) {
    for (const table of ['entitlement', 'audit_log', 'member_role', 'role_permission', 'member', 'role']) {
      await db.execute(sql`delete from ${sql.identifier(table)} where school_id = ${sid}`);
    }
  }
  await db.execute(sql`delete from school where slug like ${`%-${run}`}`);
  if (foundationIds.length > 0) {
    await db.execute(sql`delete from subscription where foundation_id in (${ids(foundationIds)})`);
    await db.execute(
      sql`update registration set foundation_id = null where foundation_id in (${ids(foundationIds)})`,
    );
  }
  await db.execute(sql`delete from registration where user_id in (${ids(userIds)})`);
  if (foundationIds.length > 0) {
    await db.execute(sql`delete from foundation_owner where foundation_id in (${ids(foundationIds)})`);
    await db.execute(sql`delete from foundation where id in (${ids(foundationIds)})`);
  }
  await db.execute(sql`delete from audit_log where actor_id in (${ids(userIds)})`);
  await db.delete(platformStaff).where(inArray(platformStaff.userId, userIds));
  await db.delete(user).where(inArray(user.id, userIds));
  await app.close();
});

describe('CRUD kupon (staf platform)', () => {
  it('izin: anonim 401, bukan staf 403, read_only boleh melihat saja', async () => {
    expect((await app.inject('/v1/platform/coupons')).statusCode).toBe(401);
    expect((await call('GET', '/v1/platform/coupons', outsider)).statusCode).toBe(403);
    expect((await call('GET', '/v1/platform/coupons', readOnly)).statusCode).toBe(200);
    const post = await call('POST', '/v1/platform/coupons', readOnly, {
      code: `UJIRO${RUN}`,
      kind: 'percent',
      value: 5,
    });
    expect(post.statusCode).toBe(403);
  });

  it('buat, kode tak peduli huruf besar/kecil, duplikat 409, aturan salah 400, ubah, hapus', async () => {
    const code = `uji-crud-${run}`;
    const created = await call('POST', '/v1/platform/coupons', admin, {
      code,
      kind: 'percent',
      value: 20,
      maxDiscount: 50_000,
      quotaTotal: 5,
    });
    expect(created.statusCode).toBe(201);
    const c = created.json();
    expect(c.code).toBe(`UJI-CRUD-${RUN}`);
    expect(c.usedCount).toBe(0);

    const dup = await call('POST', '/v1/platform/coupons', admin, {
      code: code.toUpperCase(),
      kind: 'fixed',
      value: 1000,
    });
    expect(dup.statusCode).toBe(409);

    const bad = (body: object) => call('POST', '/v1/platform/coupons', admin, body);
    expect((await bad({ code: `UJIBAD1${RUN}`, kind: 'percent', value: 150 })).statusCode).toBe(400);
    expect(
      (
        await bad({
          code: `UJIBAD2${RUN}`,
          kind: 'fixed',
          value: 1000,
          startsAt: '2030-01-02T00:00:00.000Z',
          endsAt: '2030-01-01T00:00:00.000Z',
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (await bad({ code: `UJIBAD3${RUN}`, kind: 'fixed', value: 1000, tiers: ['tidak_ada'] })).statusCode,
    ).toBe(400);
    expect((await bad({ code: 'a b', kind: 'fixed', value: 1000 })).statusCode).toBe(400);

    const put = await call('PUT', `/v1/platform/coupons/${c.id}`, admin, {
      kind: 'fixed',
      value: 7000,
      active: false,
    });
    expect(put.statusCode).toBe(200);
    expect(put.json()).toMatchObject({
      code: c.code,
      kind: 'fixed',
      value: 7000,
      active: false,
      quotaTotal: null,
    });

    const list = (await call('GET', '/v1/platform/coupons', readOnly)).json();
    expect(list.some((x: { id: string }) => x.id === c.id)).toBe(true);

    expect((await call('DELETE', `/v1/platform/coupons/${c.id}`, readOnly)).statusCode).toBe(403);
    expect((await call('DELETE', `/v1/platform/coupons/${c.id}`, admin)).statusCode).toBe(200);
    expect((await call('DELETE', `/v1/platform/coupons/${c.id}`, admin)).statusCode).toBe(404);

    const audit = await app.platformDb.execute<{ action: string }>(
      sql`select action from audit_log where entity_type = 'coupon' and entity_id = ${c.id} order by created_at`,
    );
    expect(audit.rows.map((r) => r.action)).toEqual(['coupon.create', 'coupon.update', 'coupon.delete']);
  });
});

describe('validasi kode (pembeli)', () => {
  it('butuh login; ringkasan diskon dihitung; semua sebab gagal dijawab sama', async () => {
    const buyer = await makeUser('pembeli-validasi');
    const body = (code: string, extra: object = {}) => ({
      code,
      scope: 'registration',
      subtotal: 1_000_000,
      tiers: ['t300'],
      ...extra,
    });
    expect(
      (await app.inject({ method: 'POST', url: '/v1/coupons/validate', payload: body('X') })).statusCode,
    ).toBe(401);

    const ok = await makeCoupon({ value: 25, maxDiscount: 100_000 });
    const good = await call('POST', '/v1/coupons/validate', buyer, body(ok.code.toLowerCase()));
    expect(good.statusCode).toBe(200);
    expect(good.json()).toMatchObject({ code: ok.code, discount: 100_000, total: 900_000 });

    const inactive = await makeCoupon({ active: false });
    const expired = await makeCoupon({ endsAt: '2020-01-01T00:00:00.000Z' });
    const future = await makeCoupon({ startsAt: '2099-01-01T00:00:00.000Z' });
    const wrongScope = await makeCoupon({ appliesTo: 'renewal' });
    const wrongTier = await makeCoupon({ tiers: ['t800'] });
    const responses = await Promise.all(
      [inactive.code, expired.code, future.code, wrongScope.code, wrongTier.code, `TIDAKADA${RUN}`].map((c) =>
        call('POST', '/v1/coupons/validate', buyer, body(c)),
      ),
    );
    for (const r of responses) {
      expect(r.statusCode).toBe(400);
      expect(r.json()).toEqual(responses[0]?.json());
      expect(r.json().error.code).toBe('invalid_coupon');
    }
  });
});

describe('pendaftaran dengan kupon', () => {
  it('diskon dihitung di server, tercatat pada tagihan, kuota habis ditolak, dibatalkan mengembalikan kuota', async () => {
    const a = await makeUser('pembeli-a');
    const b = await makeUser('pembeli-b');
    const c = await makeCoupon({ value: 10, quotaTotal: 1 });

    const first = await register(a, 'a1', c.code.toLowerCase());
    expect(first.statusCode).toBe(201);
    const expected = subtotal - Math.floor((subtotal * 10) / 100);
    expect(first.json().amount).toBe(expected);
    expect(first.json().activated).toBe(false);
    expect(await usedCount(c.id)).toBe(1);

    const inv = (
      await app.platformDb.execute<{ amount: number; lines: { key: string; amount: number }[] }>(
        sql`select amount, lines from invoice where id = ${first.json().invoiceId}`,
      )
    ).rows[0];
    expect(inv?.amount).toBe(expected);
    expect(inv?.lines.at(-1)).toMatchObject({ key: 'coupon', amount: expected - subtotal });

    // Kuota 1 habis: pembeli lain ditolak dengan pesan sama seperti kode yang tak ada.
    const blocked = await register(b, 'b1', c.code);
    expect(blocked.statusCode).toBe(400);
    expect(blocked.json().error.code).toBe('invalid_coupon');

    // Pembeli A mendaftar ulang tanpa kupon: tagihan lama dibatalkan, kuota kembali.
    expect((await register(a, 'a2')).statusCode).toBe(201);
    expect(await usedCount(c.id)).toBe(0);
    const released = await app.platformDb.execute<{ status: string }>(
      sql`select status from coupon_redemption where coupon_id = ${c.id}`,
    );
    expect(released.rows.map((r) => r.status)).toEqual(['released']);
    expect((await register(b, 'b2', c.code)).statusCode).toBe(201);
    expect(await usedCount(c.id)).toBe(1);

    const list = (await call('GET', `/v1/platform/coupons/${c.id}/redemptions`, readOnly)).json();
    expect(list).toHaveLength(2);
    expect(list.map((r: { status: string }) => r.status).sort()).toEqual(['active', 'released']);
  });

  it('kuota tahan balapan: banyak pendaftar serentak, hanya satu yang berhasil', async () => {
    const c = await makeCoupon({ value: 10, quotaTotal: 1 });
    const buyers = await Promise.all([1, 2, 3, 4, 5].map((i) => makeUser(`pembeli-balap${i}`)));
    const results = await Promise.all(buyers.map((cookie, i) => register(cookie, `r${i}`, c.code)));
    expect(results.filter((r) => r.statusCode === 201)).toHaveLength(1);
    expect(results.filter((r) => r.statusCode === 400)).toHaveLength(4);
    expect(await usedCount(c.id)).toBe(1);
  });

  it('webhook gagal/kedaluwarsa mengembalikan kuota', async () => {
    const { signDevEvent } = await import('@edusync/billing');
    const buyer = await makeUser('pembeli-gagal');
    const c = await makeCoupon({ quotaTotal: 1 });
    const res = await register(buyer, 'g1', c.code);
    expect(res.statusCode).toBe(201);
    const row = (
      await app.platformDb.execute<{ provider_ref: string; amount: number }>(
        sql`select provider_ref, amount from invoice where id = ${res.json().invoiceId}`,
      )
    ).rows[0] as { provider_ref: string; amount: number };
    const event = {
      eventId: `evt-${run}-f`,
      orderId: row.provider_ref,
      status: 'failed' as const,
      amount: row.amount,
    };
    const hook = await app.inject({
      method: 'POST',
      url: '/v1/webhooks/payments/dev',
      headers: { origin, 'content-type': 'application/json' },
      payload: { ...event, signature: signDevEvent(env.PAYMENT_DEV_SECRET, event) },
    });
    expect(hook.json().outcome).toBe('failed');
    expect(await usedCount(c.id)).toBe(0);
  });

  it('kupon 100%: tagihan 0, sekolah langsung aktif; batas per pemilik menolak pemakaian kedua', async () => {
    const buyer = await makeUser('pembeli-gratis');
    const c = await makeCoupon({ value: 100, quotaPerHolder: 1 });
    const res = await register(buyer, 'free1', c.code);
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ amount: 0, paymentUrl: null, activated: true });

    const status = (await call('GET', `/v1/registrations/${res.json().registrationId}`, buyer)).json();
    expect(status.status).toBe('paid');
    expect(status.invoice.status).toBe('paid');
    expect(status.schools).toHaveLength(1);

    const again = await register(buyer, 'free2', c.code);
    expect(again.statusCode).toBe(400);
    expect(again.json().error.code).toBe('invalid_coupon');
    expect(await usedCount(c.id)).toBe(1);
  });
});

describe('perpanjangan dengan kupon', () => {
  it('diskon pada tagihan perpanjangan; kupon khusus pendaftaran ditolak; tagihan 100% langsung memperpanjang', async () => {
    const owner = await makeUser('pemilik-perpanjang');
    const seed = await makeCoupon({ value: 100 });
    const reg = await register(owner, 'ren1', seed.code);
    expect(reg.json().activated).toBe(true);
    const foundationId = (
      await app.platformDb.execute<{ foundation_id: string }>(
        sql`select foundation_id from registration where id = ${reg.json().registrationId}`,
      )
    ).rows[0]?.foundation_id as string;
    const url = `/v1/account/foundations/${foundationId}/renewal`;

    const onlyReg = await makeCoupon({ appliesTo: 'registration' });
    const refused = await call('POST', url, owner, { couponCode: onlyReg.code });
    expect(refused.statusCode).toBe(400);
    expect(refused.json().error.code).toBe('invalid_coupon');

    const half = await makeCoupon({ value: 50, appliesTo: 'renewal' });
    const plain = (await call('POST', url, owner, {})).json();
    expect(plain.paid).toBe(false);
    const discounted = await call('POST', url, owner, { couponCode: half.code });
    expect(discounted.statusCode).toBe(200);
    expect(discounted.json().amount).toBe(plain.amount - Math.floor(plain.amount / 2));
    expect(discounted.json().invoiceId).not.toBe(plain.invoiceId);
    const old = await app.platformDb.execute<{ status: string }>(
      sql`select status from invoice where id = ${plain.invoiceId}`,
    );
    expect(old.rows[0]?.status).toBe('void');

    const full = await makeCoupon({ value: 100, appliesTo: 'renewal' });
    const before = (
      await app.platformDb.execute<{ e: Date }>(
        sql`select current_period_end as e from subscription where foundation_id = ${foundationId}`,
      )
    ).rows[0]?.e as Date;
    const free = await call('POST', url, owner, { couponCode: full.code });
    expect(free.json()).toMatchObject({ amount: 0, paid: true, paymentUrl: null });
    const after = (
      await app.platformDb.execute<{ e: Date }>(
        sql`select current_period_end as e from subscription where foundation_id = ${foundationId}`,
      )
    ).rows[0]?.e as Date;
    expect(new Date(after).getTime()).toBeGreaterThan(new Date(before).getTime());
  });

  it('pemilik lain tidak bisa memperpanjang yayasan ini dengan kupon (404)', async () => {
    const owner = await makeUser('pemilik-lain');
    const stranger = await makeUser('orang-asing');
    const seed = await makeCoupon({ value: 100, quotaPerHolder: 5 });
    const reg = await register(owner, 'ren2', seed.code);
    const foundationId = (
      await app.platformDb.execute<{ foundation_id: string }>(
        sql`select foundation_id from registration where id = ${reg.json().registrationId}`,
      )
    ).rows[0]?.foundation_id as string;
    const c = await makeCoupon({ appliesTo: 'renewal' });
    const res = await call('POST', `/v1/account/foundations/${foundationId}/renewal`, stranger, {
      couponCode: c.code,
    });
    expect(res.statusCode).toBe(404);
    expect(await usedCount(c.id)).toBe(0);
  });
});
