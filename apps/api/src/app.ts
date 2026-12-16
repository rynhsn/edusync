import { DomainError, PaymentProviderResolver } from '@edusync/billing';
import { createDb, sql } from '@edusync/db';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import scalar from '@scalar/fastify-api-reference';
import Fastify from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { z } from 'zod';
import { type Auth, createAuth, dynamicOriginCheckerFor, originMatcherFor } from './auth';
import { type DomainDns, systemDns } from './domain-dns';
import type { Env } from './env';
import { HttpError } from './http-error';
import { createHostResolver, type HostResolver } from './origins';
import { paymentConfig } from './payment-config';
import { trustProxyFor } from './proxy-trust';
import { academicStructureRoutes } from './routes/academic-structure';
import { academicYearRoutes } from './routes/academic-years';
import { accountRoutes } from './routes/account';
import { achievementCriteriaRoutes } from './routes/achievement-criteria';
import { admissionDocumentTypeRoutes } from './routes/admission-document-types';
import { admissionRoutes } from './routes/admissions';
import { admissionPublicRoutes } from './routes/admissions-public';
import { announcementBroadcastRoutes } from './routes/announcement-broadcast';
import { announcementRoutes } from './routes/announcements';
import { attendanceReportRoutes } from './routes/attendance-report';
import { registerAuthRoutes } from './routes/auth';
import { billingRoutes } from './routes/billing';
import { calendarRoutes } from './routes/calendar';
import { cardRoutes } from './routes/cards';
import { cocurricularRoutes } from './routes/cocurricular';
import { cocurricularAssessmentRoutes } from './routes/cocurricular-assessments';
import { cocurricularProgramRoutes } from './routes/cocurricular-programs';
import { councilMeetingRoutes } from './routes/council-meetings';
import { curriculumRoutes } from './routes/curriculum';
import { curriculumStructureRoutes } from './routes/curriculum-structure';
import { documentTemplateRoutes } from './routes/document-templates';
import { examBankRoutes } from './routes/exam-bank';
import { examParticipantNumberRoutes } from './routes/exam-participant-numbers';
import { portalExamsRoutes } from './routes/exam-portal';
import { examProctorRoutes } from './routes/exam-proctors';
import { examRoomRoutes } from './routes/exam-rooms';
import { examScoreRoutes } from './routes/exam-scores';
import { examRoutes } from './routes/exams';
import { exportRoutes } from './routes/exports';
import { extracurricularRoutes } from './routes/extracurricular';
import { extracurricularCategoryRoutes } from './routes/extracurricular-categories';
import { financeRoutes } from './routes/finance';
import { financeAutoBillingRoutes } from './routes/finance-auto-billing';
import { financeBankAccountRoutes } from './routes/finance-bank-accounts';
import { financeDiscountRoutes } from './routes/finance-discounts';
import { financeGatewayRoutes } from './routes/finance-gateway';
import { financeLateFeeRoutes } from './routes/finance-late-fee';
import { financePaymentMethodRoutes } from './routes/finance-payment-methods';
import { gateRoutes } from './routes/gate';
import { gateManualRoutes } from './routes/gate-manual';
import { gateScanRoutes } from './routes/gate-scan';
import { gradingRoutes } from './routes/grading';
import { graduationRoutes } from './routes/graduation';
import { guardianRoutes } from './routes/guardians';
import { identityCodeRoutes } from './routes/identity-code';
import { invitationRoutes } from './routes/invitations';
import { learningPlanRoutes } from './routes/learning-plan';
import { learningReviewRoutes } from './routes/learning-review';
import { learningSupportRoutes } from './routes/learning-support';
import { lessonAttendanceRoutes } from './routes/lesson-attendance';
import { lessonJournalRoutes } from './routes/lesson-journal';
import { letterRoutes } from './routes/letters';
import { liveRoutes } from './routes/live';
import { meRoutes } from './routes/me';
import { memberRoutes } from './routes/members';
import { messagingRoutes } from './routes/messaging';
import { messagingBatchRoutes } from './routes/messaging-batches';
import { passwordHelpRoutes } from './routes/password-help';
import { peopleRoutes } from './routes/people';
import { pklRoutes } from './routes/pkl';
import { pklPublicRoutes } from './routes/pkl-public';
import { platformRoutes } from './routes/platform';
import { platformBillingSettingsRoutes } from './routes/platform-billing-settings';
import { platformCatalogRoutes } from './routes/platform-catalog';
import { platformCouponRoutes } from './routes/platform-coupons';
import { platformMessagingRoutes } from './routes/platform-messaging';
import { platformPaymentRoutes } from './routes/platform-payments';
import { platformReferenceRoutes } from './routes/platform-reference';
import { platformSchoolTemplateRoutes } from './routes/platform-school-template';
import { platformSiteRoutes } from './routes/platform-site';
import { platformSmtpRoutes } from './routes/platform-smtp';
import { platformStaffRoutes } from './routes/platform-staff';
import { platformSupportRoutes } from './routes/platform-support';
import { platformUserRoutes } from './routes/platform-users';
import { portalRoutes } from './routes/portal';
import { portalPublicRoutes } from './routes/portal-public';
import { promotionRoutes } from './routes/promotion';
import { recoveryRoutes } from './routes/recovery';
import { reportCardRoutes } from './routes/report-card';
import { reportCardNarrativeRoutes } from './routes/report-card-narratives';
import { reportCardResponseRoutes } from './routes/report-card-responses';
import { roleRoutes } from './routes/roles';
import { scheduleRoutes } from './routes/schedule';
import { lookupVerifiedHost, schoolDomainRoutes } from './routes/school-domains';
import { schoolIdentityRoutes } from './routes/school-identity';
import { schoolSettingsRoutes } from './routes/school-settings';
import { semesterRoutes } from './routes/semesters';
import { studentImportRoutes } from './routes/student-import';
import { studentTransferRoutes } from './routes/student-transfer';
import { subjectChoiceRoutes } from './routes/subject-choice';
import { supportRoutes } from './routes/support';
import { tahfidzRoutes } from './routes/tahfidz';
import { teacherImportRoutes } from './routes/teacher-import';
import { teachingPlanRoutes } from './routes/teaching-plan';
import { tlsAskRoutes } from './routes/tls-ask';
import { ukkRoutes } from './routes/ukk';
import { vocationalRoutes } from './routes/vocational';
import { type AuthLimits, authLimits, Throttle } from './throttle';
import { appVersion } from './version';

export { paymentConfig };

export async function buildApp(env: Env, deps: { dns?: DomainDns } = {}) {
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { level: 'info' },
    // request.ip = IP klien di balik Caddy/Next (lihat TRUST_PROXY_HOPS di env.ts); dipakai pembatas laju.
    trustProxy: trustProxyFor(env),
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // Pool aplikasi tunduk pada RLS. Pool platform melewatinya dan hanya dipakai
  // untuk pencarian keanggotaan dan alur platform (lihat identity/guards.ts).
  const tenantDb = createDb(env.DATABASE_URL);
  const platformDb = createDb(env.DATABASE_PLATFORM_URL);
  app.decorate('tenantDb', tenantDb.db);
  app.decorate('platformDb', platformDb.db);
  const hosts = createHostResolver((host) => lookupVerifiedHost(tenantDb.db, host));
  const isTrustedOrigin = dynamicOriginCheckerFor(env, hosts);
  app.decorate('hosts', hosts);
  app.decorate('throttle', new Throttle());
  app.decorate('authLimits', authLimits(env.NODE_ENV));
  app.decorate('auth', createAuth(env, tenantDb.db, hosts, platformDb.db));
  app.decorate('payments', new PaymentProviderResolver(platformDb.db, env.AUTH_SECRET, paymentConfig(env)));
  app.addHook('onClose', async () => {
    await Promise.all([tenantDb.pool.end(), platformDb.pool.end()]);
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof DomainError) {
      const details = error instanceof HttpError ? error.details : undefined;
      return reply
        .code(error.status)
        .send({ error: { code: error.code, message: error.message, ...details } });
    }
    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply
        .code(400)
        .send({ error: { code: 'validation', message: 'Data yang dikirim tidak valid.' } });
    }
    const status = (error as { statusCode?: number }).statusCode;
    if (status && status < 500) {
      return reply.code(status).send({ error: { code: 'request_error', message: (error as Error).message } });
    }
    request.log.error(error);
    return reply.code(500).send({ error: { code: 'internal', message: 'Terjadi kesalahan pada server.' } });
  });

  await app.register(helmet);
  await app.register(cors, {
    // Permintaan tanpa Origin (alat server) lolos; yang membawa Origin harus asal yang dipercaya.
    origin: async (origin: string | undefined) => !origin || (await isTrustedOrigin(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['content-type', 'x-school-id'],
  });
  await app.register(rateLimit, { max: 300, timeWindow: '1 minute' });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Edusync API',
        version: '0.0.0',
        description:
          'API platform manajemen sekolah Edusync. Endpoint sekolah memakai cookie sesi dan header `x-school-id`.',
      },
      tags: [
        { name: 'System', description: 'Status layanan' },
        { name: 'Identity', description: 'Akun dan keanggotaan' },
        { name: 'Academic', description: 'Data akademik' },
        { name: 'Finance', description: 'Keuangan sekolah: tarif, tagihan, kwitansi, dan laporan' },
        { name: 'Admissions', description: 'SPMB: periode, pendaftar, verifikasi, dan daftar ulang' },
        { name: 'Admissions (publik)', description: 'Pendaftaran SPMB tanpa login, lewat slug sekolah' },
        { name: 'Announcements', description: 'Pengumuman, agenda, dan umpan dasbor staf' },
        { name: 'Site', description: 'Profil situs publik sekolah' },
        {
          name: 'Situs sekolah (publik)',
          description: 'Beranda dan pengumuman sekolah tanpa login, lewat slug',
        },
        { name: 'Billing', description: 'Katalog, pendaftaran, dan pembayaran' },
        { name: 'Platform', description: 'Konsol staf Edusync' },
        { name: 'Support', description: 'Laporan (tiket bantuan) dari sekolah dan pemilik ke tim platform' },
      ],
    },
    transform: jsonSchemaTransform,
  });
  // Dokumentasi dibuat otomatis dari skema Zod pada setiap route.
  await app.register(scalar, { routePrefix: '/docs' });
  // Halaman Scalar menyalakan dirinya lewat skrip inline; CSP bawaan helmet (script-src 'self') memblokirnya.
  app.addHook('onSend', async (req, reply) => {
    if (req.url.startsWith('/docs')) {
      reply.header(
        'content-security-policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' https: 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https: data:; connect-src 'self'",
      );
    }
  });
  app.get('/openapi.json', { schema: { hide: true } }, async () => app.swagger());

  app.get(
    '/health',
    {
      schema: {
        tags: ['System'],
        summary: 'Cek proses hidup',
        response: { 200: z.object({ status: z.literal('ok') }) },
      },
    },
    async () => ({ status: 'ok' as const }),
  );

  // `/version` untuk operasional (cek deploy); `/v1/version` sama persis, dapat dijangkau web lewat proxy `/v1`.
  for (const path of ['/version', '/v1/version']) {
    app.get(
      path,
      {
        schema: {
          tags: ['System'],
          summary: 'Versi rilis dan commit yang sedang berjalan',
          description:
            'Publik. Versi dari package.json akar dan commit git singkat (null bila bukan checkout git).',
          response: { 200: z.object({ version: z.string(), commit: z.string().nullable() }) },
        },
      },
      async () => appVersion,
    );
  }

  app.get(
    '/ready',
    {
      schema: {
        tags: ['System'],
        summary: 'Cek kesiapan, termasuk koneksi database',
        response: {
          200: z.object({ status: z.literal('ready') }),
          503: z.object({ status: z.literal('unavailable') }),
        },
      },
    },
    async (_req, reply) => {
      try {
        await tenantDb.db.execute(sql`select 1`);
        return { status: 'ready' as const };
      } catch {
        return reply.code(503).send({ status: 'unavailable' as const });
      }
    },
  );

  app.get(
    '/v1/config',
    {
      schema: {
        tags: ['System'],
        summary: 'Pengaturan publik untuk web',
        description:
          'Domain dasar tempat sekolah diakses. Alamat sekolah adalah <alamat>.<baseDomain>, mis. smpit.localhost:3000.',
        response: { 200: z.object({ baseDomain: z.string() }) },
      },
    },
    async () => ({ baseDomain: env.APP_DOMAIN }),
  );

  await registerAuthRoutes(app, originMatcherFor(env));
  await app.register(recoveryRoutes, { env });
  await app.register(meRoutes);
  await app.register(academicYearRoutes);
  await app.register(billingRoutes, { env });
  await app.register(platformRoutes);
  await app.register(platformCatalogRoutes);
  await app.register(platformCouponRoutes);
  await app.register(platformBillingSettingsRoutes);
  await app.register(platformReferenceRoutes);
  await app.register(platformPaymentRoutes, { env });
  await app.register(platformSmtpRoutes, { env });
  await app.register(platformSiteRoutes);
  await app.register(platformSchoolTemplateRoutes);
  await app.register(platformStaffRoutes, { env });
  await app.register(platformSupportRoutes, { env });
  await app.register(supportRoutes, { env });
  await app.register(accountRoutes, { env });
  await app.register(memberRoutes);
  await app.register(roleRoutes);
  await app.register(academicStructureRoutes);
  await app.register(promotionRoutes);
  await app.register(councilMeetingRoutes);
  await app.register(cocurricularRoutes);
  await app.register(cocurricularProgramRoutes);
  await app.register(cocurricularAssessmentRoutes);
  await app.register(exportRoutes);
  await app.register(graduationRoutes);
  await app.register(peopleRoutes);
  await app.register(studentTransferRoutes);
  await app.register(subjectChoiceRoutes);
  await app.register(scheduleRoutes);
  await app.register(attendanceReportRoutes);
  await app.register(gateRoutes);
  await app.register(cardRoutes);
  await app.register(gateManualRoutes);
  await app.register(gateScanRoutes);
  await app.register(identityCodeRoutes);
  await app.register(lessonAttendanceRoutes);
  await app.register(letterRoutes);
  await app.register(extracurricularRoutes);
  await app.register(extracurricularCategoryRoutes);
  await app.register(gradingRoutes);
  await app.register(learningSupportRoutes);
  await app.register(reportCardRoutes);
  await app.register(reportCardNarrativeRoutes);
  await app.register(reportCardResponseRoutes);
  await app.register(financeRoutes);
  await app.register(financeDiscountRoutes);
  await app.register(financeLateFeeRoutes);
  await app.register(financePaymentMethodRoutes);
  await app.register(financeBankAccountRoutes);
  await app.register(financeAutoBillingRoutes);
  await app.register(financeGatewayRoutes, { env });
  await app.register(admissionRoutes);
  await app.register(admissionDocumentTypeRoutes);
  await app.register(admissionPublicRoutes);
  await app.register(liveRoutes);
  await app.register(announcementRoutes);
  await app.register(tahfidzRoutes);
  await app.register(pklRoutes);
  await app.register(pklPublicRoutes);
  await app.register(messagingRoutes, { env });
  await app.register(messagingBatchRoutes);
  await app.register(platformMessagingRoutes, { env });
  await app.register(platformUserRoutes);
  await app.register(schoolSettingsRoutes);
  await app.register(schoolIdentityRoutes);
  await app.register(examBankRoutes);
  await app.register(examRoomRoutes);
  await app.register(examProctorRoutes);
  await app.register(examParticipantNumberRoutes);
  await app.register(documentTemplateRoutes);
  await app.register(examRoutes);
  await app.register(examScoreRoutes);
  await app.register(portalExamsRoutes);
  await app.register(schoolDomainRoutes, { env, hosts, dns: deps.dns ?? systemDns });
  await app.register(tlsAskRoutes, { env, hosts });
  await app.register(semesterRoutes);
  await app.register(calendarRoutes);
  await app.register(curriculumRoutes);
  await app.register(curriculumStructureRoutes);
  await app.register(teachingPlanRoutes);
  await app.register(learningPlanRoutes);
  await app.register(learningReviewRoutes);
  await app.register(lessonJournalRoutes);
  await app.register(achievementCriteriaRoutes);
  await app.register(guardianRoutes);
  await app.register(studentImportRoutes);
  await app.register(teacherImportRoutes);
  await app.register(invitationRoutes, { env });
  await app.register(portalRoutes, { env });
  await app.register(portalPublicRoutes, { env });
  await app.register(passwordHelpRoutes, { env });
  await app.register(vocationalRoutes);
  await app.register(ukkRoutes);
  await app.register(announcementBroadcastRoutes);

  return app;
}

declare module 'fastify' {
  interface FastifyInstance {
    tenantDb: import('@edusync/db').Db;
    platformDb: import('@edusync/db').Db;
    auth: Auth;
    /** Penyelesai host domain sendiri terverifikasi (cache 60 detik). */
    hosts: HostResolver;
    /** Pembatas laju alur masuk dan pemulihan akun (memori proses). */
    throttle: Throttle;
    authLimits: AuthLimits;
    /** Penyedia pembayaran yang berlaku (pengaturan di database menimpa variabel lingkungan). */
    payments: PaymentProviderResolver;
  }
}
