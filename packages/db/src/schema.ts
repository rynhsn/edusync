import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const id = () => uuid('id').primaryKey().default(sql`uuidv7()`);
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

/** Yayasan. Sekolah tunggal tetap punya satu yayasan agar hanya ada satu model. */
export const foundation = pgTable('foundation', {
  id: id(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  createdAt: createdAt(),
});

/** Unit sekolah. Kunci tenant untuk RLS. */
export const school = pgTable(
  'school',
  {
    id: id(),
    foundationId: uuid('foundation_id')
      .notNull()
      .references(() => foundation.id),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    status: text('status', { enum: ['active', 'suspended'] })
      .notNull()
      .default('active'),
    timezone: text('timezone').notNull().default('Asia/Jakarta'),
    studentTier: text('student_tier').notNull().default('t300'),
    /** Paket (plan_preset.key) yang dipilih unit; kosong = harga per modul. Dipakai saat perpanjangan. */
    planPreset: text('plan_preset'),
    /** NPSN 8 digit. Wajib saat mendaftar; sekolah lama boleh kosong. Unik di seluruh platform bila terisi. */
    npsn: text('npsn'),
    /** Jenjang unit (`ref_education_profile.key`): satu unit satu jenjang. Kosong pada sekolah lama yang belum dipetakan. */
    educationProfile: text('education_profile').references(() => refEducationProfile.key),
    /** Alasan penangguhan: 'billing' dilepas otomatis saat tagihan lunas, 'staff' hanya oleh staf platform. */
    suspendedReason: text('suspended_reason', { enum: ['billing', 'staff'] }),
    /** Alasan yang ditulis staf (tampil ke pengguna sekolah dan pemilik); kosong untuk penangguhan karena tagihan. */
    suspendedNote: text('suspended_note'),
    /** Kapan sekolah ditangguhkan; kosong bila aktif. */
    suspendedAt: timestamp('suspended_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('school_foundation_idx').on(t.foundationId),
    uniqueIndex('school_npsn_uq').on(t.npsn).where(sql`${t.npsn} is not null`),
    check('school_npsn_ck', sql`${t.npsn} is null or ${t.npsn} ~ '^[0-9]{8}$'`),
  ],
);

export const academicYear = pgTable(
  'academic_year',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    startsOn: date('starts_on').notNull(),
    endsOn: date('ends_on').notNull(),
    isActive: boolean('is_active').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    unique('academic_year_school_name_uq').on(t.schoolId, t.name),
    unique('academic_year_school_id_uq').on(t.schoolId, t.id),
  ],
);

export const auditLog = pgTable(
  'audit_log',
  {
    id: id(),
    schoolId: uuid('school_id').references(() => school.id),
    actorId: text('actor_id'),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [index('audit_log_school_created_idx').on(t.schoolId, t.createdAt)],
);

/* ---------- Identitas (tabel Better Auth, global, tanpa RLS) ---------- */

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  /** Digit berawalan 62; opsional, belum dipakai untuk masuk. */
  phone: text('phone'),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Kode pemulihan kata sandi (email atau WhatsApp): satu kode aktif per pengguna dan saluran, hanya hash-nya yang disimpan. */
export const passwordResetOtp = pgTable(
  'password_reset_otp',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    channel: text('channel', { enum: ['email', 'whatsapp'] }).notNull(),
    codeHash: text('code_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [unique('password_reset_otp_user_channel_uq').on(t.userId, t.channel)],
);

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('session_user_idx').on(t.userId)],
);

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    password: text('password'),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('account_user_idx').on(t.userId)],
);

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Keanggotaan dan peran (per sekolah, tunduk pada RLS) ---------- */

/** Satu orang di satu unit. Satu orang boleh punya banyak peran lewat member_role. */
export const member = pgTable(
  'member',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    status: text('status', { enum: ['active', 'disabled'] })
      .notNull()
      .default('active'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('member_user_school_uq').on(t.userId, t.schoolId),
    index('member_school_idx').on(t.schoolId),
  ],
);

export const role = pgTable(
  'role',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    key: text('key').notNull(),
    name: text('name').notNull(),
    isSystem: boolean('is_system').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [unique('role_school_key_uq').on(t.schoolId, t.key)],
);

export const rolePermission = pgTable(
  'role_permission',
  {
    roleId: uuid('role_id')
      .notNull()
      .references(() => role.id, { onDelete: 'cascade' }),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    permission: text('permission').notNull(),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permission] })],
);

export const memberRole = pgTable(
  'member_role',
  {
    memberId: uuid('member_id')
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => role.id, { onDelete: 'cascade' }),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
  },
  (t) => [primaryKey({ columns: [t.memberId, t.roleId] })],
);

/* ---------- Outbox: pekerjaan latar belakang yang ditulis dalam transaksi bisnis ---------- */

/**
 * API menulis baris di sini dalam transaksi yang sama dengan perubahan datanya, sehingga pekerjaan
 * hanya ada bila datanya tersimpan. Worker memindahkannya ke antrean pg-boss.
 */
export const outbox = pgTable(
  'outbox',
  {
    id: id(),
    schoolId: uuid('school_id').references(() => school.id),
    queue: text('queue').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    status: text('status', { enum: ['pending', 'enqueued'] })
      .notNull()
      .default('pending'),
    createdAt: createdAt(),
    enqueuedAt: timestamp('enqueued_at', { withTimezone: true }),
  },
  (t) => [index('outbox_pending_idx').on(t.status, t.createdAt)],
);

/* ---------- Penagihan dan langganan (ditulis lewat peran platform; tenant hanya membaca entitlement) ---------- */

/** Harga yang dapat diubah tanpa deploy. Salinan awal ada di packages/contracts (DEFAULT_CATALOG). */
export const catalogItem = pgTable(
  'catalog_item',
  {
    kind: text('kind', { enum: ['base', 'module', 'tier'] }).notNull(),
    key: text('key').notNull(),
    name: text('name').notNull(),
    priceMonthly: integer('price_monthly').notNull(),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    /** Kunci modul yang menjadi syarat (hanya untuk kind=module). */
    requires: jsonb('requires').$type<string[]>().notNull().default([]),
    /** Batas siswa aktif (hanya untuk kind=tier); kosong = tanpa batas. */
    maxStudents: integer('max_students'),
    /** Pengali harga bulanan seluruh unit (hanya untuk kind=tier); 1 = tanpa pengali. */
    priceFactor: numeric('price_factor', { precision: 4, scale: 2, mode: 'number' }).notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.kind, t.key] })],
);

/** Pendaftaran yang menunggu pembayaran. Setelah dibayar, yayasan dan unit dibuat dari data ini. */
export const registration = pgTable(
  'registration',
  {
    id: id(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    foundationName: text('foundation_name').notNull(),
    period: text('period', { enum: ['monthly', 'yearly'] }).notNull(),
    units: jsonb('units')
      .$type<
        {
          name: string;
          slug: string;
          modules: string[];
          tier: string;
          preset?: string | null | undefined;
          npsn?: string;
          educationProfile?: string;
        }[]
      >()
      .notNull(),
    status: text('status', { enum: ['pending_payment', 'paid', 'expired'] })
      .notNull()
      .default('pending_payment'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    foundationId: uuid('foundation_id').references(() => foundation.id),
    createdAt: createdAt(),
  },
  (t) => [index('registration_user_idx').on(t.userId)],
);

/** Subdomain yang dipesan selama menunggu pembayaran. */
export const slugReservation = pgTable('slug_reservation', {
  slug: text('slug').primaryKey(),
  registrationId: uuid('registration_id')
    .notNull()
    .references(() => registration.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const invoice = pgTable(
  'invoice',
  {
    id: id(),
    registrationId: uuid('registration_id').references(() => registration.id),
    foundationId: uuid('foundation_id').references(() => foundation.id),
    amount: integer('amount').notNull(),
    currency: text('currency').notNull().default('IDR'),
    status: text('status', { enum: ['open', 'paid', 'expired', 'void'] })
      .notNull()
      .default('open'),
    provider: text('provider').notNull(),
    providerRef: text('provider_ref').notNull().unique(),
    paymentUrl: text('payment_url'),
    lines: jsonb('lines').$type<{ key: string; name: string; amount: number }[]>().notNull(),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index('invoice_registration_idx').on(t.registrationId)],
);

/** Setiap kabar dari penyedia pembayaran dicatat sekali; (provider, event_id) unik sehingga pengulangan aman. */
export const payment = pgTable(
  'payment',
  {
    id: id(),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => invoice.id),
    provider: text('provider').notNull(),
    eventId: text('event_id').notNull(),
    status: text('status').notNull(),
    amount: integer('amount').notNull(),
    raw: jsonb('raw').$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique('payment_provider_event_uq').on(t.provider, t.eventId)],
);

export const subscription = pgTable('subscription', {
  id: id(),
  foundationId: uuid('foundation_id')
    .notNull()
    .references(() => foundation.id),
  status: text('status', { enum: ['pending_payment', 'active', 'past_due', 'suspended', 'canceled'] })
    .notNull()
    .default('active'),
  period: text('period', { enum: ['monthly', 'yearly'] }).notNull(),
  currentPeriodStart: timestamp('current_period_start', { withTimezone: true }).notNull(),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

/** Modul yang aktif untuk satu unit. Modul inti tidak perlu baris di sini. */
export const entitlement = pgTable(
  'entitlement',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    moduleKey: text('module_key').notNull(),
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscription.id),
    validUntil: timestamp('valid_until', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.moduleKey] })],
);

/** Modul berbayar yang dimatikan sekolah sendiri (baris = mati). RLS entitlement menyembunyikannya dari peran aplikasi. */
export const schoolModuleOff = pgTable(
  'school_module_off',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    moduleKey: text('module_key').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.moduleKey] })],
);

/**
 * Kupon langganan platform. Hanya ditulis/dibaca peran platform. `code` selalu huruf besar (unik tanpa peduli
 * huruf besar/kecil). `usedCount` dinaikkan atomik di bawah kunci baris saat penebusan; CHECK menjaga kuota.
 */
export const coupon = pgTable(
  'coupon',
  {
    id: id(),
    code: text('code').notNull().unique(),
    description: text('description').notNull().default(''),
    kind: text('kind', { enum: ['percent', 'fixed'] }).notNull(),
    /** percent: 1..100; fixed: Rupiah. */
    value: integer('value').notNull(),
    /** Batas diskon (Rupiah), terutama untuk persen; null = tanpa batas. */
    maxDiscount: integer('max_discount'),
    appliesTo: text('applies_to', { enum: ['registration', 'renewal', 'both'] })
      .notNull()
      .default('both'),
    /** Batasi ke tingkat murid (kunci katalog) tertentu; kosong = semua. */
    tiers: jsonb('tiers').$type<string[]>().notNull().default([]),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    quotaTotal: integer('quota_total'),
    quotaPerHolder: integer('quota_per_holder'),
    usedCount: integer('used_count').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdBy: text('created_by'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('coupon_code_ck', sql`${t.code} = upper(${t.code}) and ${t.code} ~ '^[A-Z0-9_-]{3,40}$'`),
    check(
      'coupon_value_ck',
      sql`(${t.kind} = 'percent' and ${t.value} between 1 and 100) or (${t.kind} = 'fixed' and ${t.value} > 0)`,
    ),
    check('coupon_max_discount_ck', sql`${t.maxDiscount} is null or ${t.maxDiscount} > 0`),
    check('coupon_quota_ck', sql`${t.quotaTotal} is null or ${t.usedCount} <= ${t.quotaTotal}`),
    check('coupon_quota_per_holder_ck', sql`${t.quotaPerHolder} is null or ${t.quotaPerHolder} > 0`),
    check('coupon_used_ck', sql`${t.usedCount} >= 0`),
  ],
);

/** Penebusan kupon: satu per tagihan. `released` = tagihan batal/kedaluwarsa, kuota sudah dikembalikan. */
export const couponRedemption = pgTable(
  'coupon_redemption',
  {
    id: id(),
    couponId: uuid('coupon_id')
      .notNull()
      .references(() => coupon.id),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    foundationId: uuid('foundation_id').references(() => foundation.id),
    invoiceId: uuid('invoice_id')
      .notNull()
      .unique()
      .references(() => invoice.id),
    amount: integer('amount').notNull(),
    status: text('status', { enum: ['active', 'released'] })
      .notNull()
      .default('active'),
    createdAt: createdAt(),
    releasedAt: timestamp('released_at', { withTimezone: true }),
  },
  (t) => [
    index('coupon_redemption_coupon_idx').on(t.couponId),
    check('coupon_redemption_amount_ck', sql`${t.amount} > 0`),
  ],
);

/* ---------- Staf platform (operator Edusync, bukan anggota sekolah mana pun) ---------- */

export const platformStaff = pgTable('platform_staff', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['admin', 'read_only'] }).notNull(),
  createdAt: createdAt(),
});

/**
 * Undangan menjadi staf platform. Hanya hash token yang disimpan. Satu undangan tertunda per email
 * (indeks unik parsial). Tanpa RLS dan tertutup bagi peran aplikasi: hanya pool platform yang boleh menyentuhnya.
 */
export const staffInvitation = pgTable(
  'staff_invitation',
  {
    id: id(),
    email: text('email').notNull(),
    role: text('role', { enum: ['admin', 'read_only'] }).notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    invitedBy: text('invited_by').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    acceptedBy: text('accepted_by'),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('staff_invitation_pending_email_uq')
      .on(t.email)
      .where(sql`${t.acceptedAt} is null and ${t.revokedAt} is null`),
  ],
);

/**
 * Laporan (tiket bantuan) dari admin sekolah atau pemilik yayasan ke tim platform. Tanpa RLS dan tertutup bagi
 * peran aplikasi seperti staff_invitation: hanya pool platform yang menyentuhnya, dan rute API tenant
 * menyaring menurut sekolah/yayasan pengguna sendiri. `origin` memisahkan laporan panel sekolah (school_id)
 * dari laporan portal pemilik (foundation_id, school_id opsional sebagai rujukan).
 */
export const supportTicket = pgTable(
  'support_ticket',
  {
    id: id(),
    ticketNo: text('ticket_no')
      .notNull()
      .unique()
      .default(sql`'TKT-' || lpad(nextval('support_ticket_no_seq')::text, 6, '0')`),
    origin: text('origin', { enum: ['school', 'owner'] }).notNull(),
    schoolId: uuid('school_id').references(() => school.id, { onDelete: 'cascade' }),
    foundationId: uuid('foundation_id').references(() => foundation.id, { onDelete: 'cascade' }),
    createdBy: text('created_by').notNull(),
    creatorName: text('creator_name').notNull(),
    creatorEmail: text('creator_email').notNull(),
    subject: text('subject').notNull(),
    category: text('category', { enum: ['account', 'billing', 'bug', 'feature', 'data', 'other'] }).notNull(),
    priority: text('priority', { enum: ['low', 'normal', 'high', 'urgent'] })
      .notNull()
      .default('normal'),
    status: text('status', { enum: ['open', 'in_progress', 'waiting_reporter', 'resolved', 'closed'] })
      .notNull()
      .default('open'),
    assignedStaffId: text('assigned_staff_id').references(() => platformStaff.userId, {
      onDelete: 'set null',
    }),
    context: jsonb('context').$type<Record<string, unknown>>().notNull().default({}),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }).notNull().defaultNow(),
    lastMessageBySide: text('last_message_by_side', { enum: ['school', 'platform'] }).notNull(),
    /** Ada balasan platform yang belum dibuka pihak pelapor. */
    schoolUnread: boolean('school_unread').notNull().default(false),
    /** Ada aktivitas pelapor yang belum dibuka staf platform. */
    platformUnread: boolean('platform_unread').notNull().default(true),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index('support_ticket_school_idx').on(t.schoolId, t.lastMessageAt.desc()),
    index('support_ticket_foundation_idx').on(t.foundationId, t.lastMessageAt.desc()),
    index('support_ticket_status_idx').on(t.status, t.lastMessageAt.desc()),
    index('support_ticket_platform_unread_idx').on(t.lastMessageAt).where(sql`${t.platformUnread}`),
  ],
);

/** Isi percakapan laporan. `internal` = catatan khusus staf, tidak pernah tampil ke sekolah/pemilik. */
export const supportMessage = pgTable(
  'support_message',
  {
    id: id(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => supportTicket.id, { onDelete: 'cascade' }),
    authorUserId: text('author_user_id').notNull(),
    authorName: text('author_name').notNull(),
    authorSide: text('author_side', { enum: ['school', 'platform'] }).notNull(),
    body: text('body').notNull(),
    internal: boolean('internal').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index('support_message_ticket_idx').on(t.ticketId, t.createdAt)],
);

/** Pembatas email laporan: satu email per laporan, penerima, dan jenis (balasan/status) dalam 2 menit. */
export const supportEmailThrottle = pgTable(
  'support_email_throttle',
  {
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => supportTicket.id, { onDelete: 'cascade' }),
    recipient: text('recipient').notNull(),
    kind: text('kind').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.ticketId, t.recipient, t.kind] })],
);

/** Pemilik yayasan: mengurus langganan dan tagihan di alamat utama. Bukan peran sekolah. */
export const foundationOwner = pgTable(
  'foundation_owner',
  {
    foundationId: uuid('foundation_id')
      .notNull()
      .references(() => foundation.id),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.foundationId, t.userId] }),
    index('foundation_owner_user_idx').on(t.userId),
  ],
);

/** Undangan menjadi anggota unit. Token hanya dikirim lewat email; yang disimpan hanya hash-nya. */
export const invitation = pgTable(
  'invitation',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    email: text('email').notNull(),
    roles: jsonb('roles').$type<string[]>().notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    invitedBy: text('invited_by').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    /** Guru yang ditautkan ke akun penerima saat undangan diterima (opsional). */
    teacherId: uuid('teacher_id').references(() => teacher.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('invitation_school_idx').on(t.schoolId, t.email)],
);

/* ---------- Master data akademik (semua tabel tenant, dijaga RLS) ---------- */

/** Jurusan, peminatan, atau kompetensi keahlian. Opsional: sekolah tanpa jurusan tidak memakainya. */
export const program = pgTable(
  'program',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    code: text('code').notNull(),
    name: text('name').notNull(),
    /** Lama program dalam tahun (3 atau 4; SMK). Kosong = tidak ditentukan. */
    durationYears: integer('duration_years'),
    /** Kode tingkat akhir program (mis. XII atau XIII); kosong = tingkat dengan `sort` terbesar. */
    finalLevelCode: text('final_level_code'),
    createdAt: createdAt(),
  },
  (t) => [
    check('program_duration_years_ck', sql`${t.durationYears} is null or ${t.durationYears} in (3, 4)`),
    unique('program_school_code_uq').on(t.schoolId, t.code),
    unique('program_school_id_uq').on(t.schoolId, t.id),
  ],
);

/** Kelas pada satu tahun ajaran. Tingkat (`level`) ditulis bebas karena mengikuti kurikulum: "7", "X", "Kelas 1". */
export const classRoom = pgTable(
  'class_room',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    programId: uuid('program_id').references(() => program.id),
    name: text('name').notNull(),
    level: text('level').notNull(),
    /** Wali kelas (guru). Boleh kosong; rapor memakainya untuk hak akses dan tanda tangan. */
    homeroomTeacherId: uuid('homeroom_teacher_id').references(() => teacher.id),
    createdAt: createdAt(),
  },
  (t) => [
    unique('class_room_year_name_uq').on(t.schoolId, t.academicYearId, t.name),
    index('class_room_year_idx').on(t.academicYearId),
  ],
);

export const student = pgTable(
  'student',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    nis: text('nis'),
    nisn: text('nisn'),
    gender: text('gender', { enum: ['L', 'P'] }).notNull(),
    birthDate: date('birth_date'),
    birthPlace: text('birth_place'),
    /** Data Pelengkap Rapor. */
    familyStatus: text('family_status'),
    childOrder: integer('child_order'),
    previousSchool: text('previous_school'),
    admittedClass: text('admitted_class'),
    admittedOn: date('admitted_on'),
    nik: text('nik'),
    religion: text('religion', {
      enum: ['islam', 'christian', 'catholic', 'hindu', 'buddhist', 'confucian', 'other'],
    }),
    address: text('address'),
    /** Digit berawalan 62, sama dengan nomor wali. */
    phone: text('phone'),
    /** Disiapkan untuk login siswa/orang tua; belum dipakai untuk masuk. */
    email: text('email'),
    /** Siklus hidup siswa; perpindahan kelas ada di enrollment, bukan di sini. */
    status: text('status', { enum: ['active', 'graduated', 'transferred', 'dropped'] })
      .notNull()
      .default('active'),
    /** Foto untuk kartu cetak (`school_file`, kind student_photo); tidak publik. */
    photoFileId: uuid('photo_file_id').references(() => schoolFile.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => [
    unique('student_school_nis_uq').on(t.schoolId, t.nis),
    unique('student_school_nisn_uq').on(t.schoolId, t.nisn),
    uniqueIndex('student_school_nik_uq')
      .on(t.schoolId, t.nik)
      .where(sql`${t.nik} is not null and ${t.deletedAt} is null`),
    index('student_school_name_idx').on(t.schoolId, t.name),
    check('student_child_order_ck', sql`${t.childOrder} is null or ${t.childOrder} between 1 and 30`),
  ],
);

/** Siswa duduk di satu kelas per tahun ajaran. Pindah kelas = ubah baris ini; riwayat tahun lalu tetap. */
export const enrollment = pgTable(
  'enrollment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    createdAt: createdAt(),
  },
  (t) => [
    unique('enrollment_student_year_uq').on(t.studentId, t.academicYearId),
    index('enrollment_class_idx').on(t.classId),
  ],
);

/**
 * Mutasi murid (tahap 3C.1). `direction`: 'in' | 'out'; `kind`: 'transfer' | 'dropped' ('dropped' hanya untuk 'out'); CHECK di
 * migrasi 0101. Murid keluar mempertahankan `enrollment`; `departureDocument` = salinan dokumen rapor draf saat keluar.
 * FK komposit ke murid, tahun ajaran, dan kelas di SQL tangan 0101 (NO ACTION).
 */
export const studentTransfer = pgTable(
  'student_transfer',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id').notNull(),
    direction: text('direction', { enum: ['in', 'out'] }).notNull(),
    kind: text('kind', { enum: ['transfer', 'dropped'] })
      .notNull()
      .default('transfer'),
    effectiveOn: date('effective_on').notNull(),
    academicYearId: uuid('academic_year_id').notNull(),
    /** Rombel saat keluar, atau rombel penempatan saat masuk. */
    classId: uuid('class_id'),
    /** Kode alasan (daftar di kontrak, tanpa CHECK enum). */
    reason: text('reason').notNull(),
    reasonNote: text('reason_note'),
    counterpartSchoolName: text('counterpart_school_name'),
    counterpartNpsn: text('counterpart_npsn'),
    letterNumber: text('letter_number'),
    letterDate: date('letter_date'),
    /** Disiapkan untuk lampiran surat pindah; belum dipakai API. */
    documentFileId: uuid('document_file_id').references(() => schoolFile.id, { onDelete: 'set null' }),
    departureDocument: jsonb('departure_document'),
    /** Alasan penimpaan larangan semester genap tingkat akhir (hanya pemegang school:manage). */
    exceptionReason: text('exception_reason'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('student_transfer_school_id_uq').on(t.schoolId, t.id),
    index('student_transfer_student_idx').on(t.schoolId, t.studentId),
    index('student_transfer_year_direction_idx').on(t.schoolId, t.academicYearId, t.direction),
  ],
);

/**
 * Riwayat pindah rombel dalam satu tahun ajaran (tahap 3C.1). `enrollment.class_id` hanya menyimpan rombel kini. Baris hanya
 * untuk perpindahan nyata (rombel lama -> baru, atau dicabut = `toClassId` null), bukan penempatan pertama.
 */
export const enrollmentChange = pgTable(
  'enrollment_change',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id').notNull(),
    academicYearId: uuid('academic_year_id').notNull(),
    fromClassId: uuid('from_class_id'),
    toClassId: uuid('to_class_id'),
    effectiveOn: date('effective_on').notNull(),
    reason: text('reason'),
    actorId: text('actor_id'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('enrollment_change_school_id_uq').on(t.schoolId, t.id),
    index('enrollment_change_from_idx').on(t.schoolId, t.academicYearId, t.fromClassId),
    index('enrollment_change_to_idx').on(t.schoolId, t.academicYearId, t.toClassId),
    index('enrollment_change_student_idx').on(t.schoolId, t.studentId),
  ],
);

/**
 * Berita acara musyawarah dewan pendidik (tahap 3C.3). `minutes` dibekukan saat `status = 'final'` (rekap keputusan tertaut);
 * keputusan yang tertaut ke berita acara final terkunci. FK komposit, CHECK, dan RLS ada di migrasi 0103.
 */
export const councilMeeting = pgTable(
  'council_meeting',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id').notNull(),
    semesterId: uuid('semester_id'),
    classId: uuid('class_id'),
    kind: text('kind', { enum: ['promotion', 'graduation', 'other'] }).notNull(),
    title: text('title').notNull(),
    heldOn: date('held_on').notNull(),
    location: text('location'),
    chairName: text('chair_name'),
    secretaryName: text('secretary_name'),
    agenda: text('agenda'),
    summary: text('summary'),
    minutes: jsonb('minutes'),
    status: text('status', { enum: ['draft', 'final'] })
      .notNull()
      .default('draft'),
    finalizedAt: timestamp('finalized_at', { withTimezone: true }),
    finalizedBy: text('finalized_by'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('council_meeting_school_id_uq').on(t.schoolId, t.id),
    index('council_meeting_year_idx').on(t.schoolId, t.academicYearId),
  ],
);

/** Peserta berita acara: guru (opsional) atau nama bebas, peran dan jabatan. Terhapus bersama berita acaranya. */
export const councilMeetingAttendee = pgTable(
  'council_meeting_attendee',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    meetingId: uuid('meeting_id').notNull(),
    teacherId: uuid('teacher_id'),
    name: text('name').notNull(),
    positionTitle: text('position_title'),
    role: text('role', { enum: ['chair', 'secretary', 'member'] })
      .notNull()
      .default('member'),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [
    unique('council_meeting_attendee_school_id_uq').on(t.schoolId, t.id),
    index('council_meeting_attendee_meeting_idx').on(t.schoolId, t.meetingId),
  ],
);

/**
 * Kebijakan kelulusan per tahun ajaran (tahap 3C.4). Adanya baris = sekolah memakai alur kelulusan formal untuk tahun itu; tanpa
 * baris, keputusan `graduate` di wizard kenaikan berlaku seperti sebelumnya. `config` divalidasi zod di API
 * (`graduationConfigSchema`). FK komposit, CHECK, indeks unik (tahun, program), dan RLS ada di migrasi 0104.
 */
export const graduationPolicy = pgTable(
  'graduation_policy',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id').notNull(),
    programId: uuid('program_id'),
    config: jsonb('config').notNull(),
    configVersion: integer('config_version').notNull().default(1),
    sklNumberTemplate: text('skl_number_template'),
    announceOn: date('announce_on'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('graduation_policy_school_id_uq').on(t.schoolId, t.id)],
);

/** Ujian satuan pendidikan (tahap 3C.4). Bentuk (`form`) divalidasi API terhadap daftar di kontrak. */
export const schoolExam = pgTable(
  'school_exam',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id').notNull(),
    name: text('name').notNull(),
    form: text('form').notNull(),
    startsOn: date('starts_on'),
    endsOn: date('ends_on'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('school_exam_school_id_uq').on(t.schoolId, t.id),
    index('school_exam_year_idx').on(t.schoolId, t.academicYearId),
  ],
);

/** Nilai ujian satuan pendidikan per (ujian, murid, mapel), 0..100. */
export const schoolExamScore = pgTable(
  'school_exam_score',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    examId: uuid('exam_id').notNull(),
    studentId: uuid('student_id').notNull(),
    subjectId: uuid('subject_id').notNull(),
    value: numeric('value', { precision: 5, scale: 2, mode: 'number' }),
    note: text('note'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('school_exam_score_school_id_uq').on(t.schoolId, t.id),
    unique('school_exam_score_uq').on(t.examId, t.studentId, t.subjectId),
    index('school_exam_score_exam_idx').on(t.schoolId, t.examId, t.subjectId),
  ],
);

/**
 * Keputusan kelulusan per (tahun, murid) (tahap 3C.4). Saat `status = 'final'`, `transcript` membekukan nilai yang dipakai.
 * `promotionSynced`: keputusan kenaikan (`promotion_decision`) ditulis oleh penetapan ini. CHECK, FK komposit, dan indeks unik nomor
 * SKL/ijazah ada di migrasi 0104.
 */
export const graduationDecision = pgTable(
  'graduation_decision',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id').notNull(),
    studentId: uuid('student_id').notNull(),
    classId: uuid('class_id').notNull(),
    result: text('result', { enum: ['graduated', 'not_graduated', 'deferred'] }),
    status: text('status', { enum: ['draft', 'final'] })
      .notNull()
      .default('draft'),
    graduatedOn: date('graduated_on'),
    sklNumber: text('skl_number'),
    sklSeq: integer('skl_seq'),
    diplomaNumber: text('diploma_number'),
    transcript: jsonb('transcript'),
    meetingId: uuid('meeting_id'),
    note: text('note'),
    promotionSynced: boolean('promotion_synced').notNull().default(false),
    decidedBy: text('decided_by'),
    finalizedAt: timestamp('finalized_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('graduation_decision_school_id_uq').on(t.schoolId, t.id),
    unique('graduation_decision_student_uq').on(t.academicYearId, t.studentId),
    index('graduation_decision_year_idx').on(t.schoolId, t.academicYearId),
  ],
);

/**
 * Penanda partisipasi mapel per rombel (tahap 3B.1), SPARSE: baris ada hanya bila mapel itu di rombel itu diikuti murid yang
 * terdaftar saja (`mode = 'selected'`). Tanpa baris = semua murid rombel mengikuti (perilaku sebelumnya). Hanya baris ini yang
 * menyalakan fitur pilihan mapel. FK komposit di SQL tangan 0102.
 */
export const classSubjectParticipation = pgTable(
  'class_subject_participation',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    classId: uuid('class_id').notNull(),
    subjectId: uuid('subject_id').notNull(),
    mode: text('mode', { enum: ['selected'] })
      .notNull()
      .default('selected'),
    updatedBy: text('updated_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('class_subject_participation_school_id_uq').on(t.schoolId, t.id),
    unique('class_subject_participation_uq').on(t.classId, t.subjectId),
    index('class_subject_participation_class_idx').on(t.schoolId, t.classId),
  ],
);

/**
 * Murid mengambil mapel pada satu tahun ajaran (`semesterId` null) atau satu semester (tahap 3B.1). `source`: choice | religion |
 * arts | admin (CHECK di migrasi 0102). Dua indeks unik parsial ada di SQL tangan (tidak diwakili di sini).
 */
export const studentSubjectEnrollment = pgTable(
  'student_subject_enrollment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id').notNull(),
    subjectId: uuid('subject_id').notNull(),
    academicYearId: uuid('academic_year_id').notNull(),
    semesterId: uuid('semester_id'),
    source: text('source', { enum: ['choice', 'religion', 'arts', 'admin'] }).notNull(),
    note: text('note'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('student_subject_enrollment_school_id_uq').on(t.schoolId, t.id),
    index('student_subject_enrollment_year_subject_idx').on(t.schoolId, t.academicYearId, t.subjectId),
    index('student_subject_enrollment_student_idx').on(t.schoolId, t.studentId),
  ],
);

/**
 * Aturan pilihan mapel sekolah (tahap 3B.1): per (tahun, tingkat, program opsional, kelompok). `enforce` false (bawaan) = hanya
 * peringatan. Indeks unik ber-COALESCE dan FK komposit di SQL tangan 0102.
 */
export const subjectChoiceRule = pgTable(
  'subject_choice_rule',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id').notNull(),
    levelCode: text('level_code').notNull(),
    programId: uuid('program_id'),
    groupKey: text('group_key').notNull(),
    label: text('label').notNull(),
    minChoices: integer('min_choices'),
    maxChoices: integer('max_choices'),
    minOffered: integer('min_offered'),
    enforce: boolean('enforce').notNull().default(false),
    lockedFromSemesterId: uuid('locked_from_semester_id'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('subject_choice_rule_school_id_uq').on(t.schoolId, t.id),
    index('subject_choice_rule_year_idx').on(t.schoolId, t.academicYearId),
  ],
);

/** Mapel anggota aturan pilihan. FK ke aturan CASCADE, ke mapel NO ACTION (SQL tangan 0102). */
export const subjectChoiceRuleSubject = pgTable(
  'subject_choice_rule_subject',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    ruleId: uuid('rule_id').notNull(),
    subjectId: uuid('subject_id').notNull(),
  },
  (t) => [
    unique('subject_choice_rule_subject_school_id_uq').on(t.schoolId, t.id),
    unique('subject_choice_rule_subject_uq').on(t.ruleId, t.subjectId),
    index('subject_choice_rule_subject_subject_idx').on(t.schoolId, t.subjectId),
  ],
);

export const subject = pgTable(
  'subject',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    code: text('code').notNull(),
    name: text('name').notNull(),
    /** Mapel acuan platform asal salinan (adopsi); null untuk mapel buatan sekolah. */
    refSubjectId: uuid('ref_subject_id').references(() => refSubject.id, { onDelete: 'set null' }),
    /** Kelompok mapel: kunci `ref_subject_group` (FK di migrasi 0092). */
    subjectGroup: text('subject_group').references(() => refSubjectGroup.key),
    kind: text('kind', { enum: ['compulsory', 'elective', 'local_content', 'project', 'internship'] })
      .notNull()
      .default('compulsory'),
    religionVariant: text('religion_variant', {
      enum: ['islam', 'christian', 'catholic', 'hindu', 'buddhist', 'confucian', 'belief'],
    }),
    isLocalContent: boolean('is_local_content').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    unique('subject_school_code_uq').on(t.schoolId, t.code),
    index('subject_ref_subject_idx').on(t.schoolId, t.refSubjectId),
    check(
      'subject_kind_ck',
      sql`${t.kind} in ('compulsory', 'elective', 'local_content', 'project', 'internship')`,
    ),
  ],
);

/** Guru atau pegawai pengajar. `memberId` menautkan ke akun login bila orangnya punya akun. */
export const teacher = pgTable(
  'teacher',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    /** Gelar depan (mis. "Dr.", "Drs.", "Hj."). */
    titlePrefix: text('title_prefix'),
    /** Gelar belakang (mis. "S.Pd., M.Pd."). */
    titleSuffix: text('title_suffix'),
    /** Nama bergelar untuk semua tampilan dan dokumen: "Dr. Budi Santoso, S.Pd., M.Pd.". */
    fullName: text('full_name')
      .notNull()
      .generatedAlwaysAs(
        sql`coalesce(title_prefix || ' ', '') || name || coalesce(', ' || title_suffix, '')`,
      ),
    nip: text('nip'),
    memberId: uuid('member_id').references(() => member.id),
    status: text('status', { enum: ['active', 'inactive'] })
      .notNull()
      .default('active'),
    /** NIK 16 digit; dipakai untuk masuk dan pemulihan akun. Unik per sekolah bila terisi. */
    nik: text('nik'),
    /** NUPTK 16 digit; opsional (guru honorer sering belum punya). Unik per sekolah bila terisi. */
    nuptk: text('nuptk'),
    /** Digit berawalan 62, sama dengan siswa dan wali. */
    phone: text('phone'),
    email: text('email'),
    gender: text('gender', { enum: ['L', 'P'] }),
    birthPlace: text('birth_place'),
    birthDate: date('birth_date'),
    address: text('address'),
    religion: text('religion', {
      enum: ['islam', 'christian', 'catholic', 'hindu', 'buddhist', 'confucian', 'other'],
    }),
    /** Pendidikan terakhir (bebas, mis. "S1 Pendidikan Matematika"). */
    education: text('education'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('teacher_school_nip_uq').on(t.schoolId, t.nip),
    uniqueIndex('teacher_school_nuptk_uq').on(t.schoolId, t.nuptk).where(sql`${t.nuptk} is not null`),
    check('teacher_nuptk_ck', sql`${t.nuptk} is null or ${t.nuptk} ~ '^[0-9]{16}$'`),
    unique('teacher_member_uq').on(t.memberId),
    uniqueIndex('teacher_school_nik_uq').on(t.schoolId, t.nik).where(sql`${t.nik} is not null`),
    check('teacher_nik_ck', sql`${t.nik} is null or ${t.nik} ~ '^[0-9]{16}$'`),
    check('teacher_gender_ck', sql`${t.gender} is null or ${t.gender} in ('L', 'P')`),
  ],
);

/** Riwayat penugasan guru mapel di satu kelas: diisi oleh route penugasan setiap kali guru ditetapkan, diganti, atau dilepas. */
export const teachingAssignmentHistory = pgTable(
  'teaching_assignment_history',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    teacherId: uuid('teacher_id').references(() => teacher.id),
    previousTeacherId: uuid('previous_teacher_id').references(() => teacher.id),
    action: text('action', { enum: ['assigned', 'changed', 'released'] }).notNull(),
    actorId: text('actor_id'),
    createdAt: createdAt(),
  },
  (t) => [index('teaching_assignment_history_class_idx').on(t.schoolId, t.classId, t.createdAt)],
);

/** Riwayat wali kelas per kelas (pergantian di tengah tahun tetap terlacak). */
export const homeroomAssignmentHistory = pgTable(
  'homeroom_assignment_history',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    teacherId: uuid('teacher_id').references(() => teacher.id),
    previousTeacherId: uuid('previous_teacher_id').references(() => teacher.id),
    actorId: text('actor_id'),
    createdAt: createdAt(),
  },
  (t) => [index('homeroom_assignment_history_class_idx').on(t.schoolId, t.classId, t.createdAt)],
);

/**
 * Keputusan kenaikan kelas satu siswa pada akhir satu tahun ajaran (`academicYearId` = tahun yang ditutup). Diisi sebelum
 * penempatan; `appliedAt` terisi saat keputusan sudah diterapkan ke tahun berikutnya. FK komposit (school_id, x_id)
 * ada di migrasi 0088; `promotion_decision_from_class_fk` menjadi NO ACTION (menolak penghapusan kelas asal) di migrasi 0093.
 */
export const promotionDecision = pgTable(
  'promotion_decision',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    fromClassId: uuid('from_class_id')
      .notNull()
      .references(() => classRoom.id),
    decision: text('decision', { enum: ['promote', 'retain', 'graduate'] }).notNull(),
    toClassId: uuid('to_class_id').references(() => classRoom.id),
    note: text('note'),
    /** Alasan keputusan (mis. tinggal kelas), tindak lanjut, dan tanggal rapat dewan pendidik. */
    reason: text('reason'),
    followUp: text('follow_up'),
    meetingDate: date('meeting_date'),
    /** Berita acara yang membahas keputusan ini (tahap 3C.3); FK komposit di migrasi 0103. */
    meetingId: uuid('meeting_id'),
    decidedBy: text('decided_by'),
    decidedAt: timestamp('decided_at', { withTimezone: true }).notNull().defaultNow(),
    appliedAt: timestamp('applied_at', { withTimezone: true }),
  },
  (t) => [
    unique('promotion_decision_year_student_uq').on(t.academicYearId, t.studentId),
    index('promotion_decision_year_idx').on(t.schoolId, t.academicYearId),
    check('promotion_decision_decision_ck', sql`${t.decision} in ('promote', 'retain', 'graduate')`),
    check('promotion_decision_graduate_ck', sql`${t.decision} <> 'graduate' or ${t.toClassId} is null`),
  ],
);

/**
 * Alokasi jam pelajaran (JP) satu mapel pada satu tingkat di satu tahun ajaran; `programId` kosong = semua program.
 * Keunikan memakai indeks ber-COALESCE di migrasi 0089 (tidak diwakili di sini). FK komposit (school_id, x_id) ada di migrasi;
 * FK ke program dan mapel NO ACTION sejak migrasi 0093 (penghapusan jurusan/mapel yang masih beralokasi ditolak).
 */
export const curriculumSubjectAllocation = pgTable(
  'curriculum_subject_allocation',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    levelCode: text('level_code').notNull(),
    programId: uuid('program_id').references(() => program.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    weeklyPeriods: integer('weekly_periods'),
    yearlyPeriods: integer('yearly_periods'),
    /** JP kokurikuler tahunan (potongan JP mapel); weekly/yearly di atas berarti intrakurikuler. */
    cocurricularYearlyPeriods: integer('cocurricular_yearly_periods'),
    /** Durasi dalam minggu (mis. PKL). */
    weeks: integer('weeks'),
    note: text('note'),
    /** Label gabungan di rapor/leger/transkrip; mapel dengan label sama (tingkat+program sama) jadi satu baris. */
    reportGroup: text('report_group'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'curriculum_allocation_report_group_ck',
      sql`${t.reportGroup} is null or char_length(${t.reportGroup}) between 1 and 80`,
    ),
    index('curriculum_allocation_year_idx').on(t.schoolId, t.academicYearId),
    check('curriculum_allocation_weekly_ck', sql`${t.weeklyPeriods} is null or ${t.weeklyPeriods} >= 0`),
    check('curriculum_allocation_yearly_ck', sql`${t.yearlyPeriods} is null or ${t.yearlyPeriods} >= 0`),
    check(
      'curriculum_allocation_cocurricular_ck',
      sql`${t.cocurricularYearlyPeriods} is null or ${t.cocurricularYearlyPeriods} >= 0`,
    ),
    check('curriculum_allocation_weeks_ck', sql`${t.weeks} is null or ${t.weeks} >= 0`),
  ],
);

/** Kurikulum yang dipakai pada satu tingkat di satu tahun ajaran. */
export const schoolCurriculumVersion = pgTable(
  'school_curriculum_version',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    levelCode: text('level_code').notNull(),
    curriculumKey: text('curriculum_key')
      .notNull()
      .references(() => refCurriculum.key),
    effectiveFrom: date('effective_from'),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('school_curriculum_version_uq').on(t.academicYearId, t.levelCode),
    index('school_curriculum_version_year_idx').on(t.schoolId, t.academicYearId),
  ],
);

/**
 * Capaian pembelajaran (CP) milik sekolah per mapel dan fase (A-F). Berversi: mengubah CP yang sudah dipakai ATP terbit
 * membuat baris baru (`version` + 1, `supersedesId` = baris lama) dan menonaktifkan yang lama. FK komposit
 * (school_id, x_id) dan UNIQUE (school_id, id) ada di migrasi 0090.
 */
export const learningOutcome = pgTable(
  'learning_outcome',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    phase: text('phase').notNull(),
    code: text('code'),
    element: text('element'),
    description: text('description').notNull(),
    version: integer('version').notNull().default(1),
    supersedesId: uuid('supersedes_id'),
    active: boolean('active').notNull().default(true),
    createdBy: text('created_by'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('learning_outcome_subject_idx').on(t.schoolId, t.subjectId),
    check('learning_outcome_phase_ck', sql`${t.phase} in ('A', 'B', 'C', 'D', 'E', 'F')`),
    check(
      'learning_outcome_element_ck',
      sql`${t.element} is null or char_length(${t.element}) between 1 and 120`,
    ),
  ],
);

/** Tujuan pembelajaran (TP) di bawah satu CP; berversi seperti CP. */
export const learningObjective = pgTable(
  'learning_objective',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    outcomeId: uuid('outcome_id')
      .notNull()
      .references(() => learningOutcome.id),
    code: text('code'),
    description: text('description').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    version: integer('version').notNull().default(1),
    supersedesId: uuid('supersedes_id'),
    active: boolean('active').notNull().default(true),
    createdBy: text('created_by'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('learning_objective_outcome_idx').on(t.schoolId, t.outcomeId)],
);

/**
 * Alur tujuan pembelajaran (ATP) satu mapel pada satu tahun ajaran. `draft` boleh diubah; `published` terkunci dan
 * revisi lewat versi baru (`supersedesId`). Keunikan (mapel, tahun, nama, tingkat, versi) memakai indeks ber-COALESCE
 * di migrasi 0090.
 */
export const learningFlow = pgTable(
  'learning_flow',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    levelCode: text('level_code'),
    phase: text('phase'),
    name: text('name').notNull(),
    version: integer('version').notNull().default(1),
    supersedesId: uuid('supersedes_id'),
    status: text('status', { enum: ['draft', 'published'] })
      .notNull()
      .default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdBy: text('created_by'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('learning_flow_year_idx').on(t.schoolId, t.academicYearId, t.subjectId),
    check('learning_flow_status_ck', sql`${t.status} in ('draft', 'published')`),
    check('learning_flow_phase_ck', sql`${t.phase} is null or ${t.phase} in ('A', 'B', 'C', 'D', 'E', 'F')`),
  ],
);

/** Satu TP dalam urutan sebuah ATP, dengan alokasi minggu/JP/semester. Relasi lewat tabel ini, bukan jsonb. */
export const learningFlowItem = pgTable(
  'learning_flow_item',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    flowId: uuid('flow_id')
      .notNull()
      .references(() => learningFlow.id),
    objectiveId: uuid('objective_id')
      .notNull()
      .references(() => learningObjective.id),
    sortOrder: integer('sort_order').notNull().default(0),
    weeks: integer('weeks'),
    periods: integer('periods'),
    semesterId: uuid('semester_id').references(() => semester.id),
    note: text('note'),
  },
  (t) => [
    unique('learning_flow_item_uq').on(t.flowId, t.objectiveId),
    index('learning_flow_item_objective_idx').on(t.schoolId, t.objectiveId),
    check('learning_flow_item_weeks_ck', sql`${t.weeks} is null or ${t.weeks} >= 0`),
    check('learning_flow_item_periods_ck', sql`${t.periods} is null or ${t.periods} >= 0`),
  ],
);

/**
 * KKTP: kriteria ketercapaian per mapel, opsional per tingkat, program, dan TP (`objectiveId`; dipakai tahap penilaian
 * berikutnya, pemecah KKM mapel mengabaikannya). Mode numeric memakai `threshold`; interval/descriptor/rubric memakai
 * level di `achievement_rubric_level`. Keunikan cakupan memakai indeks ber-COALESCE di migrasi 0091; FK komposit
 * (school_id, x_id) dan UNIQUE (school_id, id) juga di sana.
 */
export const achievementCriteria = pgTable(
  'achievement_criteria',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    levelCode: text('level_code'),
    programId: uuid('program_id').references(() => program.id),
    objectiveId: uuid('objective_id').references(() => learningObjective.id),
    mode: text('mode', { enum: ['numeric', 'interval', 'descriptor', 'rubric'] }).notNull(),
    threshold: numeric('threshold', { precision: 5, scale: 2, mode: 'number' }),
    /** Batas predikat sendiri (dipakai bila `grading_setting.predicate_source` = criteria); kosong ketiganya atau A > B > C (CHECK 0138). */
    predicateA: integer('predicate_a'),
    predicateB: integer('predicate_b'),
    predicateC: integer('predicate_c'),
    note: text('note'),
    active: boolean('active').notNull().default(true),
    /** Aturan KKTP (0145): baris-baris satu aturan berbagi rule_id dan rule_name; null = KKTP satuan. */
    ruleId: uuid('rule_id'),
    ruleName: text('rule_name'),
    createdBy: text('created_by'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('achievement_criteria_subject_idx').on(t.schoolId, t.subjectId),
    check('achievement_criteria_mode_ck', sql`${t.mode} in ('numeric', 'interval', 'descriptor', 'rubric')`),
    check(
      'achievement_criteria_threshold_ck',
      sql`${t.threshold} is null or (${t.threshold} >= 0 and ${t.threshold} <= 100)`,
    ),
  ],
);

/** Level satu kriteria (interval, deskriptor, atau rubrik); rentang inklusif 0..100. */
export const achievementRubricLevel = pgTable(
  'achievement_rubric_level',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    criteriaId: uuid('criteria_id')
      .notNull()
      .references(() => achievementCriteria.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    descriptor: text('descriptor'),
    minScore: numeric('min_score', { precision: 5, scale: 2, mode: 'number' }),
    maxScore: numeric('max_score', { precision: 5, scale: 2, mode: 'number' }),
    isAchieved: boolean('is_achieved').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [
    index('achievement_rubric_level_criteria_idx').on(t.schoolId, t.criteriaId),
    check(
      'achievement_rubric_level_range_ck',
      sql`${t.minScore} is null or ${t.maxScore} is null or ${t.minScore} <= ${t.maxScore}`,
    ),
  ],
);

/** Guru mengampu satu mapel di satu kelas. */
export const teachingAssignment = pgTable(
  'teaching_assignment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    teacherId: uuid('teacher_id')
      .notNull()
      .references(() => teacher.id),
    createdAt: createdAt(),
  },
  (t) => [unique('teaching_assignment_uq').on(t.classId, t.subjectId)],
);

/**
 * Pengampu bersama: guru tambahan pada (kelas, mapel) yang sama dengan guru utama di `teaching_assignment`
 * (team teaching). Guru utama tetap satu; kode lama yang mengambil satu pengampu tidak berubah.
 */
export const teachingAssignmentCoTeacher = pgTable(
  'teaching_assignment_co_teacher',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    teacherId: uuid('teacher_id')
      .notNull()
      .references(() => teacher.id),
    /** Nama bagian yang diampu (mis. "Sistem Komputer"); hanya label. */
    partLabel: text('part_label'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('teaching_assignment_co_teacher_uq').on(t.classId, t.subjectId, t.teacherId),
    index('teaching_assignment_co_teacher_teacher_idx').on(t.schoolId, t.teacherId),
  ],
);

/** Wali murid. Satu wali bisa menaungi beberapa siswa (kakak-adik) lewat student_guardian. */
export const guardian = pgTable(
  'guardian',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    /** Nomor telepon/WhatsApp dalam bentuk digit berawalan kode negara (mis. 62812...). */
    phone: text('phone'),
    email: text('email'),
    /** NIK 16 digit; dipakai untuk masuk dan pemulihan akun. Unik per sekolah bila terisi. */
    nik: text('nik'),
    address: text('address'),
    /** Pekerjaan (bebas). */
    occupation: text('occupation'),
    createdAt: createdAt(),
  },
  (t) => [
    /** Sasaran FK komposit `report_card_response_guardian_fk` (SQL tangan 0097). */
    unique('guardian_school_id_uq').on(t.schoolId, t.id),
    index('guardian_school_name_idx').on(t.schoolId, t.name),
    uniqueIndex('guardian_school_nik_uq').on(t.schoolId, t.nik).where(sql`${t.nik} is not null`),
    check('guardian_nik_ck', sql`${t.nik} is null or ${t.nik} ~ '^[0-9]{16}$'`),
  ],
);

export const studentGuardian = pgTable(
  'student_guardian',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    guardianId: uuid('guardian_id')
      .notNull()
      .references(() => guardian.id),
    relation: text('relation', { enum: ['father', 'mother', 'guardian', 'other'] }).notNull(),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.studentId, t.guardianId] }),
    index('student_guardian_guardian_idx').on(t.guardianId),
  ],
);

/* ---------- Bank data kurikulum: acuan global (hanya baca) dan adopsi oleh sekolah ---------- */

/** Acuan kurikulum. Tanpa school_id: sama untuk semua sekolah, hanya ditulis lewat migrasi/peran platform. */
export const refCurriculum = pgTable('ref_curriculum', {
  key: text('key').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
});

export const refSubject = pgTable(
  'ref_subject',
  {
    id: id(),
    curriculumKey: text('curriculum_key')
      .notNull()
      .references(() => refCurriculum.key),
    /** Kelompok jenjang: sd, smp (termasuk MTs), sma (termasuk MA), smk. */
    levelGroup: text('level_group').notNull(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    sort: integer('sort').notNull().default(0),
    /** Kapan mapel acuan ini ditambahkan; dipakai membandingkan dengan waktu adopsi sekolah ("acuan baru"). */
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('ref_subject_uq').on(t.curriculumKey, t.levelGroup, t.code)],
);

/** Catatan kurikulum yang diadopsi sekolah (mapel disalin ke tabel subject, lalu bebas diubah). */
export const schoolCurriculum = pgTable(
  'school_curriculum',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    curriculumKey: text('curriculum_key')
      .notNull()
      .references(() => refCurriculum.key),
    levelGroup: text('level_group').notNull(),
    adoptedAt: timestamp('adopted_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.curriculumKey, t.levelGroup] })],
);

/** Semester dalam satu tahun ajaran. Tanggalnya di dalam tahun ajaran dan tidak saling tumpang tindih. */
export const semester = pgTable(
  'semester',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    name: text('name').notNull(),
    startsOn: date('starts_on').notNull(),
    endsOn: date('ends_on').notNull(),
    isActive: boolean('is_active').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [unique('semester_year_name_uq').on(t.academicYearId, t.name)],
);

/** Acara kalender akademik. Libur dan jeda mengurangi hari efektif; ujian dan kegiatan hanya penanda. */
export const calendarEvent = pgTable(
  'calendar_event',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    type: text('type', { enum: ['holiday', 'break', 'exam', 'activity'] }).notNull(),
    /**
     * Cakupan: seluruh sekolah, satu kelas, satu jurusan, atau satu tingkat (`level`, mis. "X"). Hanya cakupan sekolah yang
     * mengurangi hari efektif. CHECK kecocokan cakupan dan kolomnya di SQL tangan 0135.
     */
    scope: text('scope', { enum: ['school', 'class', 'program', 'level'] })
      .notNull()
      .default('school'),
    classId: uuid('class_id').references(() => classRoom.id),
    programId: uuid('program_id').references(() => program.id),
    /** Tingkat kelas (`class_room.level`) untuk cakupan `level`. */
    level: text('level'),
    title: text('title').notNull(),
    startsOn: date('starts_on').notNull(),
    endsOn: date('ends_on').notNull(),
    /**
     * Masa ujian (hanya tipe `exam`; CHECK di 0135). Kosong = penanda saja. `replace`: seluruh jam pelajaran kelas tercakup
     * diganti jadwal ujian; `overlap`: hanya jam pelajaran yang beririsan dengan ujian kelas itu pada tanggal itu.
     */
    scheduleMode: text('schedule_mode', { enum: ['replace', 'overlap'] }),
    /** Jam absensi gerbang khusus masa ujian (HH:MM); kosong = ikut kebijakan sekolah. */
    lateAfter: text('late_after'),
    departureFrom: text('departure_from'),
    /** Jenis ujian masa ini (dipakai ruang dan pengawas). */
    examTypeId: uuid('exam_type_id').references(() => examType.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('calendar_event_year_idx').on(t.academicYearId, t.startsOn)],
);

/** Paket siap pakai (kumpulan modul + tingkat siswa) yang dipilih saat mendaftar. Dikelola staf platform. */
export const planPreset = pgTable('plan_preset', {
  key: text('key').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  modules: jsonb('modules').$type<string[]>().notNull(),
  tier: text('tier').notNull().default('t300'),
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
  /** Harga paket per bulan (pengganti modul inti + isinya, sebelum pengali tingkat); null = hanya pilihan cepat tanpa diskon. */
  priceMonthly: integer('price_monthly'),
});

/** Pengaturan platform (mis. penyedia pembayaran). Nilai rahasia disimpan terenkripsi. Hanya peran platform. */
export const platformSetting = pgTable('platform_setting', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Gambar situs Edusync (ikon, logo, hero, OG) yang diatur staf platform. Satu baris per slot; tanpa RLS, tertutup bagi peran aplikasi. */
export const siteAsset = pgTable('site_asset', {
  key: text('key').primaryKey(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  data: bytea('data').notNull(),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Jadwal pelajaran dan absensi (modul berbayar; tabel tetap dijaga RLS) ---------- */

/** Jam pelajaran: nomor urut dan rentang waktunya. */
export const lessonPeriod = pgTable(
  'lesson_period',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    number: integer('number').notNull(),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique('lesson_period_number_uq').on(t.schoolId, t.number)],
);

/**
 * Satu sel jadwal: kelas + hari + jam pelajaran (+ lane) berisi satu mata pelajaran dan gurunya. Indeks unik mencegah bentrok di
 * tingkat database: satu kelas satu isi per jam per lane, dan satu guru satu sel biasa per jam (sel bergabung dijaga API).
 */
export const scheduleEntry = pgTable(
  'schedule_entry',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    teacherId: uuid('teacher_id')
      .notNull()
      .references(() => teacher.id),
    /** 1 = Senin … 6 = Sabtu. */
    weekday: integer('weekday').notNull(),
    periodId: uuid('period_id')
      .notNull()
      .references(() => lessonPeriod.id),
    /** Kosong = berlaku sepanjang tahun ajaran; terisi = khusus semester itu (keunikan per cakupan). */
    semesterId: uuid('semester_id').references(() => semester.id, { onDelete: 'cascade' }),
    /** Jalur paralel 0..9 (tahap 3B.3). 0 = bawaan; lane > 0 hanya untuk mapel berpenanda pilihan (dijaga API). */
    lane: smallint('lane').notNull().default(0),
    /** Kunci pertemuan gabungan lintas rombel (tahap 3B.3); kosong = sel biasa. Hanya pengelompokan, tanpa FK. */
    combinedKey: uuid('combined_key'),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('schedule_class_slot_year_lane_uq')
      .on(t.classId, t.weekday, t.periodId, t.lane)
      .where(sql`${t.semesterId} is null`),
    uniqueIndex('schedule_class_slot_sem_lane_uq')
      .on(t.semesterId, t.classId, t.weekday, t.periodId, t.lane)
      .where(sql`${t.semesterId} is not null`),
    uniqueIndex('schedule_teacher_slot_year_solo_uq')
      .on(t.academicYearId, t.teacherId, t.weekday, t.periodId)
      .where(sql`${t.semesterId} is null and ${t.combinedKey} is null`),
    uniqueIndex('schedule_teacher_slot_sem_solo_uq')
      .on(t.semesterId, t.teacherId, t.weekday, t.periodId)
      .where(sql`${t.semesterId} is not null and ${t.combinedKey} is null`),
    index('schedule_entry_combined_idx')
      .on(t.schoolId, t.combinedKey)
      .where(sql`${t.combinedKey} is not null`),
  ],
);

/* ---------- Absensi gerbang (tap kartu RFID), piket, dan absensi per jam pelajaran ---------- */

/** Kebijakan absensi gerbang, satu baris per sekolah. Jam dalam zona waktu sekolah (Asia/Jakarta), format HH:MM. */
export const attendancePolicy = pgTable('attendance_policy', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  /** Tap masuk setelah jam ini dihitung terlambat. */
  lateAfter: text('late_after').notNull().default('07:15'),
  /** Tap sejak jam ini dihitung pulang; sebelumnya dihitung masuk. */
  departureFrom: text('departure_from').notNull().default('12:00'),
  /** Tap kedua dari siswa yang sama dalam rentang ini diabaikan. */
  debounceSeconds: integer('debounce_seconds').notNull().default(30),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Perangkat kiosk. Kunci API hanya tampil sekali saat dibuat; yang disimpan hanya hash-nya. */
export const attendanceDevice = pgTable(
  'attendance_device',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    keyHash: text('key_hash').notNull(),
    keyPrefix: text('key_prefix').notNull(),
    active: boolean('active').notNull().default(true),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [unique('attendance_device_key_uq').on(t.keyHash)],
);

/**
 * Unit tambahan yang dilayani satu perangkat kiosk (selain sekolah asalnya di `attendance_device.school_id`),
 * supaya satu pembaca RFID bisa dipakai beberapa jenjang dalam satu lembaga. Kosong = hanya sekolah asal.
 * RLS mengikuti perangkat: hanya terlihat dari sekolah asal perangkat.
 */
export const attendanceDeviceSchool = pgTable(
  'attendance_device_school',
  {
    deviceId: uuid('device_id')
      .notNull()
      .references(() => attendanceDevice.id, { onDelete: 'cascade' }),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.deviceId, t.schoolId] }),
    index('attendance_device_school_idx').on(t.schoolId),
  ],
);

/**
 * Kode kartu RFID untuk kiosk (satu siswa boleh punya beberapa). Kode QR identitas siswa TIDAK di sini, melainkan di
 * `student_identity_code`.
 */
export const attendanceCard = pgTable(
  'attendance_card',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    kind: text('kind', { enum: ['rfid'] }).notNull(),
    code: text('code').notNull(),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    unique('attendance_card_code_uq').on(t.schoolId, t.code),
    index('attendance_card_student_idx').on(t.studentId),
  ],
);

/**
 * Kode identitas siswa yang dicetak sebagai QR di kartu (`ES1.<kode>`): satu kode aktif per siswa, tidak terikat modul
 * mana pun. Kode hanya MENGIDENTIFIKASI siswa; menu tempat kode dipindai yang menentukan tindakannya, dan pemindai
 * tetap butuh login + izin fiturnya sendiri. Membuat ulang kode mengganti isinya di tempat (`rotated_at` terisi) dan
 * langsung mencabut kode lama untuk semua fitur.
 */
export const studentIdentityCode = pgTable(
  'student_identity_code',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    createdAt: createdAt(),
    rotatedAt: timestamp('rotated_at', { withTimezone: true }),
  },
  (t) => [
    unique('student_identity_code_code_uq').on(t.schoolId, t.code),
    unique('student_identity_code_student_uq').on(t.studentId),
  ],
);

/** Catatan tap gerbang. Tidak boleh diubah atau dihapus (dijaga trigger); koreksi lewat absensi harian. */
export const tapEvent = pgTable(
  'tap_event',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    direction: text('direction', { enum: ['in', 'out'] }).notNull(),
    source: text('source', { enum: ['rfid', 'qr', 'manual'] }).notNull(),
    at: timestamp('at', { withTimezone: true }).notNull(),
    deviceId: uuid('device_id').references(() => attendanceDevice.id),
    /** Pengguna yang mencatat (baris lama dari absensi manual); tap kiosk kosong. */
    recordedBy: text('recorded_by'),
    /** Id dari perangkat untuk mencegah dobel saat tap offline dikirim ulang. */
    clientId: text('client_id'),
  },
  (t) => [
    unique('tap_event_client_uq').on(t.schoolId, t.clientId),
    index('tap_event_student_at_idx').on(t.studentId, t.at),
    index('tap_event_school_at_idx').on(t.schoolId, t.at),
  ],
);

/** Hasil absensi gerbang per siswa per tanggal, dihitung dari tap atau diisi manual oleh piket. */
export const dailyAttendance = pgTable(
  'daily_attendance',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    date: date('date').notNull(),
    checkInAt: timestamp('check_in_at', { withTimezone: true }),
    checkOutAt: timestamp('check_out_at', { withTimezone: true }),
    status: text('status', { enum: ['present', 'late', 'excused', 'sick', 'absent'] }).notNull(),
    note: text('note'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('daily_attendance_student_date_uq').on(t.studentId, t.date),
    index('daily_attendance_school_date_idx').on(t.schoolId, t.date),
  ],
);

/** Jadwal guru piket: siapa bertugas pada tanggal berapa. */
export const dutyRoster = pgTable(
  'duty_roster',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    date: date('date').notNull(),
    teacherId: uuid('teacher_id')
      .notNull()
      .references(() => teacher.id),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.date, t.teacherId] }),
    index('duty_roster_school_date_idx').on(t.schoolId, t.date),
  ],
);

/** Absensi per jam pelajaran (satu sel jadwal pada satu tanggal). `substitute` = diisi bukan oleh guru jadwalnya. */
export const lessonAttendance = pgTable(
  'lesson_attendance',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    scheduleEntryId: uuid('schedule_entry_id')
      .notNull()
      .references(() => scheduleEntry.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    date: date('date').notNull(),
    status: text('status', { enum: ['present', 'late', 'excused', 'sick', 'absent'] }).notNull(),
    note: text('note'),
    recordedBy: text('recorded_by').notNull(),
    substitute: boolean('substitute').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('lesson_attendance_uq').on(t.scheduleEntryId, t.studentId, t.date),
    index('lesson_attendance_school_date_idx').on(t.schoolId, t.date),
  ],
);

/* ---------- Ekstrakurikuler (modul `extracurricular`) ---------- */

/** Kategori bawaan (acuan awal; kategori sebenarnya dikelola sekolah di extracurricular_category). */
export const EXTRACURRICULAR_CATEGORIES = ['sport', 'art', 'religion', 'science', 'scout', 'other'] as const;

/** Kegiatan ekstrakurikuler. Pembina: guru sekolah (`coachTeacherId`) atau pelatih luar (`externalCoach`). */
export const extracurricular = pgTable(
  'extracurricular',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    /** Kunci kategori dari tabel extracurricular_category (dinamis per sekolah). */
    category: text('category').notNull().default('other'),
    description: text('description'),
    coachTeacherId: uuid('coach_teacher_id').references(() => teacher.id),
    externalCoach: text('external_coach'),
    /** 1 = Senin … 7 = Minggu. */
    weekday: integer('weekday'),
    startsAt: text('starts_at'),
    endsAt: text('ends_at'),
    location: text('location'),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('extracurricular_school_name_uq').on(t.schoolId, t.name)],
);

/** Anggota ekstrakurikuler per tahun ajaran. */
export const extracurricularMember = pgTable(
  'extracurricular_member',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    extracurricularId: uuid('extracurricular_id')
      .notNull()
      .references(() => extracurricular.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    joinedOn: date('joined_on').notNull().default(sql`current_date`),
  },
  (t) => [
    unique('extracurricular_member_uq').on(t.extracurricularId, t.studentId, t.academicYearId),
    index('extracurricular_member_student_idx').on(t.studentId),
  ],
);

/** Satu pertemuan (latihan) ekstrakurikuler pada satu tanggal. */
export const extracurricularSession = pgTable(
  'extracurricular_session',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    extracurricularId: uuid('extracurricular_id')
      .notNull()
      .references(() => extracurricular.id),
    date: date('date').notNull(),
    topic: text('topic'),
    recordedBy: text('recorded_by').notNull(),
  },
  (t) => [unique('extracurricular_session_uq').on(t.extracurricularId, t.date)],
);

/** Absensi anggota pada satu pertemuan. */
export const extracurricularAttendance = pgTable(
  'extracurricular_attendance',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => extracurricularSession.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    status: text('status', { enum: ['present', 'excused', 'sick', 'absent'] }).notNull(),
    note: text('note'),
    recordedBy: text('recorded_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('extracurricular_attendance_uq').on(t.sessionId, t.studentId)],
);

/** Predikat ekstrakurikuler per siswa per semester (bahan rapor). */
export const extracurricularAssessment = pgTable(
  'extracurricular_assessment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    extracurricularId: uuid('extracurricular_id')
      .notNull()
      .references(() => extracurricular.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    predicate: text('predicate', { enum: ['A', 'B', 'C', 'D'] }).notNull(),
    note: text('note'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('extracurricular_assessment_uq').on(t.extracurricularId, t.studentId, t.semesterId)],
);

/** Pengaturan penilaian sekolah: KKM dan batas predikat (nilai minimal A, B, C). Satu baris per sekolah. */
export const gradingSetting = pgTable('grading_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  kkm: integer('kkm').notNull().default(75),
  predicateA: integer('predicate_a').notNull().default(90),
  predicateB: integer('predicate_b').notNull().default(80),
  predicateC: integer('predicate_c').notNull().default(70),
  /** Mode perhitungan nilai akhir: `weighted_average`, `percentage`, `simple_average` (CHECK di migrasi 0092). */
  calculationMode: text('calculation_mode', { enum: ['weighted_average', 'percentage', 'simple_average'] })
    .notNull()
    .default('weighted_average'),
  /** Aturan agregasi ketercapaian TP (K4): NULL (= mean) | 'mean' | 'latest' | 'max'. CHECK di migrasi 0098. */
  objectiveAggregation: text('objective_aggregation'),
  /** Kebijakan nilai remedial (K8): NULL (= record_only) | 'record_only' | 'replace_latest' | 'max' | 'cap_at_criteria' | 'mean_with_original'. CHECK di migrasi 0100. */
  remedialPolicy: text('remedial_policy'),
  /** Sumber predikat: NULL (= school) | 'school' | 'criteria' (batas predikat KKTP mapel bila diisi). CHECK di migrasi 0138. */
  predicateSource: text('predicate_source'),
  /** Ambang nilai penuh aturan impor e-Rapor: NULL (= 100) | 1..100. Hanya tanda di layar; tidak dibekukan. CHECK di migrasi 0139. */
  eraporFullScore: integer('erapor_full_score'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Salinan beku konfigurasi nilai satu semester (migrasi 0094; rancangan: docs/rancangan-pembekuan-konfigurasi-nilai.md).
 * Tidak ada baris = semester mengikuti konfigurasi hidup; ada baris = semester beku dan memakai salinan ini. `components` dan
 * `criteria` berbentuk `FrozenComponent[]` dan `FrozenCriteria[]` (packages/contracts/src/grading-config.ts, `config_version` 1).
 * FK komposit ke `semester(school_id, id)` ON DELETE CASCADE dan CHECK `calculation_mode`/`origin` hanya ada di migrasi.
 */
export const semesterGradingConfig = pgTable('semester_grading_config', {
  semesterId: uuid('semester_id').primaryKey(),
  schoolId: uuid('school_id')
    .notNull()
    .references(() => school.id),
  kkm: integer('kkm').notNull(),
  predicateA: integer('predicate_a').notNull(),
  predicateB: integer('predicate_b').notNull(),
  predicateC: integer('predicate_c').notNull(),
  calculationMode: text('calculation_mode', {
    enum: ['weighted_average', 'percentage', 'simple_average'],
  }).notNull(),
  components: jsonb('components').$type<unknown>().notNull(),
  criteria: jsonb('criteria').$type<unknown>().notNull().default([]),
  /** Kriteria per TP beku (tahap 3.3), kolom TERPISAH dari `criteria` (skema baca v1 mewajibkan objectiveId null). Sparse: '[]'. */
  objectiveCriteria: jsonb('objective_criteria').$type<unknown>().notNull().default([]),
  /** Aturan agregasi TP beku; NULL = 'mean'. */
  objectiveAggregation: text('objective_aggregation'),
  /** Kebijakan nilai remedial beku (tahap 3.5); NULL = 'record_only'. Sparse: hanya terisi bila bukan bawaan. */
  remedialPolicy: text('remedial_policy'),
  /** Sumber predikat beku (0138); NULL = 'school'. Sparse: hanya terisi bila bukan bawaan. */
  predicateSource: text('predicate_source'),
  configVersion: integer('config_version').notNull().default(1),
  origin: text('origin', {
    enum: ['finalize', 'semester_closed', 'sync', 'backfill', 'manual'],
  }).notNull(),
  frozenBy: text('frozen_by'),
  frozenAt: timestamp('frozen_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Komponen penilaian berbobot (Tugas, Ulangan Harian, UTS, UAS, ...). Bobot dinormalisasi saat nilai akhir dihitung. */
export const gradeComponent = pgTable(
  'grade_component',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    weight: integer('weight').notNull(),
    sort: integer('sort').notNull().default(0),
    /** 'summative' (bawaan) | 'formative'. Formatif tidak pernah masuk nilai akhir (rancangan fase 3, bagian 3.1). */
    category: text('category').notNull().default('summative'),
    /** Bawaan true; CHECK mengunci komponen formatif ke false. Komponen sumatif boleh dikeluarkan dari nilai akhir. */
    includeInFinal: boolean('include_in_final').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    unique('grade_component_school_name_uq').on(t.schoolId, t.name),
    check('grade_component_category_ck', sql`${t.category} in ('formative', 'summative')`),
    check('grade_component_final_ck', sql`${t.category} = 'summative' or ${t.includeInFinal} = false`),
  ],
);

/** Satu penilaian (ulangan, tugas, ...) untuk satu kelas dan mapel pada satu semester. */
export const assessment = pgTable(
  'assessment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    componentId: uuid('component_id')
      .notNull()
      .references(() => gradeComponent.id),
    teacherId: uuid('teacher_id').references(() => teacher.id),
    title: text('title').notNull(),
    date: date('date').notNull(),
    maxScore: integer('max_score').notNull().default(100),
    /** Ujian asal bila penilaian ini dikirim dari modul ujian (satu penilaian per kelas peserta). */
    examId: uuid('exam_id').references(() => exam.id, { onDelete: 'set null' }),
    /** NULL | 'initial' (asesmen awal/diagnostik). Penilaian 'initial' tidak pernah masuk nilai akhir. */
    purpose: text('purpose'),
    /** NULL | 'material' | 'end_of_semester'; hanya bermakna pada komponen sumatif. */
    summativeScope: text('summative_scope'),
    /** Teknik asesmen dari daftar kontrak; tanpa CHECK di DB (daftar acuan bisa berubah). */
    technique: text('technique'),
    /** Penanda grup penilaian kembar lintas rombel (3B.5); NULL = penilaian biasa. Tanpa FK, kesesuaian dijaga API. */
    twinKey: uuid('twin_key'),
    /** Bagian mapel yang dinilai (pengampu bersama), mis. "Sistem Komputer"; NULL = tanpa bagian. Hanya label. */
    partLabel: text('part_label'),
    /** Kunci nilai (0140): terisi = skor dan data penilaian tidak bisa diubah sampai dibuka dengan password. */
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    lockedBy: text('locked_by'),
    createdAt: createdAt(),
  },
  (t) => [
    index('assessment_scope_idx').on(t.classId, t.subjectId, t.semesterId),
    index('assessment_twin_idx').on(t.schoolId, t.twinKey).where(sql`${t.twinKey} is not null`),
    uniqueIndex('assessment_exam_class_uq').on(t.examId, t.classId).where(sql`${t.examId} is not null`),
    unique('assessment_school_id_uq').on(t.schoolId, t.id),
    check('assessment_purpose_ck', sql`${t.purpose} is null or ${t.purpose} = 'initial'`),
    check(
      'assessment_scope_ck',
      sql`${t.summativeScope} is null or ${t.summativeScope} in ('material', 'end_of_semester')`,
    ),
  ],
);

/** Skor siswa pada satu penilaian. `value` kosong berarti belum diisi. */
export const score = pgTable(
  'score',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    assessmentId: uuid('assessment_id')
      .notNull()
      .references(() => assessment.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    value: numeric('value', { precision: 6, scale: 2, mode: 'number' }),
    note: text('note'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('score_assessment_student_uq').on(t.assessmentId, t.studentId)],
);

/**
 * Kaitan penilaian <-> tujuan pembelajaran (TP), many-to-many (tahap 3.3). Satu skor penilaian berlaku untuk semua TP yang
 * dikaitkan (K5). FK komposit (school_id, x_id) di SQL tangan 0098: ke penilaian ON DELETE CASCADE, ke TP NO ACTION (hapus TP
 * yang dikaitkan ditolak). Drizzle tidak memodelkan FK komposit ini.
 */
export const assessmentObjective = pgTable(
  'assessment_objective',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    assessmentId: uuid('assessment_id').notNull(),
    objectiveId: uuid('objective_id').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.assessmentId, t.objectiveId], name: 'assessment_objective_pk' }),
    index('assessment_objective_objective_idx').on(t.schoolId, t.objectiveId),
  ],
);

/**
 * Keputusan guru atas ketercapaian TP satu siswa pada satu semester (override). BUKAN hasil hitung: ketercapaian dihitung saat
 * dibaca dari skor; baris ini hanya menimpa status (`achieved` bukan null) atau menambah label level dan catatan. FK komposit ke
 * semester, kelas, mapel, siswa, dan TP di SQL tangan 0098 (NO ACTION).
 */
export const studentObjectiveAchievement = pgTable(
  'student_objective_achievement',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id').notNull(),
    classId: uuid('class_id').notNull(),
    subjectId: uuid('subject_id').notNull(),
    studentId: uuid('student_id').notNull(),
    objectiveId: uuid('objective_id').notNull(),
    achieved: boolean('achieved'),
    levelLabel: text('level_label'),
    note: text('note'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('student_objective_achievement_uq').on(t.semesterId, t.studentId, t.objectiveId),
    index('student_objective_achievement_scope_idx').on(t.schoolId, t.semesterId, t.classId, t.subjectId),
    check(
      'student_objective_achievement_some_ck',
      sql`${t.achieved} is not null or ${t.levelLabel} is not null or ${t.note} is not null`,
    ),
  ],
);

/**
 * Pendampingan belajar (tahap 3.5): satu kegiatan remedial atau pengayaan pada kelas-mapel-semester. FK komposit ke semester,
 * kelas, mapel, dan guru di SQL tangan 0100 (NO ACTION). Pengayaan tidak menghasilkan skor yang memengaruhi nilai.
 */
export const learningSupport = pgTable(
  'learning_support',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id').notNull(),
    classId: uuid('class_id').notNull(),
    subjectId: uuid('subject_id').notNull(),
    /** 'remedial' | 'enrichment' (CHECK di migrasi). */
    kind: text('kind').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    startsOn: date('starts_on'),
    endsOn: date('ends_on'),
    teacherId: uuid('teacher_id'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('learning_support_school_id_uq').on(t.schoolId, t.id),
    index('learning_support_scope_idx').on(t.schoolId, t.semesterId, t.classId, t.subjectId),
  ],
);

/** TP sasaran pendampingan (many-to-many). FK komposit di SQL tangan 0100: ke pendampingan CASCADE, ke TP NO ACTION. */
export const learningSupportObjective = pgTable(
  'learning_support_objective',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    supportId: uuid('support_id').notNull(),
    objectiveId: uuid('objective_id').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.supportId, t.objectiveId], name: 'learning_support_objective_pk' }),
    index('learning_support_objective_objective_idx').on(t.schoolId, t.objectiveId),
  ],
);

/** Murid peserta pendampingan. `status`: planned | in_progress | completed | cancelled (CHECK di migrasi). */
export const learningSupportParticipant = pgTable(
  'learning_support_participant',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    supportId: uuid('support_id').notNull(),
    studentId: uuid('student_id').notNull(),
    status: text('status').notNull().default('planned'),
    outcomeNote: text('outcome_note'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('learning_support_participant_uq').on(t.supportId, t.studentId),
    index('learning_support_participant_student_idx').on(t.schoolId, t.studentId),
  ],
);

/**
 * Percobaan remedial per (penilaian, murid, percobaan ke-n). Skor ASLI di `score.value` tidak pernah ditimpa; dorong nilai ujian
 * mengubah skor asli saja dan percobaan tetap. FK komposit di SQL tangan 0100: penilaian dan murid NO ACTION (rute hapus penilaian
 * menghapus percobaannya secara eksplisit), pendampingan SET NULL pada `support_id`.
 */
export const scoreRemedialAttempt = pgTable(
  'score_remedial_attempt',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    assessmentId: uuid('assessment_id').notNull(),
    studentId: uuid('student_id').notNull(),
    supportId: uuid('support_id'),
    attemptNo: integer('attempt_no').notNull(),
    value: numeric('value', { precision: 6, scale: 2, mode: 'number' }),
    takenOn: date('taken_on').notNull(),
    note: text('note'),
    recordedBy: text('recorded_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique('score_remedial_attempt_uq').on(t.assessmentId, t.studentId, t.attemptNo),
    index('score_remedial_attempt_assessment_idx').on(t.schoolId, t.assessmentId),
  ],
);

/* ---------- Rapor (modul `grades`) ---------- */

/** Pengaturan rapor sekolah: penanda tangan, alamat, deskripsi capaian per predikat, dan tampilan peringkat. */
export const reportSetting = pgTable('report_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  principalName: text('principal_name'),
  principalNip: text('principal_nip'),
  city: text('city'),
  address: text('address'),
  descA: text('desc_a')
    .notNull()
    .default('Menunjukkan penguasaan yang sangat baik pada seluruh capaian pembelajaran.'),
  descB: text('desc_b')
    .notNull()
    .default('Menunjukkan penguasaan yang baik pada sebagian besar capaian pembelajaran.'),
  descC: text('desc_c')
    .notNull()
    .default(
      'Menunjukkan penguasaan yang cukup pada capaian pembelajaran; perlu peningkatan pada beberapa bagian.',
    ),
  descD: text('desc_d')
    .notNull()
    .default('Perlu bimbingan lebih lanjut untuk mencapai capaian pembelajaran.'),
  showRank: boolean('show_rank').notNull().default(false),
  /** Tampilkan bagian deskripsi kokurikuler pada PDF rapor (bawaan mati; K12). */
  showCocurricular: boolean('show_cocurricular').notNull().default(false),
  /** Tampilkan bagian tanggapan orang tua/wali pada PDF rapor (bawaan mati; K12). */
  showGuardianResponse: boolean('show_guardian_response').notNull().default(false),
  /** Jendela tanggapan wali sejak finalisasi, dalam hari (1..365); NULL = tanpa batas (K9). */
  responseWindowDays: integer('response_window_days').default(30),
  /** Narasi rapor dari TP (tahap 3.4): TP per sisi tinggi/rendah (1..5, bawaan 2). */
  narrativeMaxItems: integer('narrative_max_items').notNull().default(2),
  /** Templat kalimat narasi memuat `{tp}`; NULL = templat bawaan di kontrak. CHECK di SQL tangan 0099. */
  narrativeHighTemplate: text('narrative_high_template'),
  narrativeLowTemplate: text('narrative_low_template'),
  /** Templat rapor sementara (ATS): kolom, judul, penanda tangan; bentuk divalidasi zod di API. NULL = belum diatur. */
  interimTemplate: jsonb('interim_template'),
  reportLayout: jsonb('report_layout'),
  /** Tata letak rapor sementara bawaan dari template platform; dipakai bila `interimTemplate` belum punya `layout`. */
  interimLayout: jsonb('interim_layout'),
  /** Mapel rapor sekolah (unduhan "pilih mapel"), mis. yang tidak dicetak di e-Rapor; NULL = belum diatur (semua mapel). */
  schoolReportSubjects: uuid('school_report_subjects').array(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Rapor satu siswa pada satu semester. `snapshot` menyimpan dokumen beku saat status `final`. */
export const reportCard = pgTable(
  'report_card',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    homeroomNote: text('homeroom_note'),
    /** Kehadiran rapor yang diisi tangan (ketiganya terisi atau ketiganya kosong); kosong = dihitung dari absensi harian. */
    attendanceSick: integer('attendance_sick'),
    attendanceExcused: integer('attendance_excused'),
    attendanceAbsent: integer('attendance_absent'),
    status: text('status', { enum: ['draft', 'final'] })
      .notNull()
      .default('draft'),
    finalizedAt: timestamp('finalized_at', { withTimezone: true }),
    finalizedBy: text('finalized_by'),
    snapshot: jsonb('snapshot'),
    /** Versi bentuk `snapshot` (1 = bentuk awal); rapor lama tetap dirender menurut versinya. */
    schemaVersion: integer('schema_version').notNull().default(1),
    /** Kunci templat render rapor (per jenjang); kosong = templat bawaan. */
    templateKey: text('template_key'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('report_card_semester_student_uq').on(t.semesterId, t.studentId),
    index('report_card_class_idx').on(t.classId, t.semesterId),
    check(
      'report_card_attendance_ck',
      sql`(${t.attendanceSick} is null and ${t.attendanceExcused} is null and ${t.attendanceAbsent} is null) or (${t.attendanceSick} >= 0 and ${t.attendanceExcused} >= 0 and ${t.attendanceAbsent} >= 0)`,
    ),
  ],
);

/**
 * Deskripsi kokurikuler dan catatan perkembangan Fase A per siswa per semester (bagian v2 snapshot, tahap 3.2). Tabel terpisah
 * dari `report_card` supaya baris `report_card` sekolah lama tidak berubah bentuk. Bertahan lewat buka kembali.
 * FK komposit ke semester dan siswa (SQL tangan 0097, NO ACTION).
 */
export const reportCardSection = pgTable(
  'report_card_section',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    cocurricularNote: text('cocurricular_note'),
    developmentNote: text('development_note'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('report_card_section_uq').on(t.semesterId, t.studentId),
    index('report_card_section_student_idx').on(t.schoolId, t.studentId),
  ],
);

/**
 * Deskripsi capaian manual per siswa-mapel-semester (tahap 3.2; narasi otomatis dari TP = tahap 3.4). Teks manual menang atas
 * deskripsi dari predikat saat dokumen disusun. Bertahan lewat buka kembali. `generated_hash` dicadangkan untuk tahap 3.4.
 *
 * FK komposit ke semester, kelas, mapel, dan siswa (`report_subject_narrative_*_fk`, SQL tangan 0097, NO ACTION); Drizzle tidak
 * memodelkan FK komposit ini.
 */
export const reportSubjectNarrative = pgTable(
  'report_subject_narrative',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    text: text('text').notNull(),
    generatedHash: text('generated_hash'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('report_subject_narrative_uq').on(t.semesterId, t.studentId, t.subjectId),
    index('report_subject_narrative_class_idx').on(t.schoolId, t.semesterId, t.classId, t.subjectId),
  ],
);

/**
 * Tanggapan orang tua/wali atas rapor FINAL (tahap 3.2). Bukan bagian snapshot: ditumpangkan saat baca. `snapshot_version` =
 * versi riwayat `report_card_snapshot` (peristiwa `finalized` terakhir) saat ditulis; setelah buka kembali dan finalisasi ulang
 * tanggapan itu ditandai berasal dari versi lama. Tidak dihapus oleh buka kembali.
 *
 * FK komposit ke semester, siswa, dan wali (`report_card_response_*_fk`, SQL tangan 0097, NO ACTION): wali yang punya tanggapan
 * tidak dapat dihapus.
 */
export const reportCardResponse = pgTable(
  'report_card_response',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    guardianId: uuid('guardian_id')
      .notNull()
      .references(() => guardian.id),
    text: text('text').notNull(),
    snapshotVersion: integer('snapshot_version'),
    recordedBy: text('recorded_by').notNull(),
    recordedByKind: text('recorded_by_kind', { enum: ['guardian', 'staff'] }).notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('report_card_response_uq').on(t.semesterId, t.studentId, t.guardianId),
    index('report_card_response_student_idx').on(t.schoolId, t.studentId, t.semesterId),
  ],
);

/**
 * Riwayat finalisasi dan buka kembali rapor per siswa. Buka kembali menghapus `report_card.snapshot`, tetapi setiap snapshot
 * yang pernah difinalkan tetap tersimpan di sini (versi naik 1 tiap peristiwa).
 *
 * FK komposit ke semester, siswa, dan kelas (`report_card_snapshot_{semester,student,class}_fk`, SQL tangan 0087, diubah ke
 * ON DELETE NO ACTION oleh 0095) menolak penghapusan induk selama arsip masih ada; Drizzle tidak memodelkan FK komposit ini.
 */
export const reportCardSnapshot = pgTable(
  'report_card_snapshot',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
    version: integer('version').notNull(),
    kind: text('kind', { enum: ['finalized', 'reopened'] }).notNull(),
    schemaVersion: integer('schema_version').notNull().default(1),
    snapshot: jsonb('snapshot'),
    actorId: text('actor_id'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('report_card_snapshot_version_uq').on(t.semesterId, t.studentId, t.version),
    index('report_card_snapshot_student_idx').on(t.schoolId, t.studentId, t.semesterId),
  ],
);

/* ---------- Keuangan sekolah (modul `finance`) ---------- */

/** Tagihan sekolah milik tenant; berbeda dari tagihan langganan platform (`invoice` di packages/billing). */
export const FIN_FEE_KINDS = ['monthly', 'semester', 'one_time', 'yearly'] as const;
export const FIN_FEE_SCOPES = ['all', 'class', 'student'] as const;
/** Kunci metode bawaan yang diisi malas untuk sekolah tanpa baris `fin_payment_method`. */
export const FIN_PAYMENT_METHODS = ['cash', 'transfer', 'other'] as const;

/** Jenis biaya (SPP, uang gedung, seragam, ...). */
export const finFeeType = pgTable(
  'fin_fee_type',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    kind: text('kind', { enum: FIN_FEE_KINDS }).notNull(),
    /** Cakupan penugasan: `all` = semua siswa, `class` = kelas di `fin_fee_target`, `student` = siswa di `fin_fee_target`. */
    scope: text('scope', { enum: FIN_FEE_SCOPES }).notNull().default('all'),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('fin_fee_type_school_name_uq').on(t.schoolId, t.name)],
);

/** Sasaran penugasan jenis biaya bercakupan `class` (isi `classId`) atau `student` (isi `studentId`). */
export const finFeeTarget = pgTable(
  'fin_fee_target',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    feeTypeId: uuid('fee_type_id')
      .notNull()
      .references(() => finFeeType.id, { onDelete: 'cascade' }),
    classId: uuid('class_id').references(() => classRoom.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id').references(() => student.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [
    unique('fin_fee_target_class_uq').on(t.feeTypeId, t.classId),
    unique('fin_fee_target_student_uq').on(t.feeTypeId, t.studentId),
    check('fin_fee_target_one_ck', sql`(${t.classId} is null) <> (${t.studentId} is null)`),
  ],
);

/**
 * Midtrans milik sekolah sendiri (uang masuk ke rekening sekolah, bukan platform). Kunci server disimpan terenkripsi
 * (`encryptSecret` dengan AUTH_SECRET); tidak pernah dikembalikan lewat API.
 */
export const finGatewaySetting = pgTable('fin_gateway_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  enabled: boolean('enabled').notNull().default(false),
  mode: text('mode', { enum: ['sandbox', 'production'] })
    .notNull()
    .default('sandbox'),
  merchantId: text('merchant_id'),
  clientKey: text('client_key'),
  serverKeyEnc: text('server_key_enc'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Transaksi online (Midtrans) untuk membayar satu atau beberapa tagihan siswa. `orderId` unik global (dipakai webhook). */
export const finOnlineCharge = pgTable(
  'fin_online_charge',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    orderId: text('order_id').notNull(),
    /** Tagihan yang dibayar beserta nominal masing-masing: [{ invoiceId, amount }]. */
    items: jsonb('items').$type<{ invoiceId: string; amount: number }[]>().notNull(),
    total: integer('total').notNull(),
    status: text('status', { enum: ['pending', 'paid', 'failed'] })
      .notNull()
      .default('pending'),
    paymentUrl: text('payment_url'),
    paymentId: uuid('payment_id').references(() => finPayment.id),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
  },
  (t) => [
    unique('fin_online_charge_order_uq').on(t.orderId),
    index('fin_online_charge_student_idx').on(t.studentId),
    check('fin_online_charge_total_ck', sql`${t.total} > 0`),
  ],
);

/**
 * Templat kartu cetak (kartu siswa RFID atau kartu ujian). Tata letak = daftar elemen berkoordinat milimeter di
 * atas kanvas `widthMm` x `heightMm`; bentuknya: `cardLayoutSchema` di packages/contracts.
 */
export const cardTemplate = pgTable(
  'card_template',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    kind: text('kind', { enum: ['student', 'exam'] }).notNull(),
    name: text('name').notNull(),
    widthMm: integer('width_mm').notNull().default(86),
    heightMm: integer('height_mm').notNull().default(54),
    backgroundFileId: uuid('background_file_id').references(() => schoolFile.id, { onDelete: 'set null' }),
    elements: jsonb('elements').$type<Record<string, unknown>[]>().notNull().default([]),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('card_template_name_uq').on(t.schoolId, t.kind, t.name),
    check('card_template_size_ck', sql`${t.widthMm} between 20 and 300 and ${t.heightMm} between 20 and 300`),
  ],
);

/** Tarif per tahun ajaran, jenis biaya, dan tingkat (`level` kosong = semua tingkat). Rupiah bulat. */
export const finFeePlan = pgTable(
  'fin_fee_plan',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    feeTypeId: uuid('fee_type_id')
      .notNull()
      .references(() => finFeeType.id),
    level: text('level'),
    amount: integer('amount').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique('fin_fee_plan_uq').on(t.academicYearId, t.feeTypeId, t.level).nullsNotDistinct(),
    check('fin_fee_plan_amount_ck', sql`${t.amount} >= 0`),
  ],
);

/** Tagihan siswa. Status bayar tidak disimpan; dihitung dari `fin_payment_item` kwitansi yang tidak batal. */
export const finInvoice = pgTable(
  'fin_invoice',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    feeTypeId: uuid('fee_type_id')
      .notNull()
      .references(() => finFeeType.id),
    /** TTTT-BB untuk biaya bulanan; `S1`/`S2` untuk biaya semester; `C01`.. (atau `S1C01`..) untuk cicilan; kosong untuk lainnya. */
    period: text('period'),
    title: text('title').notNull(),
    amount: integer('amount').notNull(),
    discount: integer('discount').notNull().default(0),
    discountReason: text('discount_reason'),
    dueDate: date('due_date').notNull(),
    status: text('status', { enum: ['open', 'void'] })
      .notNull()
      .default('open'),
    voidReason: text('void_reason'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique('fin_invoice_uq').on(t.studentId, t.academicYearId, t.feeTypeId, t.period).nullsNotDistinct(),
    index('fin_invoice_year_idx').on(t.academicYearId, t.studentId),
    check('fin_invoice_amount_ck', sql`${t.amount} >= 0`),
    check('fin_invoice_discount_ck', sql`${t.discount} >= 0 and ${t.discount} <= ${t.amount}`),
  ],
);

/** Kwitansi. Nomor unik per sekolah; kwitansi batal tetap ada (`voidedAt`) tetapi tidak dihitung. */
export const finPayment = pgTable(
  'fin_payment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    receiptNo: text('receipt_no').notNull(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    paidAt: timestamp('paid_at', { withTimezone: true }).notNull().defaultNow(),
    /** Kunci metode dari `fin_payment_method` sekolah (dinamis; kunci nonaktif tetap sah untuk riwayat). */
    method: text('method').notNull(),
    total: integer('total').notNull(),
    note: text('note'),
    recordedBy: text('recorded_by').notNull(),
    voidedAt: timestamp('voided_at', { withTimezone: true }),
    voidedBy: text('voided_by'),
    voidReason: text('void_reason'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('fin_payment_receipt_uq').on(t.schoolId, t.receiptNo),
    index('fin_payment_student_idx').on(t.studentId),
    index('fin_payment_paid_idx').on(t.schoolId, t.paidAt),
    check('fin_payment_total_ck', sql`${t.total} > 0`),
  ],
);

/** Rincian kwitansi: berapa yang dibayarkan untuk tiap tagihan. */
export const finPaymentItem = pgTable(
  'fin_payment_item',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => finPayment.id),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => finInvoice.id),
    amount: integer('amount').notNull(),
  },
  (t) => [
    index('fin_payment_item_payment_idx').on(t.paymentId),
    index('fin_payment_item_invoice_idx').on(t.invoiceId),
    check('fin_payment_item_amount_ck', sql`${t.amount} > 0`),
  ],
);

/** Pencacah nomor kwitansi per sekolah per tahun. Ditambah atomik di transaksi pembuatan kwitansi. */
export const finCounter = pgTable(
  'fin_counter',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    year: integer('year').notNull(),
    last: integer('last').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.year] })],
);

/* ---------- Pesan ke wali murid (WhatsApp) ---------- */

/** Pengaturan pesan per sekolah. Satu baris per sekolah; tanpa baris berarti nilai bawaan dan pesan mati. */
export const msgSetting = pgTable('msg_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  /** Saklar utama sekolah. Mati = tak ada pesan yang dibuat. */
  enabled: boolean('enabled').notNull().default(false),
  /** Jeda acak antar pesan (detik) agar nomor tidak tampak seperti robot. */
  delayMinSeconds: integer('delay_min_seconds').notNull().default(5),
  delayMaxSeconds: integer('delay_max_seconds').notNull().default(15),
  /** Pesan hanya dikirim di dalam jendela waktu ini (Asia/Jakarta, HH:MM); di luarnya ditahan. */
  windowStart: text('window_start').notNull().default('06:00'),
  windowEnd: text('window_end').notNull().default('20:00'),
  /** Jam pengingat "belum tiba" (HH:MM); null = nonaktif. */
  absentNoticeAt: text('absent_notice_at').default('09:00'),
  /** Teks pembuka/penutup semua pesan sekolah (beberapa baris, boleh format WhatsApp); null = tanpa. Dipasang saat kirim. */
  headerText: text('header_text'),
  footerText: text('footer_text'),
  /** Batas pesan langsung/siaran per hari (00:00 waktu sekolah); dibatasi `dailyLimitMax` platform (migrasi 0115). */
  dailyLimit: integer('daily_limit').notNull().default(200),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Templat pesan per peristiwa. Tanpa baris, templat bawaan dari packages/contracts dipakai dan peristiwa mati. */
export const msgTemplate = pgTable(
  'msg_template',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    /** arrival, departure, absent, skipped_class, payment, overdue, report_card. */
    eventKey: text('event_key').notNull(),
    body: text('body').notNull(),
    enabled: boolean('enabled').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.eventKey] })],
);

/**
 * Sambungan WhatsApp sebuah sekolah. API menulis `desiredState` (permintaan pengguna); worker menjalankan
 * kliennya dan menulis `status`, `qr`, dan `phone` (lewat peran platform).
 */
export const waAccount = pgTable('wa_account', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  desiredState: text('desired_state', { enum: ['on', 'off'] })
    .notNull()
    .default('off'),
  status: text('status', { enum: ['disconnected', 'connecting', 'qr', 'ready', 'failed'] })
    .notNull()
    .default('disconnected'),
  /** Isi QR untuk dipindai dari ponsel (hanya saat status 'qr'). */
  qr: text('qr'),
  /** Nomor yang tersambung (digit, kode negara). */
  phone: text('phone'),
  /** Diisi API bila pengguna memilih tautan dengan kode (tanpa QR); worker lalu meminta kode untuk nomor ini. */
  pairingPhone: text('pairing_phone'),
  /** Kode tautan 8 karakter dari WhatsApp (hanya saat status 'qr' dan `pairingPhone` terisi). */
  pairingCode: text('pairing_code'),
  lastError: text('last_error'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Kredensial sesi Baileys per sekolah (migrasi 0113). Satu baris per kunci; `value` terenkripsi (AES-256-GCM, kunci
 * turunan AUTH_SECRET). Hanya worker (peran platform) yang membaca/menulis; peran aplikasi tidak punya akses.
 */
export const waAuthState = pgTable(
  'wa_auth_state',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    key: text('key').notNull(),
    value: text('value').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.key] })],
);

/** Antrean dan riwayat pesan keluar. Satu baris per penerima per peristiwa. */
export const msgMessage = pgTable(
  'msg_message',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    eventKey: text('event_key').notNull(),
    studentId: uuid('student_id').references(() => student.id),
    guardianId: uuid('guardian_id').references(() => guardian.id),
    toPhone: text('to_phone').notNull(),
    body: text('body').notNull(),
    status: text('status', { enum: ['queued', 'sending', 'sent', 'failed', 'skipped'] })
      .notNull()
      .default('queued'),
    /** Alasan dilewati atau pesan galat terakhir. */
    detail: text('detail'),
    attempts: integer('attempts').notNull().default(0),
    /** Mencegah pesan ganda untuk peristiwa yang sama (mis. arrival:{student}:{tanggal}:{guardian}). */
    dedupeKey: text('dedupe_key'),
    /** Batch asal (pesan langsung/siaran); null = pesan peristiwa/uji. FK komposit di SQL tangan 0115. */
    batchId: uuid('batch_id'),
    /** Penerima staf (guru); guardianId untuk wali. FK komposit di SQL tangan 0115. */
    teacherId: uuid('teacher_id'),
    /** Urutan klaim dispatcher: 0 peristiwa/uji, 1 pesan langsung, 2 siaran. */
    priority: smallint('priority').notNull().default(0),
    notBefore: timestamp('not_before', { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    unique('msg_message_dedupe_uq').on(t.schoolId, t.dedupeKey),
    index('msg_message_queue_idx').on(t.status, t.notBefore),
    index('msg_message_school_created_idx').on(t.schoolId, t.createdAt),
    index('msg_message_batch_idx').on(t.batchId, t.status),
  ],
);

/** Satu pengiriman ke banyak penerima (migrasi 0115). `selection` = pemilih penerima apa adanya, untuk audit. */
export const msgBatch = pgTable(
  'msg_batch',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    kind: text('kind', { enum: ['direct', 'broadcast'] }).notNull(),
    title: text('title').notNull(),
    bodyTemplate: text('body_template').notNull(),
    selection: jsonb('selection').$type<Record<string, unknown>>().notNull(),
    recipientCount: integer('recipient_count').notNull(),
    excluded: jsonb('excluded')
      .$type<{ noPhone: number; invalid: number; duplicate: number; optedOut: number }>()
      .notNull()
      .default({ noPhone: 0, invalid: 0, duplicate: 0, optedOut: 0 }),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    cancelledBy: text('cancelled_by'),
    /** Lampiran (migrasi 0116); null = pesan teks saja. FK komposit di SQL tangan 0116. */
    attachmentId: uuid('attachment_id'),
    /** Pengumuman yang disiarkan (migrasi 0117); null untuk pesan langsung. FK komposit + unik parsial di SQL tangan 0117. */
    announcementId: uuid('announcement_id'),
  },
  (t) => [
    unique('msg_batch_school_id_uq').on(t.schoolId, t.id),
    index('msg_batch_school_created_idx').on(t.schoolId, t.createdAt),
  ],
);

/** Nomor wali yang menolak siaran (migrasi 0117). Kunci nomor ternormalisasi, sama dengan dedupe pesan. */
export const msgOptOut = pgTable(
  'msg_opt_out',
  {
    id: uuid('id').notNull().default(sql`uuidv7()`),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    phone: text('phone').notNull(),
    guardianId: uuid('guardian_id'),
    source: text('source', { enum: ['staff', 'portal'] })
      .notNull()
      .default('staff'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ name: 'msg_opt_out_pk', columns: [t.schoolId, t.phone] }),
    unique('msg_opt_out_id_uq').on(t.id),
  ],
);

/** Lampiran pesan langsung (migrasi 0116). `data` null setelah dibersihkan worker (`purgedAt`); metadata tetap. */
export const msgAttachment = pgTable(
  'msg_attachment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    fileName: text('file_name').notNull(),
    mime: text('mime', { enum: ['application/pdf', 'image/jpeg', 'image/png'] }).notNull(),
    size: integer('size').notNull(),
    sha256: text('sha256').notNull(),
    data: bytea('data'),
    purgedAt: timestamp('purged_at', { withTimezone: true }),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique('msg_attachment_school_id_uq').on(t.schoolId, t.id),
    index('msg_attachment_school_created_idx').on(t.schoolId, t.createdAt),
  ],
);

/** Templat pesan langsung milik sekolah (yang bawaan ada di packages/contracts). */
export const msgDirectTemplate = pgTable(
  'msg_direct_template',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    body: text('body').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('msg_direct_template_school_id_uq').on(t.schoolId, t.id),
    unique('msg_direct_template_name_uq').on(t.schoolId, t.name),
  ],
);

/* ---------- Tahfidz dan ibadah (modul `tahfidz`) ---------- */

/** Halaqah (kelompok setoran hafalan) dengan satu musyrif/pembina. */
export const halaqah = pgTable(
  'halaqah',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    name: text('name').notNull(),
    mentorTeacherId: uuid('mentor_teacher_id').references(() => teacher.id),
    scheduleNote: text('schedule_note'),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('halaqah_year_name_uq').on(t.academicYearId, t.name)],
);

/** Satu siswa berada di paling banyak satu halaqah per tahun ajaran. */
export const halaqahMember = pgTable(
  'halaqah_member',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    halaqahId: uuid('halaqah_id')
      .notNull()
      .references(() => halaqah.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    createdAt: createdAt(),
  },
  (t) => [
    unique('halaqah_member_student_year_uq').on(t.studentId, t.academicYearId),
    index('halaqah_member_halaqah_idx').on(t.halaqahId),
  ],
);

/** Target hafalan per siswa per semester (jumlah ayat baru/ziyadah dan ayat murajaah). */
export const hafalanTarget = pgTable(
  'hafalan_target',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    ziyadahAyahs: integer('ziyadah_ayahs').notNull().default(0),
    murajaahAyahs: integer('murajaah_ayahs').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('hafalan_target_uq').on(t.studentId, t.semesterId)],
);

/** Satu setoran: rentang ayat (surah:ayat sampai surah:ayat) pada satu tanggal. Nomor surah 1..114 dari packages/contracts. */
export const hafalanEntry = pgTable(
  'hafalan_entry',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    halaqahId: uuid('halaqah_id').references(() => halaqah.id),
    date: date('date').notNull(),
    kind: text('kind', { enum: ['ziyadah', 'murajaah'] }).notNull(),
    surahFrom: integer('surah_from').notNull(),
    ayahFrom: integer('ayah_from').notNull(),
    surahTo: integer('surah_to').notNull(),
    ayahTo: integer('ayah_to').notNull(),
    quality: text('quality', { enum: ['fluent', 'fair', 'repeat'] })
      .notNull()
      .default('fluent'),
    note: text('note'),
    recordedBy: text('recorded_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('hafalan_entry_student_date_idx').on(t.studentId, t.date)],
);

/** Butir ibadah yang dipantau (mis. Dhuha, puasa Senin-Kamis). */
export const ibadahItem = pgTable(
  'ibadah_item',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['daily', 'weekly'] })
      .notNull()
      .default('daily'),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('ibadah_item_name_uq').on(t.schoolId, t.name)],
);

export const ibadahLog = pgTable(
  'ibadah_log',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    itemId: uuid('item_id')
      .notNull()
      .references(() => ibadahItem.id),
    date: date('date').notNull(),
    done: boolean('done').notNull(),
    note: text('note'),
    recordedBy: text('recorded_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('ibadah_log_uq').on(t.studentId, t.itemId, t.date),
    index('ibadah_log_item_date_idx').on(t.itemId, t.date),
  ],
);

/* ---------- Administrasi: surat dan tanda tangan QR (modul `administration`) ---------- */

export const letterTemplate = pgTable(
  'letter_template',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['letter', 'certificate'] })
      .notNull()
      .default('letter'),
    /** Isi surat dengan pengganti {{...}} (mis. {{nama}}, {{kelas}}, {{tanggal}}). */
    body: text('body').notNull(),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('letter_template_name_uq').on(t.schoolId, t.name)],
);

/** Penandatangan (mis. Kepala Sekolah): terhubung ke anggota; gambar tanda tangan (data URL PNG/JPG, maks. 150 KB) bersifat privat. */
export const signerCredential = pgTable(
  'signer_credential',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    memberId: uuid('member_id')
      .notNull()
      .references(() => member.id),
    name: text('name').notNull(),
    nip: text('nip'),
    title: text('title').notNull(),
    signatureData: text('signature_data'),
    active: boolean('active').notNull().default(true),
    /** Kepala sekolah: sumber nama/NIP untuk rapor, SKL, dan sertifikat PKL. Paling banyak satu yang aktif per sekolah. */
    isPrincipal: boolean('is_principal').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    unique('signer_member_uq').on(t.schoolId, t.memberId),
    uniqueIndex('signer_principal_uq').on(t.schoolId).where(sql`${t.isPrincipal} and ${t.active}`),
  ],
);

/** Surat keluar/masuk. Nomor surat berurutan per arah per tahun. */
export const letter = pgTable(
  'letter',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    direction: text('direction', { enum: ['outgoing', 'incoming'] }).notNull(),
    number: text('number').notNull(),
    subject: text('subject').notNull(),
    /** Penerima (surat keluar) atau pengirim (surat masuk). */
    party: text('party').notNull(),
    letterDate: date('letter_date').notNull(),
    body: text('body'),
    templateId: uuid('template_id').references(() => letterTemplate.id),
    studentId: uuid('student_id').references(() => student.id),
    /** Hanya surat masuk: catatan disposisi dan tujuan. */
    dispositionNote: text('disposition_note'),
    status: text('status', { enum: ['draft', 'signed', 'revoked'] })
      .notNull()
      .default('draft'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique('letter_number_uq').on(t.schoolId, t.direction, t.number),
    index('letter_school_date_idx').on(t.schoolId, t.letterDate),
  ],
);

export const letterCounter = pgTable(
  'letter_counter',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    direction: text('direction').notNull(),
    year: integer('year').notNull(),
    last: integer('last').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.direction, t.year] })],
);

/** Penandatanganan sederhana (bukan tanda tangan elektronik tersertifikasi): token acak untuk QR dan hash PDF. */
export const signedDocument = pgTable(
  'signed_document',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    letterId: uuid('letter_id')
      .notNull()
      .references(() => letter.id),
    signerId: uuid('signer_id')
      .notNull()
      .references(() => signerCredential.id),
    token: text('token').notNull(),
    pdfSha256: text('pdf_sha256'),
    signerName: text('signer_name').notNull(),
    signerTitle: text('signer_title').notNull(),
    signedAt: timestamp('signed_at', { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedReason: text('revoked_reason'),
  },
  (t) => [unique('signed_document_token_uq').on(t.token), index('signed_document_letter_idx').on(t.letterId)],
);

/* ---------- PKL dan prakerin (modul `internship`) ---------- */

export const pklPartner = pgTable(
  'pkl_partner',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    field: text('field'),
    address: text('address'),
    contactName: text('contact_name'),
    phone: text('phone'),
    email: text('email'),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('pkl_partner_name_uq').on(t.schoolId, t.name)],
);

export const pklPeriod = pgTable(
  'pkl_period',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    name: text('name').notNull(),
    startsOn: date('starts_on').notNull(),
    endsOn: date('ends_on').notNull(),
    /** Tautan ke rapor (5.3): semester dan mapel PKL; keduanya terisi atau keduanya kosong (CHECK). Kosong = nilai PKL tidak masuk rapor. */
    semesterId: uuid('semester_id').references(() => semester.id),
    subjectId: uuid('subject_id').references(() => subject.id),
    createdAt: createdAt(),
  },
  (t) => [
    unique('pkl_period_name_uq').on(t.schoolId, t.academicYearId, t.name),
    unique('pkl_period_school_id_uq').on(t.schoolId, t.id),
  ],
);

export const pklPlacement = pgTable(
  'pkl_placement',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    periodId: uuid('period_id')
      .notNull()
      .references(() => pklPeriod.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    partnerId: uuid('partner_id')
      .notNull()
      .references(() => pklPartner.id),
    /** Guru pembimbing dari sekolah. */
    supervisorTeacherId: uuid('supervisor_teacher_id').references(() => teacher.id),
    industrySupervisorName: text('industry_supervisor_name'),
    industrySupervisorPhone: text('industry_supervisor_phone'),
    status: text('status', { enum: ['planned', 'active', 'completed', 'cancelled'] })
      .notNull()
      .default('planned'),
    /** Hash SHA-256 dari token tautan terbatas pembimbing industri (token asli hanya tampil sekali). */
    accessTokenHash: text('access_token_hash'),
    /** Nomor sertifikat PKL (5.3); unik per sekolah bila terisi (indeks parsial di migrasi 0111). */
    certificateNo: text('certificate_no'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('pkl_placement_student_period_uq').on(t.periodId, t.studentId),
    index('pkl_placement_partner_idx').on(t.partnerId),
  ],
);

export const pklJournal = pgTable(
  'pkl_journal',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    placementId: uuid('placement_id')
      .notNull()
      .references(() => pklPlacement.id),
    date: date('date').notNull(),
    activity: text('activity').notNull(),
    present: boolean('present').notNull().default(true),
    /** Siapa mencatat: 'staff' (pengguna sekolah) atau 'industry' (tautan pembimbing industri). */
    source: text('source', { enum: ['staff', 'industry'] }).notNull(),
    recordedBy: text('recorded_by'),
    createdAt: createdAt(),
  },
  (t) => [unique('pkl_journal_day_uq').on(t.placementId, t.date)],
);

export const pklVisit = pgTable('pkl_visit', {
  id: id(),
  schoolId: uuid('school_id')
    .notNull()
    .references(() => school.id),
  placementId: uuid('placement_id')
    .notNull()
    .references(() => pklPlacement.id),
  date: date('date').notNull(),
  teacherId: uuid('teacher_id').references(() => teacher.id),
  notes: text('notes').notNull(),
  createdAt: createdAt(),
});

/** Aspek penilaian PKL dengan bobot (nilai akhir = rata-rata tertimbang). */
export const pklAspect = pgTable(
  'pkl_aspect',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    weight: integer('weight').notNull(),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [unique('pkl_aspect_name_uq').on(t.schoolId, t.name)],
);

export const pklScore = pgTable(
  'pkl_score',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    placementId: uuid('placement_id')
      .notNull()
      .references(() => pklPlacement.id),
    aspectId: uuid('aspect_id')
      .notNull()
      .references(() => pklAspect.id),
    /** Penilai: guru pembimbing (school) atau pembimbing industri. Nilai 0..100. */
    assessor: text('assessor', { enum: ['school', 'industry'] }).notNull(),
    value: integer('value').notNull(),
    note: text('note'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('pkl_score_uq').on(t.placementId, t.aspectId, t.assessor)],
);

/* ---------- SPMB: penerimaan murid baru (modul `admissions`) ---------- */

export const admissionPeriod = pgTable(
  'admission_period',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    name: text('name').notNull(),
    /** Tingkat kelas yang dibuka (cocok dengan class_room.level). */
    level: text('level').notNull(),
    opensOn: date('opens_on').notNull(),
    closesOn: date('closes_on').notNull(),
    quota: integer('quota'),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('admission_period_name_uq').on(t.schoolId, t.name)],
);

export const application = pgTable(
  'application',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    periodId: uuid('period_id')
      .notNull()
      .references(() => admissionPeriod.id),
    /** Nomor pendaftaran, mis. SPMB-2026-0001 (berurutan per sekolah per tahun). */
    regNumber: text('reg_number').notNull(),
    /** Hash SHA-256 dari kode pelacakan milik pendaftar (kode asli hanya tampil sekali saat mendaftar). */
    trackingCodeHash: text('tracking_code_hash').notNull(),
    fullName: text('full_name').notNull(),
    gender: text('gender', { enum: ['L', 'P'] }).notNull(),
    birthPlace: text('birth_place'),
    birthDate: date('birth_date').notNull(),
    nisn: text('nisn'),
    previousSchool: text('previous_school'),
    address: text('address'),
    programId: uuid('program_id').references(() => program.id),
    guardianName: text('guardian_name').notNull(),
    guardianPhone: text('guardian_phone').notNull(),
    guardianEmail: text('guardian_email'),
    status: text('status', {
      enum: ['submitted', 'verified', 'accepted', 'rejected', 'enrolled', 'withdrawn'],
    })
      .notNull()
      .default('submitted'),
    decisionNote: text('decision_note'),
    /** Terisi setelah status 'enrolled': siswa yang dibuat otomatis. */
    studentId: uuid('student_id').references(() => student.id),
    createdAt: createdAt(),
  },
  (t) => [
    unique('application_reg_uq').on(t.schoolId, t.regNumber),
    index('application_period_status_idx').on(t.periodId, t.status),
  ],
);

/** Dokumen pendaftar. Disimpan sebagai base64 di database (maks. 2 MB asli), privat; hanya terbaca staf berizin. */
export const applicationDocument = pgTable('application_document', {
  id: id(),
  schoolId: uuid('school_id')
    .notNull()
    .references(() => school.id),
  applicationId: uuid('application_id')
    .notNull()
    .references(() => application.id),
  /** Kunci jenis dokumen dari admission_document_type (dinamis per sekolah). */
  kind: text('kind').notNull(),
  fileName: text('file_name').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: createdAt(),
});

export const applicationStatusLog = pgTable('application_status_log', {
  id: id(),
  schoolId: uuid('school_id')
    .notNull()
    .references(() => school.id),
  applicationId: uuid('application_id')
    .notNull()
    .references(() => application.id),
  fromStatus: text('from_status'),
  toStatus: text('to_status').notNull(),
  note: text('note'),
  actor: text('actor'),
  createdAt: createdAt(),
});

export const admissionCounter = pgTable(
  'admission_counter',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    year: integer('year').notNull(),
    last: integer('last').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.year] })],
);

/* ---------- SPP lanjutan: beasiswa/keringanan ---------- */

/** Aturan keringanan/beasiswa yang dipasang ke siswa dan dipakai saat tagihan dibuat. */
export const finDiscountRule = pgTable(
  'fin_discount_rule',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['percent', 'amount'] }).notNull(),
    /** Persen (1..100) atau nominal rupiah. */
    value: integer('value').notNull(),
    /** Kosong = berlaku untuk semua jenis biaya. */
    feeTypeId: uuid('fee_type_id').references(() => finFeeType.id),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('fin_discount_rule_name_uq').on(t.schoolId, t.name)],
);

export const finStudentDiscount = pgTable(
  'fin_student_discount',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    ruleId: uuid('rule_id')
      .notNull()
      .references(() => finDiscountRule.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    reason: text('reason'),
    createdAt: createdAt(),
  },
  (t) => [unique('fin_student_discount_uq').on(t.studentId, t.ruleId, t.academicYearId)],
);

/* ---------- Denda SPP, portal wali/siswa, pengumuman, profil situs ---------- */

/** Pengaturan denda keterlambatan per sekolah. `none` = tidak ada denda. */
export const finLateFeeSetting = pgTable('fin_late_fee_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  mode: text('mode', { enum: ['none', 'flat', 'percent'] })
    .notNull()
    .default('none'),
  /** Rupiah (flat) atau persen dari sisa tagihan (percent, 1..100). */
  value: integer('value').notNull().default(0),
  /** Hari toleransi setelah jatuh tempo sebelum denda berlaku. */
  graceDays: integer('grace_days').notNull().default(0),
  /** Batas denda per tagihan dalam rupiah; kosong = tanpa batas. */
  capAmount: integer('cap_amount'),
  /** Lama (hari) dari penerbitan sampai jatuh tempo tagihan denda. */
  dueDays: integer('due_days').notNull().default(7),
  /** Jenis biaya untuk tagihan denda yang dibuat. */
  feeTypeId: uuid('fee_type_id').references(() => finFeeType.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Tautan akun masuk (member) ke wali atau siswa; menentukan data apa yang boleh dilihat di portal. */
export const portalLink = pgTable(
  'portal_link',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    memberId: uuid('member_id')
      .notNull()
      .references(() => member.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['guardian', 'student'] }).notNull(),
    guardianId: uuid('guardian_id').references(() => guardian.id),
    studentId: uuid('student_id').references(() => student.id),
    createdAt: createdAt(),
  },
  (t) => [
    unique('portal_link_member_uq').on(t.memberId),
    check(
      'portal_link_target_ck',
      sql`(${t.kind} = 'guardian' and ${t.guardianId} is not null and ${t.studentId} is null) or (${t.kind} = 'student' and ${t.studentId} is not null and ${t.guardianId} is null)`,
    ),
    index('portal_link_school_idx').on(t.schoolId),
  ],
);

/** Undangan portal sekali pakai (token disimpan sebagai hash). */
export const portalInvite = pgTable(
  'portal_invite',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    kind: text('kind', { enum: ['guardian', 'student'] }).notNull(),
    guardianId: uuid('guardian_id').references(() => guardian.id),
    studentId: uuid('student_id').references(() => student.id),
    tokenHash: text('token_hash').notNull().unique(),
    email: text('email'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('portal_invite_school_idx').on(t.schoolId)],
);

/** Pengumuman dan agenda. `audience`: public (situs), portal (wali/siswa), staff, all. */
export const announcement = pgTable(
  'announcement',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    title: text('title').notNull(),
    body: text('body').notNull(),
    category: text('category', { enum: ['news', 'agenda', 'notice'] })
      .notNull()
      .default('news'),
    audience: text('audience', { enum: ['public', 'portal', 'staff', 'all'] })
      .notNull()
      .default('all'),
    /** Tanggal acara untuk kategori agenda. */
    eventDate: date('event_date'),
    pinned: boolean('pinned').notNull().default(false),
    status: text('status', { enum: ['draft', 'published'] })
      .notNull()
      .default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('announcement_school_pub_idx').on(t.schoolId, t.status, t.publishedAt),
    unique('announcement_school_id_uq').on(t.schoolId, t.id),
  ],
);

/** Profil situs publik sekolah (satu baris per sekolah). */
export const schoolProfile = pgTable('school_profile', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  tagline: text('tagline'),
  about: text('about'),
  vision: text('vision'),
  mission: text('mission'),
  address: text('address'),
  phone: text('phone'),
  email: text('email'),
  whatsapp: text('whatsapp'),
  mapUrl: text('map_url'),
  /** Warna aksen heksadesimal (#RRGGBB). */
  accentColor: text('accent_color'),
  published: boolean('published').notNull().default(false),
  /** `school` = alamat, telepon, email, dan logo diambil dari identitas sekolah; `custom` = kolom di atas. */
  identitySource: text('identity_source', { enum: ['school', 'custom'] })
    .notNull()
    .default('school'),
  /** Foto sampul beranda (`school_file`, kind site_cover). */
  coverFileId: uuid('cover_file_id').references(() => schoolFile.id, { onDelete: 'set null' }),
  principalName: text('principal_name'),
  principalMessage: text('principal_message'),
  principalPhotoFileId: uuid('principal_photo_file_id').references(() => schoolFile.id, {
    onDelete: 'set null',
  }),
  /** Tampilkan angka murid/guru/kelas di beranda publik. */
  showStats: boolean('show_stats').notNull().default(true),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Foto galeri situs publik (maks. 60 per sekolah, ditegakkan API). */
export const schoolSitePhoto = pgTable(
  'school_site_photo',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    fileId: uuid('file_id')
      .notNull()
      .references(() => schoolFile.id, { onDelete: 'cascade' }),
    caption: text('caption'),
    sort: integer('sort').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index('school_site_photo_school_idx').on(t.schoolId, t.sort)],
);

/** Berkas biner milik sekolah (logo, nanti gambar soal). Disimpan di database; dibatasi kecil oleh API. */
export const schoolFile = pgTable(
  'school_file',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    kind: text('kind', {
      enum: [
        'logo',
        'question_image',
        'card_background',
        'student_photo',
        'site_cover',
        'principal_photo',
        'site_photo',
      ],
    }).notNull(),
    mime: text('mime').notNull(),
    size: integer('size').notNull(),
    data: bytea('data').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('school_file_school_idx').on(t.schoolId, t.kind)],
);

/** Identitas resmi unit: sumber tunggal kop surat/ujian dan, bila dipilih, situs publik. */
export const schoolIdentity = pgTable('school_identity', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  /** Nama pada kop; kosong = pakai `school.name`. */
  officialName: text('official_name'),
  logoFileId: uuid('logo_file_id').references(() => schoolFile.id, { onDelete: 'set null' }),
  street: text('street'),
  village: text('village'),
  district: text('district'),
  city: text('city'),
  province: text('province'),
  postalCode: text('postal_code'),
  phone: text('phone'),
  fax: text('fax'),
  email: text('email'),
  website: text('website'),
  /** Kop sekolah bersama (`schoolKopSchema`); null = bawaan. */
  kop: jsonb('kop'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Ujian (modul `exams`) ---------- */

/** Jenis ujian milik sekolah (mis. ASTS, ASAS). Namanya sering berganti mengikuti kebijakan, jadi bebas diubah. */
export const examType = pgTable(
  'exam_type',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    shortName: text('short_name').notNull(),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    /** Format nomor peserta (token {jenis} {yy} {yyyy} {kelas} {urut[:N]}); kosong = bawaan. CHECK di SQL tangan 0125. */
    participantNoFormat: text('participant_no_format'),
    /** Lingkup urutan nomor: 'class' (per kelas) atau 'school' (satu urutan se-sekolah). */
    participantNoSeqScope: text('participant_no_seq_scope', { enum: ['class', 'school'] })
      .notNull()
      .default('class'),
    participantNoSeqStart: integer('participant_no_seq_start').notNull().default(1),
    /** Urutan tingkat (nilai class_room.level) untuk urutan se-sekolah; null = tingkat naik. CHECK maks. 20 di SQL 0129. */
    participantNoLevelOrder: text('participant_no_level_order').array(),
    createdAt: createdAt(),
  },
  (t) => [unique('exam_type_school_name_uq').on(t.schoolId, t.name)],
);

/** Ruang ujian (opsional). `capacity` kosong = tanpa batas; CHECK > 0 dan FK komposit ada di SQL tangan 0120. */
export const examRoom = pgTable(
  'exam_room',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    name: text('name').notNull(),
    capacity: integer('capacity'),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('exam_room_school_name_uq').on(t.schoolId, t.name)],
);

/**
 * Penempatan siswa ke ruang untuk satu semester dan jenis ujian (satu ruang per siswa). FK komposit ke semester, jenis ujian,
 * siswa, dan ruang (ON DELETE CASCADE) ada di SQL tangan 0120; Drizzle tidak memodelkannya.
 */
export const examRoomAssignment = pgTable(
  'exam_room_assignment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    examTypeId: uuid('exam_type_id')
      .notNull()
      .references(() => examType.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    roomId: uuid('room_id')
      .notNull()
      .references(() => examRoom.id),
    createdAt: createdAt(),
  },
  (t) => [
    unique('exam_room_assignment_student_uq').on(t.semesterId, t.examTypeId, t.studentId),
    index('exam_room_assignment_room_idx').on(t.schoolId, t.roomId),
  ],
);

/**
 * Pengawas ujian: satu guru mengawasi satu ruang (atau satu kelas bila sekolah tidak memakai ruang) pada satu sesi (tanggal + jam)
 * masa ujian (`calendar_event` tipe `exam`). FK komposit (CASCADE), CHECK tempat/jam, dan indeks unik ber-COALESCE di SQL tangan 0135.
 */
export const examProctor = pgTable(
  'exam_proctor',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    eventId: uuid('event_id').notNull(),
    roomId: uuid('room_id'),
    classId: uuid('class_id'),
    date: date('date').notNull(),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    teacherId: uuid('teacher_id').notNull(),
    createdBy: text('created_by'),
    createdAt: createdAt(),
  },
  (t) => [
    index('exam_proctor_teacher_idx').on(t.schoolId, t.teacherId, t.date),
    index('exam_proctor_event_idx').on(t.schoolId, t.eventId, t.date),
  ],
);

/**
 * Nomor peserta ujian permanen per murid untuk satu semester + jenis ujian (tidak bergeser walau murid pindah kelas).
 * `classId` = kelas saat nomor ditetapkan (snapshot, dasar urutan per kelas). FK komposit (ON DELETE CASCADE; kelas
 * SET NULL) dan CHECK ada di SQL tangan 0125.
 */
export const examParticipantNumber = pgTable(
  'exam_participant_number',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    examTypeId: uuid('exam_type_id')
      .notNull()
      .references(() => examType.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    classId: uuid('class_id').references(() => classRoom.id),
    seq: integer('seq').notNull(),
    number: text('number').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique('exam_participant_number_student_uq').on(t.schoolId, t.semesterId, t.examTypeId, t.studentId),
    unique('exam_participant_number_number_uq').on(t.schoolId, t.semesterId, t.examTypeId, t.number),
    index('exam_participant_number_class_idx').on(t.schoolId, t.semesterId, t.examTypeId, t.classId),
  ],
);

/**
 * Templat dokumen yang dapat disesuaikan sekolah (SKL, sertifikat PKL): satu baris per (sekolah, jenis); tanpa baris =
 * templat bawaan (keluaran sama seperti sebelum fitur ini). `config` divalidasi zod di API (packages/contracts).
 * RLS, GRANT, dan CHECK ada di SQL tangan 0126.
 */
export const documentTemplate = pgTable(
  'document_template',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    kind: text('kind', { enum: ['skl', 'pkl_certificate'] }).notNull(),
    config: jsonb('config').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('document_template_kind_uq').on(t.schoolId, t.kind),
    unique('document_template_school_id_uq').on(t.schoolId, t.id),
  ],
);

export interface QuestionOption {
  key: string;
  text: string;
}

/**
 * Bank soal, dikelompokkan per mata pelajaran. `body`, opsi, dan pembahasan berisi teks dengan rumus ($...$, $$...$$)
 * dan gambar (`![](/v1/public/school-files/<id>)`). Pilihan ganda: `options` + `answer` = kunci opsi; esai: `answer` =
 * pedoman jawaban untuk guru.
 */
export const question = pgTable(
  'question',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    /** Kode tingkat (`school_level.code`); kosong = semua tingkat. */
    level: text('level'),
    type: text('type', { enum: ['mcq', 'essay'] }).notNull(),
    body: text('body').notNull(),
    options: jsonb('options').$type<QuestionOption[]>().notNull().default([]),
    answer: text('answer'),
    explanation: text('explanation'),
    points: integer('points').notNull().default(1),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('question_school_subject_idx').on(t.schoolId, t.subjectId)],
);

/**
 * Ujian: satu mata pelajaran untuk satu atau beberapa kelas. Nama jenis ujian disalin saat dibuat supaya
 * dokumen lama tidak berubah bila sekolah mengganti nama jenis ujian.
 */
export const exam = pgTable(
  'exam',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    examTypeId: uuid('exam_type_id').references(() => examType.id, { onDelete: 'set null' }),
    typeName: text('type_name').notNull(),
    typeShort: text('type_short').notNull(),
    title: text('title').notNull(),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    /** Kelas peserta (`class_room.id`); dicek saat disimpan. */
    classIds: jsonb('class_ids').$type<string[]>().notNull().default([]),
    /** `cbt` = di layar, `paper` = cetak lalu dinilai manual, `both` = keduanya. */
    mode: text('mode', { enum: ['cbt', 'paper', 'both'] })
      .notNull()
      .default('paper'),
    examDate: date('exam_date'),
    startTime: text('start_time'),
    durationMinutes: integer('duration_minutes'),
    /** Nama di jadwal kartu peserta; null = nama mapel. CHECK maks. 120 karakter di SQL 0130. */
    scheduleLabel: text('schedule_label'),
    status: text('status', { enum: ['draft', 'ready'] })
      .notNull()
      .default('draft'),
    /** CBT: urutan soal dan urutan opsi diacak per siswa (acak tetap untuk satu percobaan). */
    shuffleQuestions: boolean('shuffle_questions').notNull().default(false),
    shuffleOptions: boolean('shuffle_options').notNull().default(false),
    /** Pengaturan lembar khusus ujian ini; kosong = ikut pengaturan sekolah. */
    paper: jsonb('paper').$type<Record<string, unknown>>(),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('exam_school_idx').on(t.schoolId, t.semesterId)],
);

/** Soal di dalam ujian: salinan isi dari bank soal, jadi perubahan di bank tidak merusak ujian yang sudah disusun. */
export const examQuestion = pgTable(
  'exam_question',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    examId: uuid('exam_id')
      .notNull()
      .references(() => exam.id, { onDelete: 'cascade' }),
    sourceQuestionId: uuid('source_question_id').references(() => question.id, { onDelete: 'set null' }),
    sort: integer('sort').notNull().default(0),
    type: text('type', { enum: ['mcq', 'essay'] }).notNull(),
    body: text('body').notNull(),
    options: jsonb('options').$type<QuestionOption[]>().notNull().default([]),
    answer: text('answer'),
    points: integer('points').notNull().default(1),
  },
  (t) => [index('exam_question_exam_idx').on(t.examId, t.sort)],
);

/** Peserta ujian yang hasilnya dimasukkan (kertas atau, nanti, CBT). `absent` = tidak hadir. */
export const examAttempt = pgTable(
  'exam_attempt',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    examId: uuid('exam_id')
      .notNull()
      .references(() => exam.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    absent: boolean('absent').notNull().default(false),
    /** CBT: mulai, batas akhir (dihitung server), dan waktu dikumpulkan. Kosong untuk ujian kertas. */
    startedAt: timestamp('started_at', { withTimezone: true }),
    deadlineAt: timestamp('deadline_at', { withTimezone: true }),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    /** Berapa kali siswa meninggalkan tab ujian (catatan untuk guru). */
    blurCount: integer('blur_count').notNull().default(0),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('exam_attempt_exam_student_uq').on(t.examId, t.studentId)],
);

/** Jawaban satu siswa pada satu soal ujian. Pilihan ganda: `answer` = kunci opsi, `score` dihitung otomatis; esai: `score` dari guru. */
export const examAnswer = pgTable(
  'exam_answer',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => examAttempt.id, { onDelete: 'cascade' }),
    examQuestionId: uuid('exam_question_id')
      .notNull()
      .references(() => examQuestion.id, { onDelete: 'cascade' }),
    answer: text('answer'),
    score: numeric('score', { precision: 6, scale: 2, mode: 'number' }),
  },
  (t) => [unique('exam_answer_attempt_question_uq').on(t.attemptId, t.examQuestionId)],
);

/** Pengaturan lembar ujian cetak per sekolah (bentuknya: `examPaperConfigSchema` di packages/contracts). */
export const examPaperSetting = pgTable('exam_paper_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  config: jsonb('config').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Data dinamis: pengaturan per sekolah dan acuan platform ---------- */

/** Pengaturan umum satu unit (zona waktu ada di `school.timezone`). */
export const schoolSetting = pgTable('school_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  /** Hari efektif pelajaran: 1 = Senin ... 7 = Minggu. */
  workingDays: jsonb('working_days').$type<number[]>().notNull().default([1, 2, 3, 4, 5, 6]),
  /** Nama semester dalam urutan (mis. Ganjil, Genap; atau Catur wulan 1..3). */
  semesterNames: jsonb('semester_names').$type<string[]>().notNull().default(['Ganjil', 'Genap']),
  lessonDefaultStart: text('lesson_default_start').notNull().default('07:00'),
  lessonDefaultMinutes: integer('lesson_default_minutes').notNull().default(40),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Daftar tingkat kelas milik unit (mis. 7, 8, 9 atau X, XI, XII). `code` dipakai di kelas, tarif, dan SPMB. */
export const schoolLevel = pgTable(
  'school_level',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    code: text('code').notNull(),
    label: text('label').notNull(),
    sort: integer('sort').notNull().default(0),
    /** Menit per JP dan jumlah minggu efektif per tingkat (konfigurasi sekolah; kosong = belum diatur). */
    periodMinutes: integer('period_minutes'),
    effectiveWeeks: integer('effective_weeks'),
    /** Mode rapor tingkat ini: NULL/'numeric' = angka dan predikat; 'descriptive' = deskriptif Fase A (angka tetap disimpan di snapshot, disembunyikan). */
    reportMode: text('report_mode', { enum: ['numeric', 'descriptive'] }),
    createdAt: createdAt(),
  },
  (t) => [unique('school_level_uq').on(t.schoolId, t.code)],
);

/** Metode pembayaran yang dikelola sekolah (tunai, transfer, QRIS, ...). */
export const finPaymentMethod = pgTable(
  'fin_payment_method',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    key: text('key').notNull(),
    label: text('label').notNull(),
    active: boolean('active').notNull().default(true),
    sort: integer('sort').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [unique('fin_payment_method_uq').on(t.schoolId, t.key)],
);

/** Rekening bank sekolah untuk pembayaran transfer; ditampilkan kepada wali dan siswa di portal. */
export const finBankAccount = pgTable(
  'fin_bank_account',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    bankName: text('bank_name').notNull(),
    accountNumber: text('account_number').notNull(),
    accountHolder: text('account_holder').notNull(),
    note: text('note'),
    active: boolean('active').notNull().default(true),
    sort: integer('sort').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index('fin_bank_account_school_idx').on(t.schoolId, t.sort)],
);

/**
 * Aturan penagihan otomatis: satu aturan per jenis biaya. Penjadwal harian di worker membuat tagihan (idempoten,
 * sama dengan "Buat tagihan massal") pada tanggal yang diatur di sini. Aturan semantik: packages/contracts/auto-billing.ts.
 */
export const finAutoBillingRule = pgTable(
  'fin_auto_billing_rule',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    feeTypeId: uuid('fee_type_id')
      .notNull()
      .references(() => finFeeType.id, { onDelete: 'cascade' }),
    enabled: boolean('enabled').notNull().default(true),
    /** Tanggal pembuatan tiap bulan (1..28); hanya biaya bulanan. */
    runDay: smallint('run_day'),
    dueMode: text('due_mode', { enum: ['fixed_day', 'days_after'] }).notNull(),
    /** Tanggal jatuh tempo (1..28) untuk `fixed_day`; lebih kecil dari `runDay` berarti bulan berikutnya. */
    dueDay: smallint('due_day'),
    /** Hari setelah tanggal pembuatan untuk `days_after`. */
    dueDays: smallint('due_days'),
    /** Pembatas kelas (id kelas); null atau kosong = semua siswa dalam cakupan jenis biaya. */
    classIds: jsonb('class_ids').$type<string[] | null>(),
    /** Biaya semester: `start` = saat semester mulai, `custom` = selisih hari dari tanggal mulai semester. */
    semesterRun: text('semester_run', { enum: ['start', 'custom'] }),
    semesterOffsetDays: smallint('semester_offset_days'),
    /** Tanggal pembuatan untuk biaya tahunan dan sekali bayar. */
    runOn: date('run_on'),
    installments: smallint('installments'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('fin_auto_billing_rule_fee_uq').on(t.schoolId, t.feeTypeId),
    check('fin_auto_billing_rule_run_day_ck', sql`${t.runDay} is null or ${t.runDay} between 1 and 28`),
    check('fin_auto_billing_rule_due_day_ck', sql`${t.dueDay} is null or ${t.dueDay} between 1 and 28`),
    check('fin_auto_billing_rule_due_days_ck', sql`${t.dueDays} is null or ${t.dueDays} between 0 and 120`),
    check(
      'fin_auto_billing_rule_offset_ck',
      sql`${t.semesterOffsetDays} is null or ${t.semesterOffsetDays} between -60 and 180`,
    ),
    check(
      'fin_auto_billing_rule_installments_ck',
      sql`${t.installments} is null or ${t.installments} between 2 and 12`,
    ),
  ],
);

/**
 * Log setiap upaya penagihan otomatis atau manual ("Jalankan sekarang"). Disimpan 24 bulan terakhir (pembersihan
 * belum dijadwalkan). Hanya satu run otomatis `ok` per aturan, tahun ajaran, dan periode.
 */
export const finAutoBillingRun = pgTable(
  'fin_auto_billing_run',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    ruleId: uuid('rule_id')
      .notNull()
      .references(() => finAutoBillingRule.id, { onDelete: 'cascade' }),
    academicYearId: uuid('academic_year_id').references(() => academicYear.id),
    /** TTTT-BB (bulanan), S1/S2 (semester), atau nama tahun ajaran (tahunan dan sekali bayar). */
    period: text('period').notNull(),
    scheduledFor: date('scheduled_for').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    status: text('status', { enum: ['ok', 'partial', 'failed', 'skipped'] }).notNull(),
    createdCount: integer('created_count').notNull().default(0),
    skippedCount: integer('skipped_count').notNull().default(0),
    missingPlanCount: integer('missing_plan_count').notNull().default(0),
    freeCount: integer('free_count').notNull().default(0),
    error: text('error'),
    trigger: text('trigger', { enum: ['auto', 'manual'] }).notNull(),
  },
  (t) => [
    index('fin_auto_billing_run_rule_idx').on(t.ruleId, t.startedAt),
    index('fin_auto_billing_run_school_idx').on(t.schoolId, t.startedAt),
    uniqueIndex('fin_auto_billing_run_ok_uq')
      .on(t.ruleId, t.academicYearId, t.period)
      .where(sql`${t.trigger} = 'auto' and ${t.status} = 'ok'`),
  ],
);

/** Kategori ekskul yang dikelola sekolah, lengkap dengan ikon dan warna. */
export const extracurricularCategory = pgTable(
  'extracurricular_category',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    key: text('key').notNull(),
    label: text('label').notNull(),
    /** Nama ikon dari daftar tetap di web (mis. trophy, palette, book). */
    icon: text('icon').notNull().default('trophy'),
    /** Salah satu nada di kit tampilan (teal, sky, violet, amber, rose, emerald, slate). */
    tone: text('tone').notNull().default('teal'),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [unique('extracurricular_category_uq').on(t.schoolId, t.key)],
);

/** Ambang predikat nilai PKL per sekolah. */
export const pklSetting = pgTable('pkl_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  thresholdA: integer('threshold_a').notNull().default(90),
  thresholdB: integer('threshold_b').notNull().default(80),
  thresholdC: integer('threshold_c').notNull().default(70),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Format penomoran surat. Pola memakai variabel {seq} (urut, 3 digit), {code} (kode sekolah), {roman} (bulan
 * Romawi), {month}, {year}.
 */
export const letterSetting = pgTable('letter_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  schoolCode: text('school_code'),
  numberPattern: text('number_pattern').notNull().default('{seq}/{code}/{roman}/{year}'),
  agendaPattern: text('agenda_pattern').notNull().default('{seq}/{year}'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Jenis dokumen yang diminta saat pendaftaran murid baru. */
export const admissionDocumentType = pgTable(
  'admission_document_type',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    key: text('key').notNull(),
    label: text('label').notNull(),
    required: boolean('required').notNull().default(false),
    active: boolean('active').notNull().default(true),
    sort: integer('sort').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [unique('admission_document_type_uq').on(t.schoolId, t.key)],
);

/** Jenjang pendidikan global (sd, smp, sma, smk, ...) yang dikelola platform; dipakai bank kurikulum. */
export const refSchoolLevel = pgTable('ref_school_level', {
  key: text('key').primaryKey(),
  name: text('name').notNull(),
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
});

/**
 * Profil jenjang global (sd, mi, smp, mts, sma, ma, smk, mak) yang dikelola lewat migrasi. Menentukan tingkat dan fase bawaan,
 * model pengajar (`subject` = guru mapel, `class` = guru kelas), otoritas, dan apakah jenjangnya kejuruan (PKL, UKK).
 */
export const refEducationProfile = pgTable('ref_education_profile', {
  key: text('key').primaryKey(),
  name: text('name').notNull(),
  /** Kelompok jenjang `ref_school_level.key` yang dipakai bank kurikulum. */
  levelGroup: text('level_group').notNull(),
  authority: text('authority', { enum: ['kemendikdasmen', 'kemenag'] }).notNull(),
  teacherModel: text('teacher_model', { enum: ['subject', 'class'] }).notNull(),
  vocational: boolean('vocational').notNull().default(false),
  /** Tingkat bawaan beserta fasenya: `[{code, label, phase}]`. */
  levels: jsonb('levels').$type<{ code: string; label: string; phase: string }[]>().notNull(),
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
});

/**
 * Kelompok mapel global (acuan awal; harus diverifikasi ke Lampiran II Permendikdasmen 13/2025 dan KMA 1503/2025).
 * Tanpa `school_id` dan tanpa RLS, seperti `ref_education_profile`: sekolah hanya membaca, platform menulis lewat migrasi.
 * `profileKeys` null = berlaku untuk semua profil jenjang.
 */
export const refSubjectGroup = pgTable('ref_subject_group', {
  key: text('key').primaryKey(),
  labelId: text('label_id').notNull(),
  labelEn: text('label_en').notNull(),
  labelSu: text('label_su').notNull(),
  profileKeys: text('profile_keys').array(),
  reportSection: text('report_section'),
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
});

/* ---------- Kerangka profil dan rubrik kokurikuler (fase 4, tahap 4.1; DDL di migrasi 0106) ---------- */

/**
 * Kerangka profil global (`profil_lulusan_2025` = delapan dimensi, `panca_cinta_2025` = lima topik nilai). Tanpa `school_id` dan
 * tanpa RLS; sekolah hanya membaca. `verification = 'secondary'` menandai sumber sekunder (Panca Cinta). `profileKeys` null = semua profil.
 */
export const refProfileFramework = pgTable('ref_profile_framework', {
  key: text('key').primaryKey(),
  kind: text('kind', { enum: ['dimension', 'value'] }).notNull(),
  labelId: text('label_id').notNull(),
  labelEn: text('label_en').notNull(),
  labelSu: text('label_su').notNull(),
  profileKeys: text('profile_keys').array(),
  source: text('source').notNull(),
  verification: text('verification', { enum: ['official', 'secondary'] }).notNull(),
  sort: integer('sort').notNull().default(0),
  active: boolean('active').notNull().default(true),
});

export const refProfileFrameworkItem = pgTable(
  'ref_profile_framework_item',
  {
    frameworkKey: text('framework_key')
      .notNull()
      .references(() => refProfileFramework.key),
    code: text('code').notNull(),
    groupCode: text('group_code'),
    labelId: text('label_id').notNull(),
    labelEn: text('label_en').notNull(),
    labelSu: text('label_su').notNull(),
    sort: integer('sort').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.frameworkKey, t.code] })],
);

/** Butir kerangka yang diadopsi sekolah (salinan label; `refCode` null = butir buatan sekolah). Tanpa baris otomatis per sekolah. */
export const schoolProfileItem = pgTable(
  'school_profile_item',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    frameworkKey: text('framework_key')
      .notNull()
      .references(() => refProfileFramework.key),
    refCode: text('ref_code'),
    code: text('code').notNull(),
    label: text('label').notNull(),
    description: text('description'),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('school_profile_item_school_id_uq').on(t.schoolId, t.id),
    unique('school_profile_item_code_uq').on(t.schoolId, t.frameworkKey, t.code),
  ],
);

/** Tingkat capaian rubrik kokurikuler per sekolah (label, urutan, deskripsi; bukan enum). */
export const cocurricularRubricLevel = pgTable(
  'cocurricular_rubric_level',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    code: text('code').notNull(),
    label: text('label').notNull(),
    description: text('description'),
    sort: integer('sort').notNull(),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('cocurricular_rubric_level_school_id_uq').on(t.schoolId, t.id),
    unique('cocurricular_rubric_level_code_uq').on(t.schoolId, t.code),
  ],
);

/* ---------- Program kokurikuler (fase 4, tahap 4.2; DDL dan FK komposit di migrasi 0107) ---------- */

/** Program kokurikuler per tahun ajaran (`semesterId` null = sepanjang tahun). Bukan mapel; tidak memengaruhi nilai. */
export const cocurricularProgram = pgTable(
  'cocurricular_program',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    semesterId: uuid('semester_id').references(() => semester.id),
    form: text('form', { enum: ['collaborative', 'g7kaih', 'other'] }).notNull(),
    title: text('title').notNull(),
    theme: text('theme'),
    description: text('description'),
    plannedPeriods: integer('planned_periods'),
    showInReport: boolean('show_in_report').notNull().default(true),
    status: text('status', { enum: ['draft', 'active', 'closed'] })
      .notNull()
      .default('draft'),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('cocurricular_program_school_id_uq').on(t.schoolId, t.id),
    index('cocurricular_program_year_idx').on(t.schoolId, t.academicYearId),
  ],
);

/** Butir sasaran program (dimensi profil / topik Panca Cinta milik sekolah). Anak program: terhapus bersama programnya. */
export const cocurricularProgramTarget = pgTable(
  'cocurricular_program_target',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    programId: uuid('program_id')
      .notNull()
      .references(() => cocurricularProgram.id),
    profileItemId: uuid('profile_item_id')
      .notNull()
      .references(() => schoolProfileItem.id),
  },
  (t) => [
    unique('cocurricular_program_target_school_id_uq').on(t.schoolId, t.id),
    unique('cocurricular_program_target_uq').on(t.programId, t.profileItemId),
  ],
);

/** Rombel peserta program (peserta = roster rombel). */
export const cocurricularProgramClass = pgTable(
  'cocurricular_program_class',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    programId: uuid('program_id')
      .notNull()
      .references(() => cocurricularProgram.id),
    classId: uuid('class_id')
      .notNull()
      .references(() => classRoom.id),
  },
  (t) => [
    unique('cocurricular_program_class_school_id_uq').on(t.schoolId, t.id),
    unique('cocurricular_program_class_uq').on(t.programId, t.classId),
  ],
);

/** Koordinator (`classId` null, seluruh rombel program) atau fasilitator (satu rombel). Keunikan ber-COALESCE ada di SQL 0107. */
export const cocurricularFacilitator = pgTable(
  'cocurricular_facilitator',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    programId: uuid('program_id')
      .notNull()
      .references(() => cocurricularProgram.id),
    teacherId: uuid('teacher_id')
      .notNull()
      .references(() => teacher.id),
    classId: uuid('class_id').references(() => classRoom.id),
    role: text('role', { enum: ['coordinator', 'facilitator'] }).notNull(),
  },
  (t) => [unique('cocurricular_facilitator_school_id_uq').on(t.schoolId, t.id)],
);

/* ---------- Penilaian kokurikuler (fase 4, tahap 4.3; DDL dan FK komposit di migrasi 0108) ---------- */

/** Penilaian sumatif per (program, butir, murid, semester): tingkat rubrik dan/atau catatan (CHECK di SQL: salah satunya terisi). */
export const cocurricularAssessment = pgTable(
  'cocurricular_assessment',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    programId: uuid('program_id')
      .notNull()
      .references(() => cocurricularProgram.id),
    profileItemId: uuid('profile_item_id')
      .notNull()
      .references(() => schoolProfileItem.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    rubricLevelId: uuid('rubric_level_id').references(() => cocurricularRubricLevel.id),
    note: text('note'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('cocurricular_assessment_school_id_uq').on(t.schoolId, t.id),
    unique('cocurricular_assessment_cell_uq').on(t.programId, t.profileItemId, t.studentId, t.semesterId),
    index('cocurricular_assessment_sem_student_idx').on(t.schoolId, t.semesterId, t.studentId),
  ],
);

/** Bukti karya berupa tautan https. `studentId`/`classId` null = bukti program (kelompok). Terhapus bersama programnya. */
export const cocurricularEvidence = pgTable(
  'cocurricular_evidence',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    programId: uuid('program_id')
      .notNull()
      .references(() => cocurricularProgram.id),
    studentId: uuid('student_id').references(() => student.id),
    classId: uuid('class_id').references(() => classRoom.id),
    title: text('title').notNull(),
    url: text('url').notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique('cocurricular_evidence_school_id_uq').on(t.schoolId, t.id),
    index('cocurricular_evidence_program_idx').on(t.schoolId, t.programId),
  ],
);

/**
 * Identitas tambahan sekolah (tahap 4.5): NSM madrasah. Tabel terpisah, bukan kolom `school`, supaya garis dasar sekolah tidak berubah.
 * Satu baris per sekolah, hanya ada setelah NSM disimpan. CHECK 8-16 digit longgar (format resmi belum diverifikasi); unik lintas sekolah.
 */
export const schoolIdentifier = pgTable(
  'school_identifier',
  {
    schoolId: uuid('school_id')
      .primaryKey()
      .references(() => school.id),
    nsm: text('nsm'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('school_identifier_nsm_uq').on(t.nsm).where(sql`${t.nsm} is not null`),
    check('school_identifier_nsm_ck', sql`${t.nsm} is null or ${t.nsm} ~ '^[0-9]{8,16}$'`),
  ],
);

/* ---------- Struktur keahlian SMK (fase 5, tahap 5.1; DDL, CHECK, dan FK komposit di migrasi 0110) ---------- */

/** Bidang keahlian. Diisi sekolah (tanpa seed): spektrum keahlian resmi belum terbaca. */
export const vocationalField = pgTable(
  'vocational_field',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    code: text('code').notNull(),
    name: text('name').notNull(),
    dapodikCode: text('dapodik_code'),
    /** Rujukan sumber informatif (mis. '244/M/2024'). */
    sourceRef: text('source_ref'),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('vocational_field_school_id_uq').on(t.schoolId, t.id),
    unique('vocational_field_code_uq').on(t.schoolId, t.code),
  ],
);

/** Program keahlian (di bawah bidang). Bukan `program` (unit operasional kelas/JP/KKTP). */
export const vocationalProgram = pgTable(
  'vocational_program',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    fieldId: uuid('field_id')
      .notNull()
      .references(() => vocationalField.id),
    code: text('code').notNull(),
    name: text('name').notNull(),
    dapodikCode: text('dapodik_code'),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('vocational_program_school_id_uq').on(t.schoolId, t.id),
    unique('vocational_program_code_uq').on(t.schoolId, t.code),
    index('vocational_program_field_idx').on(t.schoolId, t.fieldId),
  ],
);

/** Konsentrasi keahlian (di bawah program keahlian). */
export const vocationalConcentration = pgTable(
  'vocational_concentration',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    vocationalProgramId: uuid('vocational_program_id')
      .notNull()
      .references(() => vocationalProgram.id),
    code: text('code').notNull(),
    name: text('name').notNull(),
    dapodikCode: text('dapodik_code'),
    sort: integer('sort').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('vocational_concentration_school_id_uq').on(t.schoolId, t.id),
    unique('vocational_concentration_code_uq').on(t.schoolId, t.code),
    index('vocational_concentration_program_idx').on(t.schoolId, t.vocationalProgramId),
  ],
);

/** Tautan `program` (unit operasional) -> konsentrasi keahlian. Satu baris per program; terhapus bersama `program`. */
export const programConcentration = pgTable(
  'program_concentration',
  {
    programId: uuid('program_id')
      .primaryKey()
      .references(() => program.id),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    concentrationId: uuid('concentration_id')
      .notNull()
      .references(() => vocationalConcentration.id),
  },
  (t) => [index('program_concentration_concentration_idx').on(t.schoolId, t.concentrationId)],
);

/**
 * Pengaturan kejuruan sekolah: satu baris, dibuat hanya saat disimpan. Tanpa baris = semua fitur fase 5 yang memengaruhi rapor mati.
 * Kolom tahap berikutnya (bobot PKL, skala UKK) ditambah migrasi tahap itu.
 */
export const vocationalSetting = pgTable('vocational_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  /** Rapor dikelompokkan menurut kelompok mapel dan kop memuat identitas keahlian (5.2). */
  reportGrouped: boolean('report_grouped').notNull().default(false),
  /** Bobot penilai PKL (5.3): keduanya NULL = rata-rata penilai yang ada (rumus lama); jumlah 100 (CHECK). */
  pklSchoolWeight: integer('pkl_school_weight'),
  pklIndustryWeight: integer('pkl_industry_weight'),
  /** Pola nomor sertifikat PKL; NULL = pola bawaan kontrak. */
  pklCertificatePattern: text('pkl_certificate_pattern'),
  /** Skala kategori UKK per pola (5.5): {lsp|industry|independent: [{code,label,min,competent}]}; NULL = bawaan kontrak. */
  ukkBands:
    jsonb('ukk_bands').$type<
      Record<string, { code: string; label: string; min: number; competent: boolean }[]>
    >(),
  /** Bobot praktik:teori UKK; keduanya NULL = nilai akhir diisi langsung; jumlah 100 (CHECK). */
  ukkPracticeWeight: integer('ukk_practice_weight'),
  ukkTheoryWeight: integer('ukk_theory_weight'),
  /** Blok UKK tampil di rapor (5.6); false = rapor tidak berubah. */
  ukkInReport: boolean('ukk_in_report').notNull().default(false),
  /** Pola nomor sertifikat/surat keterangan UKK; NULL = pola bawaan kontrak. */
  ukkCertificatePattern: text('ukk_certificate_pattern'),
  updatedBy: text('updated_by').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * UKK (tahap 5.5). Kegiatan per tahun ajaran, semester, dan konsentrasi keahlian; tiga pola (lsp, industry, independent).
 * FK komposit dan CHECK ada di migrasi 0112 (SQL tangan). Penanda lapor Dinas/e-Rapor dicatat manual.
 */
export const ukkEvent = pgTable(
  'ukk_event',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    concentrationId: uuid('concentration_id')
      .notNull()
      .references(() => vocationalConcentration.id),
    pattern: text('pattern', { enum: ['lsp', 'industry', 'independent'] }).notNull(),
    title: text('title').notNull(),
    schemeName: text('scheme_name'),
    kkniLevel: smallint('kkni_level'),
    lspName: text('lsp_name'),
    lspLicenseRef: text('lsp_license_ref'),
    partnerId: uuid('partner_id').references(() => pklPartner.id),
    tukName: text('tuk_name'),
    startsOn: date('starts_on'),
    endsOn: date('ends_on'),
    status: text('status', { enum: ['draft', 'active', 'closed'] })
      .notNull()
      .default('draft'),
    reportedToDinasAt: timestamp('reported_to_dinas_at', { withTimezone: true }),
    pushedToEraporAt: timestamp('pushed_to_erapor_at', { withTimezone: true }),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('ukk_event_school_id_uq').on(t.schoolId, t.id),
    index('ukk_event_year_idx').on(t.schoolId, t.academicYearId),
    index('ukk_event_semester_idx').on(t.schoolId, t.semesterId),
  ],
);

/** Penguji kegiatan UKK: internal (guru) atau eksternal (isian bebas). Diganti sekaligus; terhapus bersama kegiatan. */
export const ukkAssessor = pgTable(
  'ukk_assessor',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    eventId: uuid('event_id')
      .notNull()
      .references(() => ukkEvent.id),
    kind: text('kind', { enum: ['internal', 'external'] }).notNull(),
    teacherId: uuid('teacher_id').references(() => teacher.id),
    name: text('name'),
    institution: text('institution'),
    qualification: text('qualification'),
    createdAt: createdAt(),
  },
  (t) => [unique('ukk_assessor_school_id_uq').on(t.schoolId, t.id)],
);

/**
 * Hasil UKK: satu baris per (kegiatan, murid, percobaan). Kategori diturunkan server dari skala saat disimpan dan dibekukan di baris.
 * Hasil yang dipakai rapor/kelulusan = percobaan terakhir yang bernilai.
 */
export const ukkResult = pgTable(
  'ukk_result',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    eventId: uuid('event_id')
      .notNull()
      .references(() => ukkEvent.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => student.id),
    attemptNo: smallint('attempt_no').notNull().default(1),
    practiceScore: numeric('practice_score', { precision: 5, scale: 2, mode: 'number' }),
    theoryScore: numeric('theory_score', { precision: 5, scale: 2, mode: 'number' }),
    finalScore: numeric('final_score', { precision: 5, scale: 2, mode: 'number' }),
    bandCode: text('band_code'),
    bandLabel: text('band_label'),
    competent: boolean('competent'),
    certificateNo: text('certificate_no'),
    statementNo: text('statement_no'),
    passportUnits: text('passport_units').array(),
    note: text('note'),
    updatedBy: text('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('ukk_result_attempt_uq').on(t.eventId, t.studentId, t.attemptNo),
    index('ukk_result_student_idx').on(t.schoolId, t.studentId),
  ],
);

/* ---------- Perubahan paket yayasan (tingkatkan, tambah unit, jadwalkan penurunan) ---------- */

/**
 * Perubahan paket dari portal akun. `upgrade` dan `new_unit` menunggu pembayaran invoice-nya; `downgrade`
 * tidak berbayar dan baru berlaku saat periode berikutnya (status 'scheduled' sampai diterapkan saat perpanjangan).
 */
export const changeOrder = pgTable(
  'change_order',
  {
    id: id(),
    foundationId: uuid('foundation_id')
      .notNull()
      .references(() => foundation.id),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['upgrade', 'new_unit', 'downgrade'] }).notNull(),
    schoolId: uuid('school_id').references(() => school.id),
    /** upgrade: modul tambahan dan tingkat baru; downgrade: modul yang dilepas dan tingkat baru (opsional). */
    payload: jsonb('payload')
      .$type<{
        addModules?: string[];
        removeModules?: string[];
        tier?: string;
        preset?: string | null | undefined;
      }>()
      .notNull(),
    status: text('status', { enum: ['pending_payment', 'scheduled', 'applied', 'canceled'] }).notNull(),
    invoiceId: uuid('invoice_id').references(() => invoice.id),
    createdAt: createdAt(),
  },
  (t) => [index('change_order_foundation_idx').on(t.foundationId)],
);

/* ---------- Domain sendiri sekolah (situs publik, SPMB, verifikasi surat) ---------- */

/**
 * Domain milik sekolah sendiri. `hostname` huruf kecil; unik global hanya untuk baris terverifikasi. Dimiliki hanya jika `status` = 'verified'
 * (DNS TXT berisi `verification_token` sudah terbaca). Resolusi host lintas-sekolah lewat fungsi
 * `resolve_school_domain` (SECURITY DEFINER), bukan lewat RLS.
 */
export const schoolDomain = pgTable(
  'school_domain',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    hostname: text('hostname').notNull(),
    status: text('status', { enum: ['pending', 'verified', 'failed'] })
      .notNull()
      .default('pending'),
    verificationToken: text('verification_token').notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    lastCheckedAt: timestamp('last_checked_at', { withTimezone: true }),
    lastError: text('last_error'),
    createdAt: createdAt(),
  },
  (t) => [
    unique('school_domain_school_hostname_uq').on(t.schoolId, t.hostname),
    uniqueIndex('school_domain_verified_hostname_uq').on(t.hostname).where(sql`${t.status} = 'verified'`),
    index('school_domain_school_idx').on(t.schoolId),
    check('school_domain_hostname_lower_ck', sql`${t.hostname} = lower(${t.hostname})`),
  ],
);

/* ---------- Reset kata sandi dibantu admin sekolah ---------- */

/**
 * Laporan "lupa kata sandi" dari publik (wali/guru/siswa yang tidak bisa menerima email atau OTP). Isian pelapor
 * disimpan apa adanya kecuali NIK (hanya bentuk tersamar). `matchedUserId` hanya petunjuk untuk admin.
 */
export const passwordResetRequest = pgTable(
  'password_reset_request',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    identifierGiven: text('identifier_given'),
    claimedName: text('claimed_name').notNull(),
    claimedInfo: text('claimed_info'),
    contactPhone: text('contact_phone').notNull(),
    status: text('status', { enum: ['new', 'in_progress', 'done', 'rejected'] })
      .notNull()
      .default('new'),
    matchedUserId: text('matched_user_id').references(() => user.id, { onDelete: 'set null' }),
    handledBy: text('handled_by'),
    handledAt: timestamp('handled_at', { withTimezone: true }),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [
    index('password_reset_request_school_idx').on(t.schoolId, t.status, t.createdAt),
    index('password_reset_request_phone_idx').on(t.contactPhone, t.createdAt),
  ],
);

/** Tautan reset sekali pakai buatan admin. Hanya hash token yang disimpan. */
export const passwordResetLink = pgTable(
  'password_reset_link',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    requestId: uuid('request_id').references(() => passwordResetRequest.id, { onDelete: 'set null' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    createdBy: text('created_by').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    channelSent: text('channel_sent', { enum: ['email', 'whatsapp'] }),
    createdAt: createdAt(),
  },
  (t) => [index('password_reset_link_school_idx').on(t.schoolId, t.userId)],
);

/**
 * Sakelar fitur 3.6 per sekolah (sparse: baris tidak ada = semua mati). `journal_enabled` dan `review_enabled` dipakai tahap
 * 3.6.2 dan 3.6.3. CHECK `review_min_per_semester` 1..4 ada di SQL tangan 0122.
 */
export const learningPlanSetting = pgTable('learning_plan_setting', {
  schoolId: uuid('school_id')
    .primaryKey()
    .references(() => school.id),
  planEnabled: boolean('plan_enabled').notNull().default(false),
  journalEnabled: boolean('journal_enabled').notNull().default(false),
  reviewEnabled: boolean('review_enabled').notNull().default(false),
  reviewMinPerSemester: smallint('review_min_per_semester').notNull().default(1),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Perencanaan pembelajaran (tahap 3.6.1): tujuan, langkah, asesmen, dan tautan berkas https opsional. Boleh disunting bebas
 * (tanpa versi). FK komposit (mapel, tahun, semester, guru), CHECK panjang/tautan ada di SQL tangan 0122.
 */
export const learningPlan = pgTable(
  'learning_plan',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    academicYearId: uuid('academic_year_id')
      .notNull()
      .references(() => academicYear.id),
    /** NULL = setahun. */
    semesterId: uuid('semester_id').references(() => semester.id),
    /** NULL = semua tingkat. */
    levelCode: text('level_code'),
    /** Pemilik (guru); NULL = milik sekolah. */
    teacherId: uuid('teacher_id').references(() => teacher.id),
    title: text('title').notNull(),
    goals: text('goals').notNull(),
    steps: text('steps').notNull(),
    assessmentPlan: text('assessment_plan').notNull(),
    linkUrl: text('link_url'),
    createdBy: text('created_by'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('learning_plan_subject_idx').on(t.schoolId, t.subjectId, t.academicYearId)],
);

/** Relasi perencanaan - TP (ternormalisasi). Plan CASCADE, TP NO ACTION; FK komposit di SQL tangan 0122. */
export const learningPlanObjective = pgTable(
  'learning_plan_objective',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    planId: uuid('plan_id')
      .notNull()
      .references(() => learningPlan.id),
    objectiveId: uuid('objective_id')
      .notNull()
      .references(() => learningObjective.id),
  },
  (t) => [primaryKey({ columns: [t.planId, t.objectiveId], name: 'learning_plan_objective_pk' })],
);

/**
 * Jurnal mengajar (tahap 3.6.2): ringkasan materi satu jam pelajaran pada satu tanggal, opsional per sekolah
 * (`learning_plan_setting.journal_enabled`). Satu baris per (sel jadwal, tanggal). `actualTeacherId` = guru pengganti yang
 * mengisi. FK komposit (sel CASCADE, perencanaan SET NULL, guru) dan CHECK panjang ada di SQL tangan 0123.
 */
export const lessonJournal = pgTable(
  'lesson_journal',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    scheduleEntryId: uuid('schedule_entry_id')
      .notNull()
      .references(() => scheduleEntry.id),
    date: date('date').notNull(),
    topic: text('topic').notNull(),
    note: text('note'),
    planId: uuid('plan_id').references(() => learningPlan.id),
    actualTeacherId: uuid('actual_teacher_id').references(() => teacher.id),
    recordedBy: text('recorded_by').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('lesson_journal_uq').on(t.scheduleEntryId, t.date),
    index('lesson_journal_school_date_idx').on(t.schoolId, t.date),
  ],
);

/** Relasi jurnal - TP (ternormalisasi). Jurnal CASCADE, TP NO ACTION; FK komposit di SQL tangan 0123. */
export const lessonJournalObjective = pgTable(
  'lesson_journal_objective',
  {
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    journalId: uuid('journal_id')
      .notNull()
      .references(() => lessonJournal.id),
    objectiveId: uuid('objective_id')
      .notNull()
      .references(() => learningObjective.id),
  },
  (t) => [primaryKey({ columns: [t.journalId, t.objectiveId], name: 'lesson_journal_objective_pk' })],
);

/**
 * Penilaian proses pembelajaran (tahap 3.6.3, C12): refleksi guru (`self`), sejawat, kepala sekolah, dan murid (agregat anonim
 * yang diinput staf). Opsional per sekolah (`learning_plan_setting.review_enabled`); hanya melaporkan, tidak memengaruhi nilai
 * atau rapor. `ratings` = {kunci butir: 1..4}, kunci dari kontrak. FK komposit (semester, guru, guru penilai), CHECK jenis/jumlah
 * responden/catatan ada di SQL tangan 0124.
 */
export const learningProcessReview = pgTable(
  'learning_process_review',
  {
    id: id(),
    schoolId: uuid('school_id')
      .notNull()
      .references(() => school.id),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semester.id),
    /** Guru yang ditinjau. */
    teacherId: uuid('teacher_id')
      .notNull()
      .references(() => teacher.id),
    reviewerKind: text('reviewer_kind', { enum: ['self', 'peer', 'principal', 'student'] }).notNull(),
    /** Hanya untuk `peer` (guru penilai). */
    reviewerTeacherId: uuid('reviewer_teacher_id').references(() => teacher.id),
    reviewedOn: date('reviewed_on').notNull(),
    ratings: jsonb('ratings').$type<Record<string, number>>(),
    /** Hanya untuk `student` (agregat anonim). */
    respondentCount: integer('respondent_count'),
    note: text('note'),
    sharedWithTeacher: boolean('shared_with_teacher').notNull().default(false),
    recordedBy: text('recorded_by').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('learning_process_review_teacher_idx').on(t.schoolId, t.semesterId, t.teacherId)],
);
