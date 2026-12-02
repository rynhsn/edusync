import {
  Award,
  BookOpenCheck,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  FileText,
  Globe,
  HeartHandshake,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  Smartphone,
  Sparkles,
  UserPlus,
  Wallet,
} from 'lucide-react';

/** Kunci modul = kunci katalog (packages/contracts catalog). Modul inti: schedule dan announcements. */
export const MODULE_KEYS = [
  'schedule',
  'announcements',
  'attendance',
  'grades',
  'exams',
  'tahfidz',
  'extracurricular',
  'internship',
  'finance',
  'messaging',
  'parent_portal',
  'website',
  'administration',
  'admissions',
] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export const MODULE_GROUPS = ['academic', 'attendance', 'finance', 'communication', 'admin'] as const;
export type ModuleGroup = (typeof MODULE_GROUPS)[number];

export interface ModuleCopy {
  tagline: string;
  benefits: readonly (readonly [title: string, body: string])[];
  steps: readonly string[];
  users: readonly string[];
}

export interface ModuleDef {
  group: ModuleGroup;
  icon: LucideIcon;
  related: readonly ModuleKey[];
  id: ModuleCopy;
  en: ModuleCopy;
}

export const MODULES: Record<ModuleKey, ModuleDef> = {
  schedule: {
    group: 'academic',
    icon: CalendarDays,
    related: ['attendance', 'grades', 'announcements'],
    id: {
      tagline:
        'Jadwal pelajaran yang rapi, bebas bentrok, dan bisa dilihat guru, murid, dan wali kapan saja.',
      benefits: [
        ['Bebas bentrok', 'Guru dan ruang yang sama tidak bisa terjadwal dua kali di jam yang sama.'],
        [
          'Satu jadwal untuk semua',
          'Guru melihat jadwal mengajarnya, murid melihat jadwal kelasnya, tanpa cetak ulang.',
        ],
        ['Dasar modul lain', 'Absensi per jam dan jurnal mengajar langsung mengikuti jadwal ini.'],
      ],
      steps: [
        'Atur jam pelajaran dan hari efektif sekolah.',
        'Tetapkan guru, mata pelajaran, dan ruang untuk tiap kelas.',
        'Jadwal langsung tampil di akun guru, murid, dan wali.',
      ],
      users: ['Wakil kepala sekolah bidang kurikulum', 'Guru dan wali kelas', 'Murid dan wali murid'],
    },
    en: {
      tagline: 'A clean, clash-free timetable that teachers, students, and parents can check any time.',
      benefits: [
        ['No clashes', 'The same teacher or room cannot be booked twice in the same slot.'],
        [
          'One timetable for everyone',
          'Teachers see their teaching schedule and students see their class, no reprinting.',
        ],
        ['The base for other modules', 'Per-period attendance and teaching journals follow this timetable.'],
      ],
      steps: [
        'Set the lesson periods and effective school days.',
        'Assign teachers, subjects, and rooms to each class.',
        'The timetable appears in every teacher, student, and parent account.',
      ],
      users: ['Vice principal for curriculum', 'Teachers and homeroom teachers', 'Students and parents'],
    },
  },
  announcements: {
    group: 'communication',
    icon: Megaphone,
    related: ['messaging', 'website', 'parent_portal'],
    id: {
      tagline: 'Pengumuman dan agenda sekolah sampai ke orang yang tepat, tanpa grup yang riuh.',
      benefits: [
        ['Tepat sasaran', 'Kirim ke seluruh sekolah, satu kelas, atau satu peran saja.'],
        ['Agenda terpusat', 'Kalender kegiatan, libur, dan ujian ada di satu tempat.'],
        ['Tampil di situs', 'Pengumuman yang Anda tandai publik bisa muncul di situs sekolah.'],
      ],
      steps: [
        'Tulis pengumuman atau tambah agenda.',
        'Pilih siapa penerimanya.',
        'Terbit, dan penerima melihatnya di akun masing-masing.',
      ],
      users: ['Tata usaha dan humas', 'Guru dan wali kelas', 'Wali murid'],
    },
    en: {
      tagline: 'School announcements and events reach the right people without noisy group chats.',
      benefits: [
        ['Targeted', 'Send to the whole school, one class, or one role only.'],
        ['One calendar', 'Events, holidays, and exam dates live in one place.'],
        ['Shown on the website', 'Announcements marked public can appear on the school website.'],
      ],
      steps: [
        'Write an announcement or add an event.',
        'Choose who receives it.',
        'Publish, and recipients see it in their own accounts.',
      ],
      users: ['Administration and public relations', 'Teachers and homeroom teachers', 'Parents'],
    },
  },
  attendance: {
    group: 'attendance',
    icon: CalendarCheck,
    related: ['parent_portal', 'messaging', 'grades'],
    id: {
      tagline: 'Absensi murid dan guru dalam hitungan detik, rekapnya jadi sendiri.',
      benefits: [
        ['Cepat dipakai', 'Guru menandai hadir, sakit, izin, atau alpa langsung dari ponsel atau laptop.'],
        ['Rekap otomatis', 'Rekap harian, bulanan, dan semester tersusun tanpa menghitung manual.'],
        [
          'Wali tahu lebih awal',
          'Wali melihat kehadiran anaknya, dan bisa diberi tahu bila anak tidak hadir.',
        ],
      ],
      steps: [
        'Guru membuka kelas pada jam pelajarannya.',
        'Tandai kehadiran tiap murid.',
        'Rekap dan grafik kehadiran terisi otomatis.',
      ],
      users: ['Guru mata pelajaran dan wali kelas', 'Tata usaha dan kesiswaan', 'Wali murid'],
    },
    en: {
      tagline: 'Student and teacher attendance in seconds, with reports that build themselves.',
      benefits: [
        ['Fast to use', 'Teachers mark present, sick, excused, or absent from a phone or laptop.'],
        ['Automatic reports', 'Daily, monthly, and semester summaries without manual counting.'],
        ['Parents know early', 'Parents see their child attendance and can be notified of absences.'],
      ],
      steps: [
        'The teacher opens the class during their lesson.',
        'Mark each student.',
        'Summaries and charts fill in automatically.',
      ],
      users: ['Subject and homeroom teachers', 'Administration and student affairs', 'Parents'],
    },
  },
  grades: {
    group: 'academic',
    icon: BookOpenCheck,
    related: ['exams', 'attendance', 'parent_portal'],
    id: {
      tagline: 'Dari input nilai sampai rapor siap cetak, mengikuti aturan penilaian sekolah Anda.',
      benefits: [
        ['Penilaian fleksibel', 'Atur kategori, bobot, dan KKTP sesuai kurikulum yang dipakai sekolah.'],
        ['Rapor siap cetak', 'Nilai, kehadiran, dan catatan wali kelas menyatu dalam satu rapor PDF.'],
        ['Jejak yang jelas', 'Perubahan nilai tercatat, jadi mudah ditelusuri saat dibutuhkan.'],
      ],
      steps: [
        'Atur komponen dan bobot penilaian.',
        'Guru mengisi nilai per kelas, boleh impor dari lembar kerja.',
        'Wali kelas memeriksa, lalu rapor dicetak atau dibagikan daring.',
      ],
      users: ['Guru mata pelajaran', 'Wali kelas', 'Kepala sekolah dan kurikulum'],
    },
    en: {
      tagline: 'From entering marks to print-ready report cards, following your school assessment rules.',
      benefits: [
        ['Flexible assessment', 'Set categories, weights, and learning goals to match your curriculum.'],
        ['Print-ready reports', 'Grades, attendance, and homeroom notes come together in one PDF report.'],
        ['A clear trail', 'Grade changes are recorded, so they are easy to trace later.'],
      ],
      steps: [
        'Set assessment components and weights.',
        'Teachers enter marks per class, or import from a spreadsheet.',
        'Homeroom teachers review, then reports are printed or shared online.',
      ],
      users: ['Subject teachers', 'Homeroom teachers', 'Principal and curriculum team'],
    },
  },
  exams: {
    group: 'academic',
    icon: ClipboardList,
    related: ['grades', 'attendance', 'administration'],
    id: {
      tagline: 'Bank soal, naskah ujian, dan koreksi lembar jawab dalam satu alur.',
      benefits: [
        ['Bank soal terpakai ulang', 'Soal tersimpan per mapel dan bisa dipakai lagi tiap semester.'],
        ['Naskah dan kartu peserta', 'Susun naskah, nomor peserta, dan kartu ujian tanpa salin tempel.'],
        ['Koreksi lebih ringan', 'Hasil ujian masuk ke nilai, tidak perlu ketik ulang.'],
      ],
      steps: [
        'Guru menulis atau mengimpor soal ke bank soal.',
        'Susun naskah dan jadwal ujian.',
        'Koreksi, lalu nilai mengalir ke buku nilai.',
      ],
      users: ['Guru mata pelajaran', 'Panitia ujian', 'Wakil kurikulum'],
    },
    en: {
      tagline: 'Question bank, exam papers, and answer-sheet scoring in a single flow.',
      benefits: [
        ['Reusable question bank', 'Questions are stored per subject and reused every semester.'],
        ['Papers and exam cards', 'Compose papers, participant numbers, and exam cards without copy-paste.'],
        ['Lighter scoring', 'Exam results flow into grades, no retyping.'],
      ],
      steps: [
        'Teachers write or import questions into the bank.',
        'Compose papers and the exam schedule.',
        'Score, and marks flow into the gradebook.',
      ],
      users: ['Subject teachers', 'Exam committee', 'Curriculum vice principal'],
    },
  },
  tahfidz: {
    group: 'academic',
    icon: Sparkles,
    related: ['grades', 'parent_portal', 'attendance'],
    id: {
      tagline: 'Catat setoran hafalan dan ibadah harian murid, lengkap dengan progresnya.',
      benefits: [
        ['Setoran tercatat rapi', 'Surah, ayat, dan penilaian tiap setoran tersimpan per murid.'],
        ['Progres terlihat', 'Guru dan wali melihat sejauh mana hafalan berjalan.'],
        ['Sesuai ritme sekolah', 'Cocok untuk madrasah, pesantren, dan sekolah Islam terpadu.'],
      ],
      steps: [
        'Pilih murid dan kelompok halaqah.',
        'Catat setoran: surah, ayat, dan nilai.',
        'Pantau progres dan cetak laporan hafalan.',
      ],
      users: ['Guru tahfidz dan pembina', 'Wali kelas', 'Wali murid'],
    },
    en: {
      tagline: 'Record memorisation sessions and daily worship habits, with progress at a glance.',
      benefits: [
        ['Tidy records', 'Surah, verses, and the score of each session are kept per student.'],
        ['Visible progress', 'Teachers and parents see how far memorisation has come.'],
        ['Fits your routine', 'Made for madrasahs, boarding schools, and Islamic schools.'],
      ],
      steps: [
        'Pick a student and their halaqah group.',
        'Record the session: surah, verses, and score.',
        'Track progress and print memorisation reports.',
      ],
      users: ['Tahfidz teachers and mentors', 'Homeroom teachers', 'Parents'],
    },
  },
  extracurricular: {
    group: 'academic',
    icon: Award,
    related: ['grades', 'attendance', 'parent_portal'],
    id: {
      tagline: 'Kelola kegiatan ekstrakurikuler, anggota, dan penilaiannya.',
      benefits: [
        ['Anggota terdata', 'Murid mendaftar dan pembina melihat daftar anggota yang jelas.'],
        ['Kehadiran kegiatan', 'Catat pertemuan dan kehadiran setiap sesi.'],
        ['Masuk ke rapor', 'Penilaian ekstrakurikuler bisa tampil di rapor.'],
      ],
      steps: [
        'Buat kegiatan dan tentukan pembinanya.',
        'Murid didaftarkan sebagai anggota.',
        'Pembina mencatat kehadiran dan penilaian.',
      ],
      users: ['Pembina ekstrakurikuler', 'Wakil kesiswaan', 'Murid dan wali'],
    },
    en: {
      tagline: 'Manage extracurricular activities, members, and their assessment.',
      benefits: [
        ['Members on record', 'Students join and mentors see a clear member list.'],
        ['Session attendance', 'Record meetings and attendance for every session.'],
        ['Into the report card', 'Extracurricular assessment can appear on the report card.'],
      ],
      steps: [
        'Create the activity and assign a mentor.',
        'Enrol students as members.',
        'The mentor records attendance and assessment.',
      ],
      users: ['Extracurricular mentors', 'Student affairs vice principal', 'Students and parents'],
    },
  },
  internship: {
    group: 'attendance',
    icon: HeartHandshake,
    related: ['administration', 'grades', 'attendance'],
    id: {
      tagline: 'Pantau PKL dan prakerin: penempatan, jurnal, bimbingan, sampai nilai akhir.',
      benefits: [
        ['Penempatan terkelola', 'Data industri mitra, pembimbing, dan peserta ada di satu tempat.'],
        ['Jurnal dan bimbingan', 'Murid mengisi jurnal, pembimbing memantau dan memberi catatan.'],
        ['Nilai terhimpun', 'Penilaian dari sekolah dan industri terkumpul untuk rapor PKL.'],
      ],
      steps: [
        'Catat industri mitra dan kuotanya.',
        'Tempatkan murid dan tetapkan pembimbing.',
        'Pantau jurnal, lalu rekap penilaian akhir.',
      ],
      users: ['Koordinator PKL dan humas industri', 'Guru pembimbing', 'Murid SMK'],
    },
    en: {
      tagline: 'Follow vocational internships: placement, journals, supervision, and final marks.',
      benefits: [
        ['Managed placements', 'Partner companies, supervisors, and participants in one place.'],
        ['Journals and supervision', 'Students fill in journals while supervisors monitor and comment.'],
        ['Marks gathered', 'School and company assessments come together for the internship report.'],
      ],
      steps: [
        'Record partner companies and their quota.',
        'Place students and assign supervisors.',
        'Monitor journals, then compile final assessment.',
      ],
      users: ['Internship coordinator', 'Supervising teachers', 'Vocational students'],
    },
  },
  finance: {
    group: 'finance',
    icon: Wallet,
    related: ['messaging', 'parent_portal', 'administration'],
    id: {
      tagline: 'Tagihan SPP dan biaya sekolah yang jelas, pembayaran tercatat, laporan siap kapan saja.',
      benefits: [
        ['Tagihan otomatis', 'Buat tagihan bulanan atau sekali bayar untuk banyak murid sekaligus.'],
        ['Pembayaran tercatat', 'Tunai, transfer, atau daring tercatat dan lunasnya langsung terlihat.'],
        ['Laporan keuangan', 'Rekap penerimaan dan tunggakan tersusun tanpa buku besar manual.'],
      ],
      steps: [
        'Atur jenis biaya dan tarifnya.',
        'Terbitkan tagihan ke murid atau kelas.',
        'Catat pembayaran, kirim pengingat, lihat laporan.',
      ],
      users: ['Bendahara dan staf keuangan', 'Kepala sekolah dan yayasan', 'Wali murid'],
    },
    en: {
      tagline: 'Clear tuition and fee invoices, recorded payments, and reports whenever you need them.',
      benefits: [
        ['Automatic invoices', 'Create monthly or one-off invoices for many students at once.'],
        ['Payments on record', 'Cash, transfer, or online payments are recorded and paid status is instant.'],
        ['Financial reports', 'Receipts and arrears summaries without a manual ledger.'],
      ],
      steps: [
        'Set fee types and rates.',
        'Issue invoices to students or classes.',
        'Record payments, send reminders, view reports.',
      ],
      users: ['Treasurer and finance staff', 'Principal and foundation', 'Parents'],
    },
  },
  messaging: {
    group: 'communication',
    icon: MessageCircle,
    related: ['attendance', 'finance', 'announcements'],
    id: {
      tagline: 'Notifikasi WhatsApp otomatis untuk kehadiran, tagihan, dan pengumuman.',
      benefits: [
        ['Sampai ke ponsel wali', 'Pesan dikirim ke WhatsApp, tempat wali memang sehari-hari membaca.'],
        ['Otomatis dan terkontrol', 'Pilih kejadian yang memicu pesan, dan lihat riwayat pengirimannya.'],
        ['Tanpa kirim satu-satu', 'Pengingat tagihan dan pengumuman terkirim massal, tetap bernama.'],
      ],
      steps: [
        'Hubungkan nomor WhatsApp sekolah.',
        'Pilih kejadian yang dikirimi pesan.',
        'Pesan terkirim otomatis, riwayatnya bisa dilihat.',
      ],
      users: ['Tata usaha dan humas', 'Bendahara', 'Wali murid sebagai penerima'],
    },
    en: {
      tagline: 'Automatic WhatsApp notifications for attendance, invoices, and announcements.',
      benefits: [
        ['Straight to parents phones', 'Messages go to WhatsApp, where parents already read every day.'],
        [
          'Automatic yet controlled',
          'Choose which events trigger a message and review the delivery history.',
        ],
        ['No one-by-one sending', 'Fee reminders and announcements go out in bulk, still personalised.'],
      ],
      steps: [
        'Connect the school WhatsApp number.',
        'Choose which events send a message.',
        'Messages go out automatically and the history is visible.',
      ],
      users: ['Administration and public relations', 'Treasurer', 'Parents as recipients'],
    },
  },
  parent_portal: {
    group: 'communication',
    icon: Smartphone,
    related: ['attendance', 'finance', 'grades'],
    id: {
      tagline: 'Wali dan murid punya akun sendiri untuk melihat jadwal, kehadiran, nilai, dan tagihan.',
      benefits: [
        ['Transparan', 'Wali melihat perkembangan anak kapan saja tanpa menunggu pembagian rapor.'],
        ['Akun aman', 'Setiap wali mendapat undangan dan hanya melihat data anaknya sendiri.'],
        ['Murid ikut mandiri', 'Murid bisa melihat jadwal, tugas, dan pengumuman sendiri.'],
      ],
      steps: [
        'Sekolah mengundang wali dan murid.',
        'Mereka membuat kata sandi dan masuk.',
        'Data anak tampil sesuai modul yang aktif.',
      ],
      users: ['Wali murid', 'Murid', 'Tata usaha yang mengelola undangan'],
    },
    en: {
      tagline: 'Parents and students get their own accounts to see schedule, attendance, grades, and fees.',
      benefits: [
        ['Transparent', 'Parents follow their child progress any time, without waiting for report day.'],
        ['Secure accounts', 'Each parent is invited and only sees their own child data.'],
        ['Independent students', 'Students check their own timetable, tasks, and announcements.'],
      ],
      steps: [
        'The school invites parents and students.',
        'They set a password and sign in.',
        'Child data shows according to the modules that are active.',
      ],
      users: ['Parents', 'Students', 'Administration managing invitations'],
    },
  },
  website: {
    group: 'communication',
    icon: Globe,
    related: ['announcements', 'admissions', 'messaging'],
    id: {
      tagline: 'Situs resmi sekolah dengan alamat sendiri, tanpa perlu ahli web.',
      benefits: [
        ['Cepat terbit', 'Pilih tampilan, isi profil, dan situs langsung tayang di alamat sekolah.'],
        ['Konten dinamis', 'Pengumuman dan agenda dari aplikasi tampil otomatis.'],
        ['Domain sendiri', 'Pakai subdomain Edusync atau sambungkan domain milik sekolah.'],
      ],
      steps: [
        'Pilih tampilan dan isi profil sekolah.',
        'Atur menu, halaman, dan gambar.',
        'Terbitkan, lalu bagikan alamatnya.',
      ],
      users: ['Humas dan admin sekolah', 'Calon orang tua dan masyarakat', 'Alumni'],
    },
    en: {
      tagline: 'An official school website on its own address, no web expert needed.',
      benefits: [
        ['Live fast', 'Pick a look, fill in the profile, and the site is live at the school address.'],
        ['Dynamic content', 'Announcements and events from the app appear automatically.'],
        ['Your own domain', 'Use an Edusync subdomain or connect the school own domain.'],
      ],
      steps: [
        'Pick a look and fill in the school profile.',
        'Set up menus, pages, and images.',
        'Publish and share the address.',
      ],
      users: ['Public relations and school admins', 'Prospective parents and the public', 'Alumni'],
    },
  },
  administration: {
    group: 'admin',
    icon: FileText,
    related: ['internship', 'admissions', 'finance'],
    id: {
      tagline: 'Surat, dokumen, dan arsip sekolah dibuat dari template, bukan diketik ulang.',
      benefits: [
        ['Template siap pakai', 'Surat keterangan dan dokumen resmi terisi otomatis dari data murid.'],
        ['Nomor surat teratur', 'Penomoran dan arsip tersimpan rapi dan mudah dicari.'],
        [
          'Data induk terpusat',
          'Data murid, guru, dan kelas dikelola di satu tempat, bisa impor dari lembar kerja.',
        ],
      ],
      steps: [
        'Siapkan template dokumen sekolah.',
        'Pilih murid atau guru, data terisi otomatis.',
        'Cetak atau simpan sebagai PDF.',
      ],
      users: ['Staf tata usaha', 'Kepala sekolah', 'Operator data sekolah'],
    },
    en: {
      tagline: 'Letters, documents, and school records generated from templates, not retyped.',
      benefits: [
        ['Ready templates', 'Certificates and official documents fill in automatically from student data.'],
        ['Orderly numbering', 'Numbering and archives are kept tidy and searchable.'],
        [
          'Central master data',
          'Students, teachers, and classes managed in one place, with spreadsheet import.',
        ],
      ],
      steps: [
        'Prepare the school document templates.',
        'Pick a student or teacher and data fills in.',
        'Print or save as PDF.',
      ],
      users: ['Administration staff', 'Principal', 'Data operators'],
    },
  },
  admissions: {
    group: 'admin',
    icon: UserPlus,
    related: ['website', 'administration', 'finance'],
    id: {
      tagline: 'Penerimaan murid baru (SPMB) daring dari pendaftaran sampai pengumuman hasil.',
      benefits: [
        ['Pendaftaran daring', 'Calon murid mendaftar lewat formulir dan mengunggah berkas sendiri.'],
        ['Seleksi tertata', 'Panitia memverifikasi berkas dan mengelola status tiap pendaftar.'],
        ['Langsung jadi murid', 'Pendaftar yang diterima dipindahkan menjadi murid tanpa input ulang.'],
      ],
      steps: [
        'Buka gelombang pendaftaran dan atur persyaratan.',
        'Calon murid mendaftar dan unggah berkas.',
        'Panitia memverifikasi, mengumumkan hasil, dan menerima murid.',
      ],
      users: ['Panitia SPMB', 'Calon murid dan orang tua', 'Kepala sekolah'],
    },
    en: {
      tagline: 'Online new-student admissions, from registration to result announcement.',
      benefits: [
        ['Online registration', 'Applicants register through a form and upload their own documents.'],
        ['Orderly selection', 'The committee verifies documents and manages each applicant status.'],
        ['Straight to enrolment', 'Accepted applicants become students without re-entering data.'],
      ],
      steps: [
        'Open an admission wave and set requirements.',
        'Applicants register and upload documents.',
        'The committee verifies, announces results, and enrols students.',
      ],
      users: ['Admissions committee', 'Applicants and parents', 'Principal'],
    },
  },
};

export const MODULE_SLUG = (key: ModuleKey) => key.replace(/_/g, '-');
const BY_SLUG = new Map(MODULE_KEYS.map((k) => [MODULE_SLUG(k), k]));
export const moduleFromSlug = (slug: string): ModuleKey | null => BY_SLUG.get(slug) ?? null;

export const modulesOf = (group: ModuleGroup) => MODULE_KEYS.filter((k) => MODULES[k].group === group);
export const moduleCopy = (key: ModuleKey, locale: string): ModuleCopy =>
  locale === 'en' ? MODULES[key].en : MODULES[key].id;
