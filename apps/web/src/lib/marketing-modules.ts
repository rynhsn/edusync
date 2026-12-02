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
      tagline: 'Jadwal pelajaran yang rapi dan bebas bentrok guru, bisa dilihat per kelas atau per guru.',
      benefits: [
        ['Bebas bentrok', 'Satu guru tidak bisa dijadwalkan di dua kelas pada hari dan jam yang sama.'],
        [
          'Per kelas dan per guru',
          'Lihat jadwal sebuah kelas, atau jadwal mengajar seorang guru untuk memeriksa apakah terlalu padat.',
        ],
        ['Dasar modul lain', 'Absensi per jam pelajaran mengikuti jadwal ini.'],
      ],
      steps: [
        'Atur jam pelajaran (bisa dibuat otomatis) dan hari efektif sekolah.',
        'Tetapkan guru pengampu tiap mata pelajaran di kelas, lalu isi kotak jadwal.',
        'Guru dan staf melihat jadwal per kelas atau per guru.',
      ],
      users: ['Staf kurikulum', 'Guru dan wali kelas', 'Admin dan operator sekolah'],
    },
    en: {
      tagline: 'A tidy timetable with no teacher clashes, viewable per class or per teacher.',
      benefits: [
        ['No clashes', 'A teacher cannot be scheduled in two classes in the same slot.'],
        [
          'Per class and per teacher',
          "See a class's timetable, or a teacher's teaching load to check whether it is too packed.",
        ],
        ['The base for other modules', 'Per-period attendance follows this timetable.'],
      ],
      steps: [
        'Set the lesson periods (can be generated) and effective school days.',
        'Assign the teacher for each subject in a class, then fill in the timetable cells.',
        'Teachers and staff see the timetable per class or per teacher.',
      ],
      users: ['Curriculum staff', 'Teachers and homeroom teachers', 'School admins and operators'],
    },
  },
  announcements: {
    group: 'communication',
    icon: Megaphone,
    related: ['messaging', 'website', 'parent_portal'],
    id: {
      tagline: 'Berita, agenda, dan pemberitahuan sekolah sampai ke orang yang tepat, tanpa grup yang riuh.',
      benefits: [
        ['Tepat sasaran', 'Pilih audiensnya: publik, wali dan murid di portal, atau staf saja.'],
        [
          'Berita dan agenda',
          'Kategori Berita, Agenda, atau Pemberitahuan. Pengumuman publik dan agenda yang akan datang tampil di situs sekolah.',
        ],
        [
          'Siarkan ke WhatsApp',
          'Pengumuman yang sudah terbit bisa disiarkan ke WhatsApp wali dengan modul Notifikasi WhatsApp.',
        ],
      ],
      steps: [
        'Tulis pengumuman: pilih kategori dan isi, serta tanggal acara bila berupa agenda.',
        'Pilih audiensnya, lalu terbitkan.',
        'Penerima melihatnya di akun masing-masing, dan Anda bisa menyiarkannya lewat WhatsApp.',
      ],
      users: ['Admin sekolah dan operator', 'Guru dan staf', 'Wali murid dan murid'],
    },
    en: {
      tagline: 'School news, events, and notices reach the right people without noisy group chats.',
      benefits: [
        ['Targeted', 'Choose the audience: public, parents and students in the portal, or staff only.'],
        [
          'News and events',
          'Categories News, Agenda, or Notice. Public announcements and upcoming events appear on the school website.',
        ],
        [
          'Broadcast to WhatsApp',
          "A published announcement can be broadcast to parents' WhatsApp with the WhatsApp notifications module.",
        ],
      ],
      steps: [
        'Write the announcement: pick a category and body, plus an event date for an agenda item.',
        'Choose the audience, then publish.',
        'Recipients see it in their own accounts, and you can broadcast it over WhatsApp.',
      ],
      users: ['School admins and operators', 'Teachers and staff', 'Parents and students'],
    },
  },
  attendance: {
    group: 'attendance',
    icon: CalendarCheck,
    related: ['parent_portal', 'messaging', 'grades'],
    id: {
      tagline: 'Absensi gerbang dengan kartu murid dan absensi per jam pelajaran, rekapnya jadi sendiri.',
      benefits: [
        [
          'Gerbang dan per jam',
          'Murid menempelkan kartu di kiosk gerbang, guru mengisi hadir, izin, sakit, atau alpa tiap jam pelajaran. Murid yang hadir di gerbang tetapi alpa di kelas terlihat sebagai bolos kelas.',
        ],
        [
          'Rekap otomatis',
          'Rekap per rentang tanggal tersusun sendiri dan bisa diunduh ke Excel, tanpa menghitung manual.',
        ],
        [
          'Wali tahu lebih awal',
          'Dengan modul Notifikasi WhatsApp, wali menerima pesan saat anak tiba, pulang, belum tiba, atau bolos pelajaran.',
        ],
      ],
      steps: [
        'Daftarkan kartu murid dan pasang kiosk di gerbang. Cadangannya: absen manual atau pindai QR kartu lewat ponsel guru.',
        'Murid menempelkan kartu saat datang dan pulang (tap disimpan bila internet putus), dan guru mengisi absensi per jam sesuai jadwal.',
        'Guru piket memantau gerbang, dan beranda sekolah menampilkan denah kelas hidup serta misi harian.',
      ],
      users: ['Guru mata pelajaran dan wali kelas', 'Guru piket dan staf kesiswaan', 'Wali murid'],
    },
    en: {
      tagline:
        'Gate attendance with student cards plus per-period attendance, with reports that build themselves.',
      benefits: [
        [
          'Gate and per period',
          'Students tap a card at the gate kiosk, and teachers mark present, excused, sick, or absent each period. A student at the gate but absent in class shows up as skipping class.',
        ],
        [
          'Automatic reports',
          'Date-range summaries build themselves and can be downloaded to Excel, no manual counting.',
        ],
        [
          'Parents know early',
          'With the WhatsApp notifications module, parents get a message when their child arrives, leaves, has not arrived, or skips a lesson.',
        ],
      ],
      steps: [
        'Register student cards and set up the kiosk at the gate. The fallback: manual attendance or scanning the card QR with a teacher phone.',
        'Students tap in and out (taps are stored if the internet drops), and teachers record per-period attendance following the timetable.',
        'The duty teacher watches the gate, and the school home shows a live class floor plan and daily missions.',
      ],
      users: ['Subject and homeroom teachers', 'Duty teachers and student affairs staff', 'Parents'],
    },
  },
  grades: {
    group: 'academic',
    icon: BookOpenCheck,
    related: ['exams', 'attendance', 'parent_portal'],
    id: {
      tagline: 'Dari input nilai sampai rapor siap cetak, mengikuti aturan penilaian sekolah Anda.',
      benefits: [
        [
          'Penilaian fleksibel',
          'Atur KKM, predikat, komponen, bobot, dan KKTP. Kaitkan penilaian ke tujuan pembelajaran dan lihat ketercapaiannya.',
        ],
        [
          'Rapor siap cetak',
          'Nilai, kehadiran, ekstrakurikuler, dan catatan wali kelas menyatu dalam rapor PDF per murid atau per kelas, plus legger dalam Excel.',
        ],
        [
          'Rapor final terkunci',
          'Setelah difinalisasi, rapor tidak berubah walau aturan nilai diganti kemudian. Penyimpanan nilai juga tercatat.',
        ],
      ],
      steps: [
        'Atur komponen, bobot, dan KKM penilaian.',
        'Guru membuat penilaian dan mengisi nilai per kelas dan mata pelajaran. Nilai ujian dari modul Ujian masuk otomatis.',
        'Wali kelas mengisi catatan dan memfinalisasi rapor, lalu wali melihatnya di portal atau Anda mencetaknya.',
      ],
      users: ['Guru mata pelajaran', 'Wali kelas', 'Kepala sekolah dan kurikulum'],
    },
    en: {
      tagline: 'From entering marks to print-ready report cards, following your school assessment rules.',
      benefits: [
        [
          'Flexible assessment',
          'Set the pass mark, grade bands, components, weights, and learning goals. Link assessments to learning objectives and see achievement.',
        ],
        [
          'Print-ready reports',
          'Grades, attendance, extracurriculars, and homeroom notes come together in a PDF report per student or per class, plus a ledger in Excel.',
        ],
        [
          'Final reports are locked',
          'Once finalised, a report does not change even if grading rules are edited later. Saving scores is also recorded.',
        ],
      ],
      steps: [
        'Set the assessment components, weights, and pass mark.',
        'Teachers create assessments and enter marks per class and subject. Exam scores from the Exams module flow in automatically.',
        'Homeroom teachers add notes and finalise the reports, then parents see them in the portal or you print them.',
      ],
      users: ['Subject teachers', 'Homeroom teachers', 'Principal and curriculum team'],
    },
  },
  exams: {
    group: 'academic',
    icon: ClipboardList,
    related: ['grades', 'attendance', 'administration'],
    id: {
      tagline: 'Bank soal, ujian cetak atau di layar (CBT), dan koreksi lembar jawaban OMR dalam satu alur.',
      benefits: [
        [
          'Bank soal terpakai ulang',
          'Soal pilihan ganda dan esai tersimpan per mapel, mendukung rumus dan gambar, dan bisa diimpor dari Word atau Excel.',
        ],
        [
          'Cetak atau di layar',
          'Cetak lembar soal, jawaban, dan kunci, atau murid mengerjakan di layar lewat akunnya (CBT) dengan pilihan ganda dinilai otomatis.',
        ],
        [
          'Kartu dan nilai',
          'Kartu peserta dan nomor peserta dibuat dari data murid. Hasil ujian masuk ke buku nilai, dan lembar OMR bisa difoto atau dipindai.',
        ],
      ],
      steps: [
        'Guru menulis atau mengimpor soal ke bank soal.',
        'Susun ujian (cetak, CBT, atau keduanya), lalu cetak kartu peserta.',
        'Nilai terisi dari CBT, pindai OMR, atau input manual, lalu dikirim ke buku nilai.',
      ],
      users: [
        'Guru mata pelajaran',
        'Staf kurikulum dan panitia ujian',
        'Murid yang mengerjakan ujian di layar',
      ],
    },
    en: {
      tagline:
        'Question bank, printed or on-screen (CBT) exams, and OMR answer-sheet scoring in a single flow.',
      benefits: [
        [
          'Reusable question bank',
          'Multiple-choice and essay questions are stored per subject, support formulas and images, and can be imported from Word or Excel.',
        ],
        [
          'Printed or on-screen',
          'Print question sheets, answer sheets, and keys, or students take the exam on screen with their account (CBT), with multiple choice scored automatically.',
        ],
        [
          'Cards and marks',
          'Exam cards and participant numbers come from student data. Results flow into the gradebook, and OMR sheets can be photographed or scanned.',
        ],
      ],
      steps: [
        'Teachers write or import questions into the bank.',
        'Compose the exam (print, CBT, or both), then print exam cards.',
        'Marks fill in from CBT, OMR scans, or manual entry, then are sent to the gradebook.',
      ],
      users: ['Subject teachers', 'Curriculum staff and exam committee', 'Students taking exams on screen'],
    },
  },
  tahfidz: {
    group: 'academic',
    icon: Sparkles,
    related: ['grades', 'parent_portal', 'attendance'],
    id: {
      tagline: 'Catat setoran hafalan dan ibadah harian murid, lengkap dengan progres dan target semester.',
      benefits: [
        [
          'Setoran tercatat rapi',
          'Surah, ayat, jenis (ziyadah atau murajaah), dan kualitas bacaan tersimpan per murid.',
        ],
        [
          'Progres terlihat',
          'Persen hafalan, juz tuntas, dan murid yang tertinggal terlihat sekilas. Wali melihatnya di portal.',
        ],
        ['Ibadah harian', 'Lembar ibadah dengan sekali ketuk, dan laporan yang bisa diunduh ke Excel.'],
      ],
      steps: [
        'Buat halaqah per tahun ajaran dan pilih musyrifnya.',
        'Catat setoran: surah, ayat, jenis, dan kualitas, serta isi ibadah harian.',
        'Pantau progres dan target semester, lalu unduh laporan ke Excel.',
      ],
      users: ['Musyrif dan guru tahfidz', 'Wali kelas dan pembina', 'Wali murid'],
    },
    en: {
      tagline: 'Record memorisation sessions and daily worship habits, with progress and semester targets.',
      benefits: [
        [
          'Tidy records',
          'Surah, verses, type (new memorisation or review), and recitation quality are kept per student.',
        ],
        [
          'Visible progress',
          'Percent memorised, completed juz, and students who are falling behind show at a glance. Parents see it in the portal.',
        ],
        ['Daily worship', 'A one-tap worship sheet, and reports you can download to Excel.'],
      ],
      steps: [
        'Create a halaqah per academic year and pick its mentor.',
        'Record sessions: surah, verses, type, and quality, plus daily worship.',
        'Track progress and semester targets, then download reports to Excel.',
      ],
      users: ['Mentors and tahfidz teachers', 'Homeroom teachers and coaches', 'Parents'],
    },
  },
  extracurricular: {
    group: 'academic',
    icon: Award,
    related: ['grades', 'attendance', 'parent_portal'],
    id: {
      tagline: 'Kelola kegiatan ekstrakurikuler, anggota, kehadiran pertemuan, dan predikat semester.',
      benefits: [
        ['Anggota terdata', 'Pembina mendaftarkan anggota per tahun ajaran dan melihat daftar yang jelas.'],
        [
          'Kehadiran pertemuan',
          'Catat pertemuan dan kehadiran tiap sesi, dengan laporan yang bisa diunduh ke Excel.',
        ],
        ['Masuk ke rapor', 'Predikat A sampai D tiap anggota tampil di rapor murid.'],
      ],
      steps: [
        'Buat kegiatan dan kategorinya, lalu tentukan pembinanya.',
        'Pembina menambahkan murid sebagai anggota.',
        'Catat kehadiran tiap pertemuan, lalu beri predikat semester.',
      ],
      users: ['Pembina ekstrakurikuler', 'Staf kurikulum dan operator', 'Murid dan wali (lewat rapor)'],
    },
    en: {
      tagline: 'Manage extracurricular activities, members, session attendance, and semester grades.',
      benefits: [
        ['Members on record', 'Coaches enrol members per academic year and see a clear member list.'],
        [
          'Session attendance',
          'Record meetings and attendance for every session, with reports you can download to Excel.',
        ],
        ['Into the report card', "Each member's A to D grade appears on the student report card."],
      ],
      steps: [
        'Create the activity and its category, then assign a coach.',
        'The coach adds students as members.',
        'Record attendance at each meeting, then give semester grades.',
      ],
      users: [
        'Extracurricular coaches',
        'Curriculum staff and operators',
        'Students and parents (via report card)',
      ],
    },
  },
  internship: {
    group: 'attendance',
    icon: HeartHandshake,
    related: ['administration', 'grades', 'attendance'],
    id: {
      tagline: 'Pantau PKL dan prakerin: mitra industri, penempatan, jurnal, kunjungan, sampai nilai akhir.',
      benefits: [
        [
          'Penempatan terkelola',
          'Mitra industri, periode, dan penempatan murid (bisa banyak sekaligus) ada di satu tempat, dalam tampilan papan atau tabel.',
        ],
        [
          'Jurnal dan kunjungan',
          'Jurnal harian dan kunjungan monitoring guru dicatat per penempatan. Pembimbing industri mengisi lewat tautan khusus tanpa perlu akun.',
        ],
        [
          'Nilai terhimpun',
          'Aspek penilaian berbobot dari sekolah dan industri menjadi nilai akhir dan predikat, lengkap dengan laporan PKL.',
        ],
      ],
      steps: [
        'Catat mitra industri, lalu atur periode dan aspek penilaian.',
        'Tempatkan murid dan tetapkan guru pembimbing.',
        'Isi jurnal dan kunjungan, lalu rekap penilaian akhir.',
      ],
      users: ['Koordinator PKL', 'Guru pembimbing', 'Pembimbing industri (lewat tautan khusus)'],
    },
    en: {
      tagline: 'Follow vocational internships: partners, placements, journals, visits, and final marks.',
      benefits: [
        [
          'Managed placements',
          'Partner companies, periods, and student placements (many at once) in one place, as a board or a table.',
        ],
        [
          'Journals and visits',
          'Daily journals and teacher monitoring visits are recorded per placement. Company supervisors fill in through a special link, no account needed.',
        ],
        [
          'Marks gathered',
          'Weighted assessment aspects from the school and the company become the final mark and grade, with an internship report.',
        ],
      ],
      steps: [
        'Record partner companies, then set periods and assessment aspects.',
        'Place students and assign supervising teachers.',
        'Fill in journals and visits, then compile the final assessment.',
      ],
      users: ['Internship coordinator', 'Supervising teachers', 'Company supervisors (via special link)'],
    },
  },
  finance: {
    group: 'finance',
    icon: Wallet,
    related: ['messaging', 'parent_portal', 'administration'],
    id: {
      tagline: 'Tagihan SPP dan biaya sekolah yang jelas, kasir dengan kwitansi, dan laporan kapan saja.',
      benefits: [
        [
          'Tagihan massal atau terjadwal',
          'Buat tagihan bulanan, semester, tahunan, atau sekali bayar untuk satu kelas atau semua murid, atau biarkan terbit sendiri tiap periode. Ada keringanan, beasiswa, cicilan, dan denda.',
        ],
        [
          'Kasir dan kwitansi',
          'Terima pembayaran di kasir, kwitansi PDF bernomor berurutan. Dengan akun Midtrans milik sekolah, wali juga bisa membayar online.',
        ],
        [
          'Laporan keuangan',
          'Tunggakan per murid dan per kelas, kas harian, dan denda, bisa diekspor ke Excel atau PDF.',
        ],
      ],
      steps: [
        'Atur jenis biaya dan tarifnya per tingkat.',
        'Terbitkan tagihan ke kelas atau murid, atau jadwalkan agar terbit otomatis.',
        'Catat pembayaran di kasir dan lihat laporan. Dengan Notifikasi WhatsApp, wali dikabari saat bayar dan saat jatuh tempo.',
      ],
      users: ['Bendahara dan admin sekolah', 'Kepala sekolah (melihat laporan)', 'Wali murid'],
    },
    en: {
      tagline: 'Clear tuition and fee invoices, a cashier with receipts, and reports whenever you need them.',
      benefits: [
        [
          'Bulk or scheduled invoices',
          'Create monthly, per-semester, yearly, or one-off invoices for one class or all students, or let them issue themselves each period. Discounts, scholarships, instalments, and late fees are supported.',
        ],
        [
          'Cashier and receipts',
          "Take payments at the cashier with sequentially numbered PDF receipts. With the school's own Midtrans account, parents can also pay online.",
        ],
        [
          'Financial reports',
          'Arrears per student and per class, daily cash, and late fees, exportable to Excel or PDF.',
        ],
      ],
      steps: [
        'Set fee types and rates per grade level.',
        'Issue invoices to classes or students, or schedule them to issue automatically.',
        'Record payments at the cashier and view reports. With WhatsApp notifications, parents are told on payment and at the due date.',
      ],
      users: ['Treasurer and school admins', 'Principal (views reports)', 'Parents'],
    },
  },
  messaging: {
    group: 'communication',
    icon: MessageCircle,
    related: ['attendance', 'finance', 'announcements'],
    id: {
      tagline: 'Notifikasi WhatsApp otomatis ke wali: kehadiran, pembayaran, tagihan, rapor, dan pengumuman.',
      benefits: [
        [
          'Sampai ke ponsel wali',
          'Pesan dikirim ke WhatsApp, tempat wali memang sehari-hari membaca. Satu pesan per nomor wali, wali utama lebih dulu.',
        ],
        [
          'Otomatis dan terkontrol',
          'Nyalakan atau matikan tiap peristiwa, ubah isi pesan, atur jam kirim dan jeda acak, lalu periksa riwayat dan kirim ulang yang gagal.',
        ],
        [
          'Siaran dan pesan langsung',
          'Siarkan pengumuman, kirim pesan langsung ke wali atau staf, bahkan surat bertanda tangan sebagai PDF. Tiap pesan memuat nama penerimanya.',
        ],
      ],
      steps: [
        'Hubungkan nomor WhatsApp sekolah dengan memindai kode QR.',
        'Pilih peristiwa yang dikirimi pesan: datang, pulang, belum tiba, bolos pelajaran, pembayaran, tagihan jatuh tempo, atau rapor terbit.',
        'Pesan terkirim otomatis dan riwayatnya bisa dilihat.',
      ],
      users: [
        'Admin sekolah dan operator',
        'Kepala sekolah (riwayat dan pesan langsung)',
        'Wali murid sebagai penerima',
      ],
    },
    en: {
      tagline:
        'Automatic WhatsApp notifications to parents: attendance, payments, fees, report cards, and announcements.',
      benefits: [
        [
          'Straight to parents phones',
          'Messages go to WhatsApp, where parents already read every day. One message per parent number, primary guardian first.',
        ],
        [
          'Automatic yet controlled',
          'Turn each event on or off, edit the message text, set send hours and random delays, then review the history and resend failures.',
        ],
        [
          'Broadcasts and direct messages',
          'Broadcast announcements, message parents or staff directly, even send signed letters as PDF. Each message carries the recipient name.',
        ],
      ],
      steps: [
        'Connect the school WhatsApp number by scanning a QR code.',
        'Choose which events send a message: arrival, departure, not yet arrived, skipped lesson, payment, fee overdue, or report card published.',
        'Messages go out automatically and the history is visible.',
      ],
      users: [
        'School admins and operators',
        'Principal (history and direct messages)',
        'Parents as recipients',
      ],
    },
  },
  parent_portal: {
    group: 'communication',
    icon: Smartphone,
    related: ['attendance', 'finance', 'grades'],
    id: {
      tagline: 'Wali dan murid punya akun sendiri untuk melihat kehadiran, nilai, tagihan, dan rapor anak.',
      benefits: [
        [
          'Transparan',
          'Wali melihat kehadiran, nilai, tagihan beserta kwitansi, rapor final, dan tahfidz anaknya kapan saja, lalu bisa menulis tanggapan atas rapor.',
        ],
        ['Akun aman', 'Wali diundang lewat tautan sekali pakai dan hanya melihat data anaknya sendiri.'],
        [
          'Murid ikut mandiri',
          'Murid melihat data dirinya, mengumpulkan lencana (hadir beruntun, tepat waktu, setoran beruntun), dan mengerjakan ujian di layar bila modul Ujian aktif.',
        ],
      ],
      steps: [
        'Sekolah membuat undangan (tautan sekali pakai, berlaku 14 hari) untuk wali atau murid.',
        'Mereka membuat kata sandi dan masuk.',
        'Data anak tampil sesuai modul yang aktif.',
      ],
      users: ['Wali murid', 'Murid', 'Admin sekolah yang mengelola undangan'],
    },
    en: {
      tagline:
        'Parents and students get their own accounts to see attendance, grades, fees, and report cards.',
      benefits: [
        [
          'Transparent',
          "Parents see their child's attendance, grades, fees with receipts, final report cards, and tahfidz any time, and can write a response to the report card.",
        ],
        [
          'Secure accounts',
          'Each parent is invited through a one-time link and only sees their own child data.',
        ],
        [
          'Independent students',
          'Students see their own data, collect badges (attendance streaks, punctuality, memorisation streaks), and take on-screen exams when the Exams module is on.',
        ],
      ],
      steps: [
        'The school creates an invitation (one-time link, valid 14 days) for a parent or student.',
        'They set a password and sign in.',
        'Child data shows according to the modules that are active.',
      ],
      users: ['Parents', 'Students', 'School admins managing invitations'],
    },
  },
  website: {
    group: 'communication',
    icon: Globe,
    related: ['announcements', 'admissions', 'messaging'],
    id: {
      tagline: 'Situs resmi sekolah dengan alamat sendiri, tanpa perlu ahli web.',
      benefits: [
        [
          'Cepat terbit',
          'Isi profil, sambutan kepala sekolah, foto sampul, dan galeri (sampai 60 foto), lalu terbitkan. Situs punya halaman Beranda, Profil, Berita, Agenda, Galeri, SPMB, dan Kontak.',
        ],
        [
          'Konten dinamis',
          'Berita dan agenda dari menu Pengumuman tampil otomatis, dan tombol pendaftaran murid baru muncul saat SPMB dibuka.',
        ],
        [
          'Domain sendiri',
          'Pakai alamat Edusync atau sambungkan sampai 3 domain milik sekolah. Dasbor dan halaman masuk tetap di alamat Edusync.',
        ],
      ],
      steps: [
        'Isi profil sekolah: slogan, warna aksen, tentang, visi, misi, dan kontak.',
        'Tambahkan sambutan kepala sekolah, foto sampul, dan galeri.',
        'Nyalakan Publikasikan situs, lalu bagikan alamatnya.',
      ],
      users: ['Humas dan admin sekolah', 'Calon orang tua dan masyarakat', 'Alumni'],
    },
    en: {
      tagline: 'An official school website on its own address, no web expert needed.',
      benefits: [
        [
          'Live fast',
          "Fill in the profile, principal's welcome, cover photo, and gallery (up to 60 photos), then publish. The site has Home, Profile, News, Agenda, Gallery, Admissions, and Contact pages.",
        ],
        [
          'Dynamic content',
          'News and events from Announcements appear automatically, and a register-new-student button shows when admissions are open.',
        ],
        [
          'Your own domain',
          'Use an Edusync address or connect up to 3 domains the school owns. The dashboard and sign-in page stay on the Edusync address.',
        ],
      ],
      steps: [
        'Fill in the school profile: tagline, accent colour, about, vision, mission, and contact.',
        "Add the principal's welcome, a cover photo, and the gallery.",
        'Switch on Publish site, then share the address.',
      ],
      users: ['Public relations and school admins', 'Prospective parents and the public', 'Alumni'],
    },
  },
  administration: {
    group: 'admin',
    icon: FileText,
    related: ['internship', 'admissions', 'finance'],
    id: {
      tagline: 'Surat masuk dan keluar, templat, penandatangan, dan arsip sekolah, bukan diketik ulang.',
      benefits: [
        [
          'Templat dan nomor otomatis',
          'Surat keterangan dan dokumen resmi terisi otomatis dari data murid. Nomor surat dan nomor agenda dibuat sendiri.',
        ],
        [
          'Tanda tangan dan keaslian',
          'Pejabat penandatangan menandatangani surat, dan kode QR memungkinkan siapa pun memeriksa keasliannya. Surat yang sudah ditandatangani tidak bisa diubah, hanya dicabut.',
        ],
        [
          'Surat masuk dan WhatsApp',
          'Catat surat masuk beserta disposisinya, dan kirim surat bertanda tangan sebagai PDF lewat WhatsApp.',
        ],
      ],
      steps: [
        'Siapkan templat, format nomor surat, dan penandatangan.',
        'Susun surat dari templat, data terisi otomatis, lalu tandatangani.',
        'Unduh PDF atau kirim lewat WhatsApp, dan catat surat masuk di arsip.',
      ],
      users: ['Staf tata usaha', 'Kepala sekolah dan pejabat penandatangan', 'Operator data sekolah'],
    },
    en: {
      tagline: 'Incoming and outgoing letters, templates, signers, and school records, not retyped.',
      benefits: [
        [
          'Templates and automatic numbers',
          'Certificates and official documents fill in automatically from student data. Letter numbers and agenda numbers are generated for you.',
        ],
        [
          'Signatures and authenticity',
          'Authorised signers sign letters, and a QR code lets anyone check authenticity. A signed letter cannot be edited, only revoked.',
        ],
        [
          'Incoming mail and WhatsApp',
          'Log incoming letters with their dispositions, and send signed letters as PDF over WhatsApp.',
        ],
      ],
      steps: [
        'Prepare templates, the numbering format, and signers.',
        'Compose a letter from a template, data fills in, then sign it.',
        'Download the PDF or send it over WhatsApp, and log incoming letters in the archive.',
      ],
      users: ['Administration staff', 'Principal and authorised signers', 'School data operators'],
    },
  },
  admissions: {
    group: 'admin',
    icon: UserPlus,
    related: ['website', 'administration', 'finance'],
    id: {
      tagline: 'Penerimaan murid baru (SPMB) daring dari pendaftaran sampai diterima menjadi murid.',
      benefits: [
        [
          'Pendaftaran daring',
          'Calon murid mendaftar dari ponsel lewat halaman publik sekolah tanpa akun, mengisi data, dan mengunggah dokumen (PDF, JPG, atau PNG).',
        ],
        [
          'Seleksi tertata',
          'Panitia memeriksa berkas lalu memutuskan Diterima atau Ditolak, dengan kuota dan grafik pendaftar.',
        ],
        ['Langsung jadi murid', 'Pendaftar yang diterima dijadikan murid tanpa input ulang.'],
      ],
      steps: [
        'Buka periode pendaftaran (jadwal, tingkat, dan kuota) dan atur dokumen yang diminta.',
        'Calon murid mendaftar dan mendapat nomor pendaftaran serta kode untuk mengecek status.',
        'Panitia memverifikasi, menerima, lalu mendaftarkan pendaftar sebagai murid.',
      ],
      users: ['Panitia SPMB', 'Calon murid dan orang tua', 'Admin sekolah'],
    },
    en: {
      tagline: 'Online new-student admissions, from registration to enrolment as a student.',
      benefits: [
        [
          'Online registration',
          "Applicants register from a phone on the school's public page with no account, fill in their data, and upload documents (PDF, JPG, or PNG).",
        ],
        [
          'Orderly selection',
          'The committee checks documents then decides Accepted or Rejected, with quotas and an applicant chart.',
        ],
        ['Straight to enrolment', 'Accepted applicants become students without re-entering data.'],
      ],
      steps: [
        'Open an admission period (schedule, grade level, and quota) and set the required documents.',
        'Applicants register and receive a registration number and a code to check their status.',
        'The committee verifies, accepts, then enrols applicants as students.',
      ],
      users: ['Admissions committee', 'Applicants and parents', 'School admins'],
    },
  },
};

export const MODULE_SLUG = (key: ModuleKey) => key.replace(/_/g, '-');
const BY_SLUG = new Map(MODULE_KEYS.map((k) => [MODULE_SLUG(k), k]));
export const moduleFromSlug = (slug: string): ModuleKey | null => BY_SLUG.get(slug) ?? null;

export const modulesOf = (group: ModuleGroup) => MODULE_KEYS.filter((k) => MODULES[k].group === group);
export const moduleCopy = (key: ModuleKey, locale: string): ModuleCopy =>
  locale === 'en' ? MODULES[key].en : MODULES[key].id;
