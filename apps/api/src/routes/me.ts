import { CORE_MODULES, educationProfileBriefSchema } from '@edusync/contracts';
import {
  and,
  entitlement,
  eq,
  gt,
  inArray,
  member,
  memberRole,
  refEducationProfile,
  role,
  rolePermission,
  school,
  schoolModuleOff,
} from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { errorSchema } from '../http-error';
import { requireUser } from '../identity/guards';

const membershipSchema = z.object({
  schoolId: z.uuid(),
  schoolName: z.string(),
  schoolSlug: z.string(),
  schoolStatus: z
    .enum(['active', 'suspended'])
    .describe(
      'Status sekolah; "suspended" berarti semua panggilan data sekolah ditolak (403 school_suspended)',
    ),
  suspendedReason: z
    .enum(['billing', 'staff'])
    .nullable()
    .describe(
      'Alasan penangguhan: "billing" dibuka otomatis saat tagihan lunas, "staff" hanya oleh staf platform; null bila aktif',
    ),
  suspendedNote: z
    .string()
    .nullable()
    .describe('Alasan yang ditulis staf platform untuk penangguhan; null untuk tagihan atau sekolah aktif'),
  suspendedAt: z.iso.datetime().nullable().describe('Kapan sekolah ditangguhkan; null bila aktif'),
  timezone: z
    .string()
    .describe('Zona waktu IANA sekolah (mis. Asia/Jakarta); dasar tanggal "hari ini" di layar'),
  educationProfile: educationProfileBriefSchema
    .nullable()
    .describe('Jenjang unit (satu unit satu jenjang); null pada sekolah lama yang belum dipetakan'),
  roles: z.array(z.string()),
  permissions: z.array(z.string()).describe('Gabungan izin dari semua peran di sekolah ini'),
  modules: z.array(z.string()).describe('Modul berbayar yang sedang aktif di sekolah ini'),
});

export async function meRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();

  app.get(
    '/v1/me',
    {
      onRequest: [requireUser],
      schema: {
        tags: ['Identity'],
        summary: 'Profil pengguna dan sekolah tempat ia menjadi anggota',
        description: 'Satu akun bisa menjadi anggota beberapa unit dengan peran berbeda di tiap unit.',
        response: {
          200: z.object({
            user: z.object({ id: z.string(), name: z.string(), email: z.string() }),
            memberships: z.array(membershipSchema),
          }),
          401: errorSchema,
        },
      },
    },
    async (request) => {
      const userId = request.userId as string;
      // Pool platform: daftar sekolah milik pengguna dibaca sebelum ada konteks tenant.
      const rows = await request.server.platformDb
        .select({
          schoolId: school.id,
          schoolName: school.name,
          schoolSlug: school.slug,
          schoolStatus: school.status,
          suspendedReason: school.suspendedReason,
          suspendedNote: school.suspendedNote,
          suspendedAt: school.suspendedAt,
          timezone: school.timezone,
          profileKey: refEducationProfile.key,
          profileName: refEducationProfile.name,
          profileTeacherModel: refEducationProfile.teacherModel,
          profileVocational: refEducationProfile.vocational,
          roleKey: role.key,
          permission: rolePermission.permission,
        })
        .from(member)
        .innerJoin(school, eq(school.id, member.schoolId))
        .leftJoin(refEducationProfile, eq(refEducationProfile.key, school.educationProfile))
        .leftJoin(memberRole, eq(memberRole.memberId, member.id))
        .leftJoin(role, eq(role.id, memberRole.roleId))
        .leftJoin(rolePermission, eq(rolePermission.roleId, memberRole.roleId))
        .where(and(eq(member.userId, userId), eq(member.status, 'active')));

      const bySchool = new Map<string, z.infer<typeof membershipSchema>>();
      for (const r of rows) {
        const entry = bySchool.get(r.schoolId) ?? {
          schoolId: r.schoolId,
          schoolName: r.schoolName,
          schoolSlug: r.schoolSlug,
          schoolStatus: r.schoolStatus,
          suspendedReason: r.suspendedReason,
          suspendedNote: r.suspendedNote,
          suspendedAt: r.suspendedAt?.toISOString() ?? null,
          timezone: r.timezone,
          educationProfile: r.profileKey
            ? {
                key: r.profileKey,
                name: r.profileName as string,
                teacherModel: r.profileTeacherModel as 'subject' | 'class',
                vocational: r.profileVocational as boolean,
              }
            : null,
          roles: [],
          permissions: [],
          modules: [],
        };
        if (r.roleKey && !entry.roles.includes(r.roleKey)) entry.roles.push(r.roleKey);
        if (r.permission && !entry.permissions.includes(r.permission)) entry.permissions.push(r.permission);
        bySchool.set(r.schoolId, entry);
      }
      // Modul berbayar yang masih berlaku; menu modul yang tidak aktif disembunyikan di web.
      const ids = [...bySchool.keys()];
      if (ids.length > 0) {
        const active = await request.server.platformDb
          .select({ schoolId: entitlement.schoolId, moduleKey: entitlement.moduleKey })
          .from(entitlement)
          .where(and(inArray(entitlement.schoolId, ids), gt(entitlement.validUntil, new Date())));
        // Koneksi platform melewati RLS, jadi modul yang dimatikan sekolah (school_module_off) disaring di sini.
        const off = await request.server.platformDb
          .select({ schoolId: schoolModuleOff.schoolId, moduleKey: schoolModuleOff.moduleKey })
          .from(schoolModuleOff)
          .where(inArray(schoolModuleOff.schoolId, ids));
        const offKeys = new Set(off.map((o) => `${o.schoolId}:${o.moduleKey}`));
        for (const a of active) {
          if (!offKeys.has(`${a.schoolId}:${a.moduleKey}`))
            bySchool.get(a.schoolId)?.modules.push(a.moduleKey);
        }
      }
      // Modul inti selalu aktif (tidak bergantung pada entitlement).
      for (const entry of bySchool.values()) {
        for (const core of CORE_MODULES) if (!entry.modules.includes(core)) entry.modules.push(core);
      }
      const u = request.authUser;
      return {
        user: { id: userId, name: u?.name ?? '', email: u?.email ?? '' },
        memberships: [...bySchool.values()],
      };
    },
  );
}
