import {
  type DocumentKop,
  type InterimLayout,
  type ReportLayout,
  type ReportSigner,
  resolveInterimLayout,
  resolveReportLayout,
  resolveSchoolKop,
  type SchoolKop,
} from '@edusync/contracts';
import { type Db, eq, platformSetting, reportSetting, school, schoolIdentity, type Tx } from '@edusync/db';
import { DomainError } from './errors';

const KEY = 'school_template';

/**
 * Template bawaan sekolah baru: salinan FORMAT dokumen satu sekolah (tata letak rapor, rapor sementara, kop bersama).
 * Tidak pernah memuat identitas: nama, logo, alamat, penanda tangan, tabel isian, atau data.
 */
interface StoredTemplate {
  sourceSchoolId: string;
  sourceSchoolName: string;
  reportLayout: ReportLayout;
  interimLayout: InterimLayout | null;
  kop: SchoolKop;
}

export interface SchoolTemplateView {
  sourceSchoolId: string;
  sourceSchoolName: string;
  updatedAt: string;
  updatedBy: string | null;
}

/** Buang isi khas sekolah dari kop; gaya (logo, garis, huruf kapital, posisi) tetap. */
function stripKop<T extends SchoolKop | DocumentKop>(kop: T): T {
  return {
    ...kop,
    secondLogo: null,
    preLines: [],
    customLines: [],
    source: kop.source === 'custom' ? 'identity' : kop.source,
  };
}

/** Tata letak tanpa tabel isian buatan sekolah (isinya teks khas sekolah) dan kop yang sudah dibersihkan. */
function stripLayout<T extends ReportLayout | InterimLayout>(layout: T): T {
  return {
    ...layout,
    kop: stripKop(layout.kop),
    customTables: [],
    blocks: layout.blocks.filter((b) => !b.key.startsWith('custom:')),
  };
}

async function readRow(db: Db | Tx) {
  const [row] = await db.select().from(platformSetting).where(eq(platformSetting.key, KEY));
  return row ?? null;
}

export async function getSchoolTemplate(db: Db): Promise<SchoolTemplateView | null> {
  const row = await readRow(db);
  if (!row) return null;
  const v = row.value as { sourceSchoolId: string; sourceSchoolName: string };
  return {
    sourceSchoolId: v.sourceSchoolId,
    sourceSchoolName: v.sourceSchoolName,
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
  };
}

/** Ambil format sekolah `schoolId` sekarang (snapshot; perubahan sekolah itu kemudian tidak ikut). */
export async function setSchoolTemplateFrom(db: Db, schoolId: string, staffId: string) {
  const [s] = await db
    .select({ id: school.id, name: school.name })
    .from(school)
    .where(eq(school.id, schoolId));
  if (!s) throw new DomainError(404, 'not_found', 'Sekolah tidak ditemukan.');
  const [setting] = await db.select().from(reportSetting).where(eq(reportSetting.schoolId, schoolId));
  const [identity] = await db.select().from(schoolIdentity).where(eq(schoolIdentity.schoolId, schoolId));

  const interim = (setting?.interimTemplate ?? null) as {
    layout?: unknown;
    signatures?: Partial<Record<ReportSigner, boolean>>;
  } | null;
  const value: StoredTemplate = {
    sourceSchoolId: s.id,
    sourceSchoolName: s.name,
    reportLayout: stripLayout(resolveReportLayout(setting?.reportLayout)),
    interimLayout: interim
      ? stripLayout(resolveInterimLayout(interim.layout ?? setting?.interimLayout, interim.signatures))
      : null,
    kop: stripKop(resolveSchoolKop(identity?.kop)),
  };
  await db
    .insert(platformSetting)
    .values({ key: KEY, value: value as unknown as Record<string, unknown>, updatedBy: staffId })
    .onConflictDoUpdate({
      target: platformSetting.key,
      set: { value: value as unknown as Record<string, unknown>, updatedBy: staffId, updatedAt: new Date() },
    });
  return { template: (await getSchoolTemplate(db)) as SchoolTemplateView };
}

/** Kembali ke bawaan kode. Mengembalikan true bila sebelumnya ada template. */
export async function resetSchoolTemplate(db: Db) {
  const gone = await db
    .delete(platformSetting)
    .where(eq(platformSetting.key, KEY))
    .returning({ key: platformSetting.key });
  return gone.length > 0;
}

/** Isi format sekolah baru dari template bawaan (bila ada); tanpa template, tidak berbuat apa-apa. */
export async function seedSchoolFromTemplate(tx: Db | Tx, schoolId: string) {
  const row = await readRow(tx);
  if (!row) return false;
  const t = row.value as unknown as StoredTemplate;
  await tx
    .insert(reportSetting)
    .values({ schoolId, reportLayout: t.reportLayout, interimLayout: t.interimLayout })
    .onConflictDoNothing();
  await tx.insert(schoolIdentity).values({ schoolId, kop: t.kop }).onConflictDoNothing();
  return true;
}
