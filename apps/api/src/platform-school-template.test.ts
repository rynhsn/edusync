import { seedSchoolFromTemplate } from '@edusync/billing';
import { DEFAULT_INTERIM_LAYOUT, DEFAULT_REPORT_LAYOUT, DEFAULT_SCHOOL_KOP } from '@edusync/contracts';
import {
  eq,
  foundation,
  platformSetting,
  platformStaff,
  reportSetting,
  school,
  schoolIdentity,
  sql,
  user,
} from '@edusync/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { loadEnv } from './env';

try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch {
  // CI mengisi variabel langsung.
}

const run = Math.random().toString(36).slice(2, 8);
const password = 'kata-sandi-uji-12345';
const origin = 'http://localhost:3000';
const json = { origin, 'content-type': 'application/json' };
const URL_ = '/v1/platform/school-template';

let app: Awaited<ReturnType<typeof buildApp>>;
const userIds: string[] = [];
const schoolIds: string[] = [];
let foundationId = '';
let adminCookie = '';
let viewerCookie = '';
let plainCookie = '';
let previous: Record<string, unknown> | undefined;

async function makeUser(label: string, role?: 'admin' | 'read_only') {
  const email = `${label}-${run}@example.test`;
  const res = await app.auth.api.signUpEmail({ body: { name: label, email, password } });
  userIds.push(res.user.id);
  if (role) await app.platformDb.insert(platformStaff).values({ userId: res.user.id, role });
  const login = await app.inject({
    method: 'POST',
    url: '/api/auth/sign-in/email',
    headers: json,
    payload: { email, password },
  });
  return login.cookies.map((c) => `${c.name}=${c.value}`).join('; ');
}

const call = (method: 'GET' | 'POST' | 'DELETE', cookie: string, payload?: object) =>
  app.inject({
    method,
    url: URL_,
    headers: { cookie, origin, ...(payload ? { 'content-type': 'application/json' } : {}) },
    ...(payload ? { payload } : {}),
  });

async function makeSchool(label: string) {
  const [s] = await app.platformDb
    .insert(school)
    .values({ foundationId, slug: `tpl-${label}-${run}`, name: `Sekolah Rahasia ${label} ${run}` })
    .returning();
  schoolIds.push(s!.id);
  return s!.id;
}

const seed = (schoolId: string) => app.platformDb.transaction((tx) => seedSchoolFromTemplate(tx, schoolId));

const customKop = {
  ...DEFAULT_SCHOOL_KOP,
  source: 'custom' as const,
  showLogo: false,
  uppercase: true,
  preLines: ['YAYASAN RAHASIA'],
  customLines: [{ text: 'Jl. Rahasia 1', bold: true, sizePt: 10 }],
  secondLogo: 'data:image/png;base64,AAAA',
};

let sourceId = '';

beforeAll(async () => {
  app = await buildApp(loadEnv({ ...process.env, NODE_ENV: 'test' }));
  await app.ready();
  const db = app.platformDb;
  const [row] = await db.select().from(platformSetting).where(eq(platformSetting.key, 'school_template'));
  previous = row?.value as Record<string, unknown> | undefined;
  await db.delete(platformSetting).where(eq(platformSetting.key, 'school_template'));
  adminCookie = await makeUser('tpl-admin', 'admin');
  viewerCookie = await makeUser('tpl-baca', 'read_only');
  plainCookie = await makeUser('tpl-biasa');
  const [f] = await db
    .insert(foundation)
    .values({ name: 'Yayasan Tpl', slug: `tpl-${run}` })
    .returning();
  foundationId = f!.id;
  sourceId = await makeSchool('asal');
  await db.insert(reportSetting).values({
    schoolId: sourceId,
    principalName: 'Kepala Rahasia',
    reportLayout: {
      ...DEFAULT_REPORT_LAYOUT,
      paperSize: 'F4',
      kop: { ...customKop, useSchool: false },
      customTables: [{ id: 't1', columns: [{ heading: 'H', weight: 1 }], rows: [['isi rahasia']] }],
      blocks: [...DEFAULT_REPORT_LAYOUT.blocks, { key: 'custom:t1', visible: true, title: 'Tabel rahasia' }],
    },
    interimTemplate: {
      columns: [{ componentId: crypto.randomUUID(), heading: null }],
      titles: ['A', 'B', 'C'],
      showGroupHeadings: true,
      place: null,
      layout: { ...DEFAULT_INTERIM_LAYOUT, marginMm: 20 },
    },
  });
  await db.insert(schoolIdentity).values({ schoolId: sourceId, street: 'Jl. Rahasia 1', kop: customKop });
});

afterAll(async () => {
  const db = app.platformDb;
  await db.delete(platformSetting).where(eq(platformSetting.key, 'school_template'));
  if (previous) await db.insert(platformSetting).values({ key: 'school_template', value: previous });
  for (const id of schoolIds) {
    await db.delete(reportSetting).where(eq(reportSetting.schoolId, id));
    await db.delete(schoolIdentity).where(eq(schoolIdentity.schoolId, id));
    await db.delete(school).where(eq(school.id, id));
  }
  await db.delete(foundation).where(eq(foundation.id, foundationId));
  const ids = sql.join(
    userIds.map((u) => sql`${u}`),
    sql`, `,
  );
  await db.execute(sql`delete from audit_log where actor_id in (${ids})`);
  await db.execute(sql`delete from platform_staff where user_id in (${ids})`);
  for (const uid of userIds) await db.delete(user).where(eq(user.id, uid));
  await app.close();
});

describe('template bawaan sekolah baru', () => {
  it('hanya staf platform; mengubah hanya admin', async () => {
    expect((await call('GET', plainCookie)).statusCode).toBe(403);
    expect((await call('POST', plainCookie, { schoolId: sourceId })).statusCode).toBe(403);
    expect((await call('DELETE', plainCookie)).statusCode).toBe(403);
    expect((await call('GET', viewerCookie)).statusCode).toBe(200);
    expect((await call('POST', viewerCookie, { schoolId: sourceId })).statusCode).toBe(403);
    expect((await call('DELETE', viewerCookie)).statusCode).toBe(403);
    expect((await call('POST', adminCookie, { schoolId: crypto.randomUUID() })).statusCode).toBe(404);
    expect((await call('GET', adminCookie)).json()).toEqual({ template: null });
  });

  it('menyalin format tanpa identitas, lalu sekolah baru mewarisinya', async () => {
    const res = await call('POST', adminCookie, { schoolId: sourceId });
    expect(res.statusCode).toBe(200);
    expect(res.json().template).toMatchObject({ sourceSchoolId: sourceId });

    const [row] = await app.platformDb
      .select()
      .from(platformSetting)
      .where(eq(platformSetting.key, 'school_template'));
    const raw = JSON.stringify(row?.value);
    for (const secret of ['RAHASIA', 'rahasia', 'AAAA', 'Kepala']) {
      expect(raw.replace(/Sekolah Rahasia \w+ \w+/, '')).not.toContain(secret);
    }

    // Perubahan sekolah asal sesudahnya tidak mengubah template.
    await app.platformDb
      .update(reportSetting)
      .set({ reportLayout: DEFAULT_REPORT_LAYOUT })
      .where(eq(reportSetting.schoolId, sourceId));

    const newId = await makeSchool('baru');
    expect(await seed(newId)).toBe(true);
    const [rs] = await app.platformDb.select().from(reportSetting).where(eq(reportSetting.schoolId, newId));
    expect(rs?.principalName).toBeNull();
    expect(rs?.reportLayout).toMatchObject({ paperSize: 'F4', customTables: [] });
    expect(JSON.stringify(rs?.reportLayout)).not.toContain('custom:');
    expect(rs?.reportLayout).toMatchObject({
      kop: { source: 'identity', secondLogo: null, preLines: [], showLogo: false, uppercase: true },
    });
    expect(rs?.interimLayout).toMatchObject({ marginMm: 20 });
    const [id] = await app.platformDb.select().from(schoolIdentity).where(eq(schoolIdentity.schoolId, newId));
    expect(id?.street).toBeNull();
    expect(id?.kop).toMatchObject({
      source: 'identity',
      secondLogo: null,
      preLines: [],
      customLines: [],
      showLogo: false,
      uppercase: true,
    });
  });

  it('reset mengembalikan bawaan kode', async () => {
    expect((await call('DELETE', adminCookie)).json()).toEqual({ template: null });
    const id = await makeSchool('polos');
    expect(await seed(id)).toBe(false);
    const rows = await app.platformDb.select().from(reportSetting).where(eq(reportSetting.schoolId, id));
    expect(rows).toHaveLength(0);
  });
});
