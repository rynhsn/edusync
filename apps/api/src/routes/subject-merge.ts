import { withTenant } from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { errorSchema } from '../http-error';
import { requirePermission, type TenantContext } from '../identity/guards';
import { previewMerge, runMerge } from '../subject-merge-lib';
import { audit, guarded, schoolHeader } from './helpers';

const body = z.object({
  targetSubjectId: z.uuid().describe('Mapel gabungan tujuan, mis. Dasar-Dasar TJKT'),
  sourceSubjectIds: z
    .array(z.uuid())
    .min(1)
    .max(8)
    .describe('Mapel asal; urutan menentukan guru utama bila mapel tujuan belum punya'),
  classIds: z.array(z.uuid()).min(1).max(50),
});
const ref = z.object({ id: z.uuid(), name: z.string() });
const blocker = z.object({
  code: z.enum(['report_final', 'assessment_locked', 'narrative_conflict', 'curriculum_shared']),
  detail: z.string(),
});
const previewSchema = z.object({
  target: ref,
  sources: z.array(ref),
  classes: z.array(ref),
  blockers: z.array(blocker),
  counts: z.object({
    assignments: z.number().int(),
    assessments: z.number().int(),
    scheduleEntries: z.number().int(),
    outcomes: z.number().int(),
    flows: z.number().int(),
  }),
});
const resultSchema = z.object({
  classes: z.number().int(),
  assignmentsMoved: z.number().int(),
  coTeachers: z.number().int(),
  assessments: z.number().int(),
  scheduleEntries: z.number().int(),
  outcomes: z.number().int(),
  flows: z.number().int(),
  criteria: z.number().int(),
  plans: z.number().int(),
  other: z.number().int(),
});

const SCOPE =
  'Per kelas terpilih: penugasan mapel asal dilepas, gurunya menjadi pengampu bersama mapel tujuan (bagian = nama mapel ' +
  'asal); penilaian beserta skornya pindah dengan `partLabel` = nama mapel asal (yang sudah berlabel tetap); jadwal, ' +
  'capaian TP, remedial/pengayaan, dan deskripsi rapor ikut pindah. Kurikulum mapel asal pada fase/tingkat kelas itu ' +
  '(CP beserta TP, ATP dengan akhiran nama mapel asal, KKTP, modul ajar) pindah ke mapel tujuan. Ujian, bank soal, ' +
  'alokasi JP, dan riwayat penugasan tidak diubah. Penghalang: `report_final` (ada rapor final di kelas itu), ' +
  '`assessment_locked` (penilaian terkunci), `narrative_conflict` (murid punya deskripsi rapor di lebih dari satu mapel ' +
  'yang digabung), `curriculum_shared` (mapel asal masih dipakai kelas lain di fase/tingkat yang sama).';

/** Gabungkan mapel sebaran menjadi satu mapel ber-pengampu bersama (mapel kelompok e-Rapor SMK). */
export async function subjectMergeRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const tenant = <T>(
    request: { ctx?: TenantContext; server: FastifyInstance },
    fn: Parameters<typeof withTenant<T>>[2],
  ) => withTenant(request.server.tenantDb, [(request.ctx as TenantContext).schoolId], fn);

  app.post(
    '/v1/subjects/merge/preview',
    {
      onRequest: [requirePermission('subject:manage', 'class:manage')],
      schema: {
        tags: ['Academic'],
        summary: 'Pratinjau penggabungan mapel',
        description: `Izin: \`subject:manage\` dan \`class:manage\`. Tidak mengubah data. ${SCOPE} 400 \`target_in_sources\`, \`invalid_reference\`.`,
        headers: schoolHeader,
        body,
        response: { 200: previewSchema, 400: errorSchema, ...guarded },
      },
    },
    async (request) => {
      return tenant(request, (tx) => previewMerge(tx, request.body));
    },
  );

  app.post(
    '/v1/subjects/merge',
    {
      onRequest: [requirePermission('subject:manage', 'class:manage')],
      schema: {
        tags: ['Academic'],
        summary: 'Gabungkan mapel',
        description:
          `Izin: \`subject:manage\` dan \`class:manage\`. Satu transaksi; tidak bisa dibatalkan otomatis. ${SCOPE} ` +
          '409 `merge_blocked` bila ada penghalang; 400 `target_in_sources`, `invalid_reference`. Dicatat di audit log.',
        headers: schoolHeader,
        body,
        response: { 200: resultSchema, 400: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const counts = await runMerge(tx, request.body, { schoolId: ctx.schoolId, userId: ctx.userId });
        await audit(tx, ctx, 'subject.merge', 'subject', request.body.targetSubjectId, {
          ...request.body,
          counts,
        });
        return counts;
      });
    },
  );
}
