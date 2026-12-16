import { getSchoolTemplate, resetSchoolTemplate, setSchoolTemplateFrom } from '@edusync/billing';
import { auditLog } from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { errorSchema } from '../http-error';
import { requireStaff } from '../identity/guards';

const tag = ['Platform'];
const guarded = { 401: errorSchema, 403: errorSchema };

const view = z.object({
  sourceSchoolId: z.string().describe('Sekolah asal salinan format'),
  sourceSchoolName: z.string().describe('Nama sekolah asal saat salinan diambil'),
  updatedAt: z.string().describe('ISO 8601; waktu salinan diambil'),
  updatedBy: z.string().nullable().describe('Id staf yang mengaturnya'),
});

const current = z.object({
  template: view.nullable().describe('null = sekolah baru memakai bawaan kode Edusync'),
});

/** Template bawaan sekolah baru (format dokumen saja, tanpa identitas), diatur staf platform. */
export async function platformSchoolTemplateRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const db = app.platformDb;
  const audit = (staffId: string, action: string, details: Record<string, unknown>) =>
    db.insert(auditLog).values({
      actorId: staffId,
      action,
      entityType: 'platform_setting',
      entityId: 'school_template',
      details,
    });

  app.get(
    '/v1/platform/school-template',
    {
      onRequest: [requireStaff('read_only')],
      schema: {
        tags: tag,
        summary: 'Template bawaan sekolah baru',
        description:
          'Staf platform. Format dokumen (tata letak rapor, rapor sementara, kop bersama) yang disalin ke sekolah yang ' +
          'mendaftar berikutnya. `template` null = memakai bawaan kode Edusync.',
        response: { 200: current, ...guarded },
      },
    },
    async () => ({ template: await getSchoolTemplate(db) }),
  );

  app.post(
    '/v1/platform/school-template',
    {
      onRequest: [requireStaff('admin')],
      schema: {
        tags: tag,
        summary: 'Jadikan format sebuah sekolah sebagai template bawaan',
        description:
          'Staf platform (admin). Menyalin hanya format: tata letak rapor dan rapor sementara serta gaya kop bersama. ' +
          'Nama, logo, alamat, penanda tangan, baris kop buatan, tabel isian, dan data tidak ikut disalin. Salinan diambil ' +
          'sekarang; perubahan sekolah itu sesudahnya tidak mengubah template. Hanya berlaku untuk sekolah yang dibuat ' +
          'sesudahnya. Sekolah tidak ada: 404. Dicatat di audit log.',
        body: z.object({ schoolId: z.uuid() }),
        response: { 200: current, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const staffId = request.userId as string;
      const result = await setSchoolTemplateFrom(db, request.body.schoolId, staffId);
      await audit(staffId, 'school_template.set', { sourceSchoolId: request.body.schoolId });
      return result;
    },
  );

  app.delete(
    '/v1/platform/school-template',
    {
      onRequest: [requireStaff('admin')],
      schema: {
        tags: tag,
        summary: 'Kembalikan template bawaan ke bawaan kode Edusync',
        description:
          'Staf platform (admin). Sekolah yang dibuat sesudahnya mulai dari bawaan kode; sekolah yang sudah ada tidak berubah. Dicatat di audit log.',
        response: { 200: current, ...guarded },
      },
    },
    async (request) => {
      const staffId = request.userId as string;
      const had = await resetSchoolTemplate(db);
      await audit(staffId, 'school_template.reset', { hadTemplate: had });
      return { template: null };
    },
  );
}
