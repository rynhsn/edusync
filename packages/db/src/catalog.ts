import { type BundlePreset, type CatalogItem, DEFAULT_CATALOG } from '@edusync/contracts';
import { sql } from 'drizzle-orm';
import type { Db } from './client';
import { catalogItem, planPreset } from './schema';

/**
 * Isi katalog awal bila belum ada. Baris yang sudah ada (mis. harga yang telah diubah operator)
 * tidak ditimpa, hanya item baru dari DEFAULT_CATALOG yang ditambahkan. Seed TIDAK PERNAH mengaktifkan ulang
 * atau mengubah baris yang ada, dan item yang sudah dipensiunkan (modul inti, fees, assessments) tidak ada di
 * DEFAULT_CATALOG; perubahan data katalog ke database yang sudah ada dilakukan migrasi (UPSERT), bukan seed.
 */
export async function seedCatalog(db: Db) {
  await db
    .insert(catalogItem)
    .values(
      DEFAULT_CATALOG.map(({ requires, maxStudents, ...c }) => ({
        ...c,
        requires: [...(requires ?? [])],
        maxStudents: maxStudents ?? null,
      })),
    )
    .onConflictDoNothing();
}

/**
 * Katalog untuk menghitung harga. Pendaftaran baru hanya memakai item aktif; perpanjangan memakai
 * `includeInactive` supaya sekolah yang sudah berlangganan modul yang kemudian disembunyikan tetap bisa ditagih.
 */
export async function loadCatalog(db: Db, options: { includeInactive?: boolean } = {}) {
  const rows = await db
    .select()
    .from(catalogItem)
    .where(options.includeInactive ? undefined : sql`${catalogItem.active}`);
  return rows
    .map(
      (r): CatalogItem => ({
        kind: r.kind,
        key: r.key,
        name: r.name,
        priceMonthly: r.priceMonthly,
        sort: r.sort,
        requires: r.requires,
        maxStudents: r.maxStudents,
        priceFactor: r.priceFactor,
      }),
    )
    .sort((a, b) => a.sort - b.sort);
}

/** Paket untuk menghitung harga; `includeInactive` untuk perpanjangan (paket yang dinonaktifkan tetap berlaku bagi pelanggan lama). */
export async function loadPresets(db: Db, options: { includeInactive?: boolean } = {}) {
  const rows = await db
    .select()
    .from(planPreset)
    .where(options.includeInactive ? undefined : sql`${planPreset.active}`);
  return rows.map(
    (r): BundlePreset => ({ key: r.key, name: r.name, modules: r.modules, priceMonthly: r.priceMonthly }),
  );
}
