/**
 * Katalog izin. Format `sumber:aksi`. Modul baru menambah izinnya di sini,
 * karena API dan UI membaca daftar yang sama.
 */
export const PERMISSIONS = [
  'member:read',
  'member:manage',
  'role:manage',
  'academic_year:read',
  'academic_year:manage',
  'promotion:manage',
  'graduation:read',
  'graduation:manage',
  'curriculum:manage',
  'class:read',
  'class:manage',
  'student:read',
  'student:manage',
  'teacher:read',
  'teacher:manage',
  'subject:read',
  'subject:manage',
  'subject_choice:manage',
  'teaching_plan:write',
  'teaching_review:manage',
  'schedule:read',
  'schedule:manage',
  'attendance:read',
  'attendance:manage',
  'attendance:configure',
  'extracurricular:read',
  'extracurricular:manage',
  'cocurricular:read',
  'cocurricular:manage',
  'grade:read',
  'grade:input',
  'grade:configure',
  'grade:read_all',
  'report_card:read',
  'report_card:manage',
  'report_card:read_all',
  'finance:read',
  'finance:pay',
  'finance:manage',
  'message:read',
  'message:manage',
  'message:send',
  'message:broadcast',
  'tahfidz:read',
  'tahfidz:manage',
  'letter:read',
  'letter:manage',
  'letter:sign',
  'pkl:read',
  'pkl:manage',
  'ukk:read',
  'ukk:manage',
  'exam:read',
  'exam:author',
  'exam:manage',
  'admission:read',
  'admission:manage',
  'school:manage',
  'portal:read',
  'portal:respond',
  'announcement:read',
  'announcement:manage',
  'audit:read',
  'account:reset',
  'data_export:run',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}

/** Aksi yang tanpa `sumber:read` tidak berguna: halamannya kosong atau daftar pilihannya tak terisi. */
const NEEDS_READ = new Set([
  'manage',
  'input',
  'pay',
  'configure',
  'author',
  'sign',
  'send',
  'broadcast',
  'respond',
  'read_all',
]);

/** Persyaratan khusus di luar aturan umum (tiap aksi di atas butuh `sumber:read`). */
const SPECIFIC_REQUIRES: Partial<Record<Permission, readonly Permission[]>> = {
  'member:manage': ['member:read'],
  'role:manage': ['member:read'],
  'audit:read': ['member:read'],
  'account:reset': ['member:read'],
  'promotion:manage': ['class:read', 'student:read', 'academic_year:read'],
  'graduation:read': ['student:read', 'class:read'],
  'curriculum:manage': ['subject:read'],
  'class:read': ['academic_year:read'],
  'student:read': ['class:read'],
  'subject_choice:manage': ['subject:read', 'class:read', 'student:read'],
  'teaching_plan:write': ['subject:read', 'class:read'],
  'teaching_review:manage': ['subject:read', 'teacher:read'],
  // Nama guru di jadwal dikirim endpoint jadwal sendiri; daftar guru (teacher:read) sengaja tidak ikut.
  'schedule:read': ['class:read', 'subject:read'],
  'attendance:read': ['student:read', 'class:read'],
  'extracurricular:read': ['student:read'],
  'cocurricular:read': ['class:read', 'student:read'],
  'grade:read': ['class:read', 'subject:read', 'student:read'],
  'report_card:read': ['grade:read'],
  'report_card:read_all': ['grade:read_all'],
  'finance:read': ['student:read', 'class:read'],
  'tahfidz:read': ['student:read'],
  'pkl:read': ['student:read'],
  'ukk:read': ['student:read'],
  'exam:read': ['subject:read', 'class:read'],
  'exam:manage': ['exam:author'],
  'message:broadcast': ['message:send'],
  'data_export:run': ['student:read', 'class:read'],
};

/** Izin langsung yang dibutuhkan tiap izin (tanpa turunan; pakai `withPermissionRequirements` untuk yang lengkap). */
export const PERMISSION_REQUIRES: Partial<Record<Permission, readonly Permission[]>> = (() => {
  const out: Partial<Record<Permission, Permission[]>> = {};
  for (const p of PERMISSIONS) {
    const [res = '', action = ''] = p.split(':');
    const list = new Set<Permission>(SPECIFIC_REQUIRES[p] ?? []);
    const read = `${res}:read` as Permission;
    if (NEEDS_READ.has(action) && isPermission(read)) list.add(read);
    list.delete(p);
    if (list.size > 0) out[p] = [...list];
  }
  return out;
})();

/** Izin ditambah semua izin yang dibutuhkannya (transitif), urutan mengikuti PERMISSIONS. */
export function withPermissionRequirements(perms: Iterable<string>): Permission[] {
  const have = new Set<Permission>();
  const visit = (p: Permission) => {
    if (have.has(p)) return;
    have.add(p);
    for (const r of PERMISSION_REQUIRES[p] ?? []) visit(r);
  };
  for (const p of perms) if (isPermission(p)) visit(p);
  return PERMISSIONS.filter((p) => have.has(p));
}

/** Semua izin yang (langsung atau tidak) bergantung pada `perm`; dicabut bersama saat `perm` dicabut. */
export function dependentsOf(perm: Permission): Permission[] {
  return PERMISSIONS.filter((p) => p !== perm && withPermissionRequirements([p]).includes(perm));
}

const RESOURCE_MODULE: Record<string, string> = {
  attendance: 'attendance',
  grade: 'grades',
  report_card: 'grades',
  cocurricular: 'grades',
  graduation: 'grades',
  exam: 'exams',
  finance: 'finance',
  tahfidz: 'tahfidz',
  pkl: 'internship',
  ukk: 'internship',
  letter: 'administration',
  admission: 'admissions',
  message: 'messaging',
  extracurricular: 'extracurricular',
  portal: 'parent_portal',
};

/** Modul berbayar pemilik izin. Izin tanpa entri selalu aktif (inti; schedule dan announcement sengaja tak dipetakan). */
export const PERMISSION_MODULE: Partial<Record<Permission, string>> = Object.fromEntries(
  PERMISSIONS.flatMap((p) => {
    const m = RESOURCE_MODULE[p.split(':')[0] ?? ''];
    return m ? [[p, m]] : [];
  }),
);

export interface SystemRole {
  name: string;
  permissions: readonly Permission[];
}

/** Peran bawaan yang dibuat untuk setiap sekolah. Sekolah boleh mengubahnya. */
export const SYSTEM_ROLES = {
  school_admin: { name: 'Admin sekolah', permissions: PERMISSIONS },
  principal: {
    name: 'Kepala sekolah',
    permissions: [
      'member:read',
      'academic_year:read',
      'class:read',
      'student:read',
      'teacher:read',
      'subject:read',
      'teaching_review:manage',
      'schedule:read',
      'attendance:read',
      'extracurricular:read',
      'grade:read',
      'grade:read_all',
      'report_card:read',
      'report_card:read_all',
      'cocurricular:read',
      'graduation:read',
      'finance:read',
      'message:read',
      'message:send',
      'tahfidz:read',
      'letter:read',
      'letter:sign',
      'pkl:read',
      'ukk:read',
      'exam:read',
      'admission:read',
      'announcement:read',
      'audit:read',
    ],
  },
  curriculum: {
    name: 'Kurikulum',
    permissions: [
      'academic_year:read',
      'academic_year:manage',
      'promotion:manage',
      'graduation:read',
      'graduation:manage',
      'curriculum:manage',
      'class:read',
      'class:manage',
      'subject:read',
      'subject:manage',
      'subject_choice:manage',
      'teaching_plan:write',
      'teaching_review:manage',
      'student:read',
      'teacher:read',
      'schedule:read',
      'schedule:manage',
      'attendance:read',
      'extracurricular:read',
      'extracurricular:manage',
      'cocurricular:read',
      'cocurricular:manage',
      'ukk:read',
      'ukk:manage',
      'grade:read',
      'grade:configure',
      'grade:read_all',
      'report_card:read',
      'report_card:manage',
      'report_card:read_all',
      'exam:read',
      'exam:author',
      'exam:manage',
      'announcement:read',
      'data_export:run',
    ],
  },
  treasurer: {
    name: 'Bendahara',
    permissions: [
      'academic_year:read',
      'class:read',
      'student:read',
      'finance:read',
      'finance:pay',
      'finance:manage',
      'announcement:read',
    ],
  },
  operator: {
    name: 'Operator',
    permissions: [
      'member:read',
      'academic_year:read',
      'academic_year:manage',
      'class:read',
      'class:manage',
      'student:read',
      'student:manage',
      'teacher:read',
      'teacher:manage',
      'subject:read',
      'subject:manage',
      'subject_choice:manage',
      'schedule:read',
      'schedule:manage',
      'attendance:read',
      'attendance:manage',
      'attendance:configure',
      'extracurricular:read',
      'extracurricular:manage',
      'cocurricular:read',
      'grade:read',
      'grade:configure',
      'grade:input',
      'report_card:read',
      'report_card:manage',
      'graduation:read',
      'finance:read',
      'message:read',
      'message:manage',
      'message:send',
      'message:broadcast',
      'tahfidz:read',
      'tahfidz:manage',
      'letter:read',
      'letter:manage',
      'pkl:read',
      'pkl:manage',
      'ukk:read',
      'exam:read',
      'exam:author',
      'exam:manage',
      'admission:read',
      'admission:manage',
      'announcement:read',
      'announcement:manage',
      'school:manage',
      'account:reset',
      'data_export:run',
    ],
  },
  teacher: {
    name: 'Guru',
    permissions: [
      'academic_year:read',
      'class:read',
      'student:read',
      'subject:read',
      'teaching_plan:write',
      'schedule:read',
      'attendance:read',
      'attendance:manage',
      'extracurricular:read',
      'cocurricular:read',
      'grade:read',
      'grade:input',
      'report_card:read',
      'tahfidz:read',
      'pkl:read',
      'ukk:read',
      'exam:read',
      'exam:author',
      'announcement:read',
    ],
  },
  guardian: { name: 'Wali', permissions: ['portal:read', 'portal:respond'] },
  student: { name: 'Murid', permissions: ['portal:read'] },
} as const satisfies Record<string, SystemRole>;

export type SystemRoleKey = keyof typeof SYSTEM_ROLES;
