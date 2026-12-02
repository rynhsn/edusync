/*
 * Teks halaman pemasaran (beranda, fitur, harga, tentang, kontak, bantuan). Disimpan di sini, bukan di
 * messages/*.json, karena panjang dan hanya dipakai di situs pemasaran. Bahasa Sunda memakai teks Indonesia
 * sampai terjemahannya ada. Teks yang sudah ada di namespace `landing` (cara kerja, keamanan, label kontak)
 * dipakai ulang dari sana.
 */

const id = {
  nav: {
    features: 'Fitur',
    pricing: 'Harga',
    about: 'Tentang',
    help: 'Bantuan',
    contact: 'Kontak',
    register: 'Daftar',
    menu: 'Buka menu',
    closeMenu: 'Tutup menu',
  },
  footer: {
    product: 'Produk',
    company: 'Perusahaan',
    support: 'Bantuan',
    contactCol: 'Hubungi kami',
    passwordHelp: 'Lupa kata sandi',
    register: 'Daftarkan sekolah',
  },
  home: {
    seeFeatures: 'Lihat fitur',
    mockLabel: 'Contoh tampilan dashboard sekolah',
    mockSample: 'Contoh data',
    mockAttendance: 'Kehadiran hari ini',
    mockFees: 'Tagihan lunas',
    mockReports: 'Rapor selesai',
    mockToday: 'Jadwal hari ini',
    benefitsTitle: 'Satu aplikasi, seluruh urusan sekolah',
    benefitsBody: 'Dari ruang kelas sampai ruang tata usaha, semuanya tersambung dan mudah dipakai.',
    benefits: [
      {
        t: 'Hemat waktu',
        b: 'Absensi, nilai, dan surat tersusun otomatis, jadi guru lebih banyak waktu untuk murid.',
      },
      { t: 'Wali ikut terlibat', b: 'Wali melihat kehadiran, nilai, dan tagihan anaknya dari ponsel.' },
      {
        t: 'Data tertata dan aman',
        b: 'Tiap sekolah terpisah, dan setiap orang hanya melihat yang sesuai perannya.',
      },
      {
        t: 'Bayar sesuai kebutuhan',
        b: 'Mulai dari modul inti, tambah modul saat dibutuhkan. Tanpa biaya instalasi.',
      },
    ],
    modulesTitle: 'Pilih modul yang sekolah Anda perlukan',
    modulesBody: 'Setiap modul berdiri sendiri dan saling melengkapi. Aktifkan satu per satu.',
    allFeatures: 'Semua fitur',
    plansTitle: 'Harga yang jelas, tanpa kejutan',
    plansBody: 'Pilih paket siap pakai atau susun modul sendiri. Harga menyesuaikan jumlah murid.',
    from: 'Mulai dari {price}',
    perMonth: 'per bulan',
    allPlans: 'Lihat harga dan hitung biaya',
  },
  features: {
    metaTitle: 'Fitur',
    title: 'Fitur lengkap untuk sekolah modern',
    subtitle: 'Semua yang dibutuhkan sekolah, dikelompokkan supaya mudah dipilih.',
    groups: {
      academic: { t: 'Akademik', b: 'Jadwal, nilai, ujian, dan pembinaan murid.' },
      attendance: { t: 'Kehadiran dan lapangan', b: 'Absensi harian dan kegiatan di luar kelas.' },
      finance: { t: 'Keuangan', b: 'Tagihan, pembayaran, dan laporan.' },
      communication: { t: 'Komunikasi', b: 'Pengumuman, notifikasi, portal, dan situs sekolah.' },
      admin: { t: 'Administrasi', b: 'Data induk, surat, dan penerimaan murid baru.' },
    },
    core: 'Modul inti',
    coreHint: 'Selalu aktif',
    learnMore: 'Pelajari',
    ctaTitle: 'Belum yakin modul mana yang cocok?',
    ctaBody: 'Mulai dari modul inti. Anda bisa menambah modul kapan saja.',
  },
  module: {
    breadcrumb: 'Fitur',
    coreBadge: 'Modul inti, termasuk di semua paket',
    addonBadge: 'Modul tambahan',
    addonPrice: 'Mulai {price} per bulan per sekolah',
    benefitsTitle: 'Manfaat untuk sekolah',
    stepsTitle: 'Cara kerjanya',
    usersTitle: 'Dipakai oleh',
    relatedTitle: 'Modul yang sering dipakai bersama',
    ctaTitle: 'Coba {name} di sekolah Anda',
    ctaBody: 'Daftarkan lembaga dalam beberapa menit, lalu aktifkan modul yang Anda perlukan.',
    ctaPrimary: 'Daftar sekarang',
    ctaPricing: 'Lihat harga',
    metaDesc: '{name} di Edusync. {tagline}',
  },
  pricing: {
    metaTitle: 'Harga',
    metaDesc:
      'Harga Edusync: paket Dasar, Akademik, dan Lengkap, atau pilih modul sendiri. Hitung biaya sesuai jumlah murid.',
    title: 'Harga yang mengikuti ukuran sekolah Anda',
    subtitle: 'Pilih paket siap pakai atau susun modul sendiri. Harga per sekolah, per bulan, dalam Rupiah.',
    unavailable:
      'Daftar harga sementara belum bisa dimuat, jadi yang tampil adalah harga standar. Harga pasti tertera saat pendaftaran.',
    fromLabel: 'Mulai dari',
    perMonth: '/bulan',
    forUpTo: 'untuk sampai {max} murid',
    includes: 'Termasuk',
    coreIncluded: 'Modul inti (jadwal pelajaran dan pengumuman)',
    save: 'Hemat {amount} per bulan',
    choose: 'Pilih paket ini',
    popular: 'Paling banyak dipilih',
    customTitle: 'Susun sendiri',
    customBody: 'Mulai dari modul inti lalu tambah hanya modul yang dipakai.',
    customCta: 'Hitung di bawah',
    tiersTitle: 'Harga mengikuti jumlah murid',
    tiersBody: 'Harga paket atau modul dikali pengali sesuai jumlah murid aktif di sekolah.',
    tierColumn: 'Jumlah murid',
    factorColumn: 'Pengali',
    unlimited: 'Tanpa batas',
    calcTitle: 'Hitung biaya Anda',
    calcBody: 'Masukkan jumlah murid dan pilih paket atau modul. Perkiraan langsung berubah.',
    students: 'Jumlah murid aktif',
    tooMany: 'Jumlah ini di atas tingkat harga yang tersedia. Hubungi kami untuk penawaran khusus.',
    period: 'Periode bayar',
    monthly: 'Bulanan',
    yearly: 'Tahunan',
    yearlyNote: 'Tahunan: bayar {months} bulan untuk 12 bulan.',
    estimate: 'Perkiraan biaya',
    perPeriodMonthly: 'per bulan',
    perPeriodYearly: 'per tahun',
    tierUsed: 'Tingkat: {tier}',
    calcCta: 'Daftar dengan pilihan ini',
    calcNote: 'Perkiraan untuk satu sekolah. Harga pasti tampil di formulir pendaftaran.',
    contactCta: 'Hubungi kami',
    faqTitle: 'Pertanyaan tentang harga',
    faq: [
      {
        q: 'Apa itu modul inti?',
        a: 'Jadwal pelajaran dan pengumuman. Keduanya selalu aktif untuk setiap sekolah dan sudah termasuk di harga dasar, tidak dijual terpisah.',
      },
      {
        q: 'Bagaimana harga dihitung?',
        a: 'Harga modul inti atau harga paket, ditambah modul lain yang dipilih, lalu dikali pengali sesuai jumlah murid.',
      },
      {
        q: 'Apa bedanya paket dengan memilih modul sendiri?',
        a: 'Paket memakai satu harga tetap yang lebih hemat daripada menjumlah modul satu per satu. Modul di luar paket tetap bisa ditambah.',
      },
      {
        q: 'Bagaimana dengan bayar tahunan?',
        a: 'Bayar tahunan dihitung sebanyak {months} bulan untuk pemakaian 12 bulan.',
      },
      {
        q: 'Bisa menambah modul nanti?',
        a: 'Bisa. Paket dan modul dapat ditingkatkan dari halaman langganan lembaga saat sekolah sudah berjalan.',
      },
      {
        q: 'Kami yayasan dengan beberapa sekolah.',
        a: 'Satu lembaga bisa mendaftarkan beberapa sekolah sekaligus. Tiap sekolah punya alamat sendiri dan dihitung sendiri-sendiri.',
      },
    ],
  },
  about: {
    metaTitle: 'Tentang kami',
    metaDesc: 'Edusync adalah platform manajemen sekolah untuk yayasan dan sekolah di Indonesia.',
    title: 'Teknologi sekolah yang sederhana dan bisa diandalkan',
    lead: 'Edusync membantu yayasan dan sekolah mengelola kegiatan belajar, administrasi, dan komunikasi dengan wali dalam satu aplikasi.',
    storyTitle: 'Cerita kami',
    story: [
      'Banyak sekolah mengerjakan absensi, nilai, dan tagihan di aplikasi dan lembar kerja yang terpisah. Waktu guru dan tata usaha habis untuk menyalin data yang sama berkali-kali.',
      'Edusync dibuat supaya semua itu ada di satu tempat, dengan bahasa dan alur kerja yang dikenal sekolah di Indonesia.',
    ],
    missionTitle: 'Misi',
    mission:
      'Memberi setiap sekolah, kecil maupun besar, alat digital yang rapi dan terjangkau, supaya waktu guru kembali ke murid.',
    valuesTitle: 'Yang kami pegang',
    values: [
      { t: 'Sederhana', b: 'Fitur dibuat untuk dipakai sehari-hari, bukan untuk pamer.' },
      { t: 'Aman', b: 'Data setiap sekolah terpisah, dan akses mengikuti peran.' },
      { t: 'Terjangkau', b: 'Bayar hanya modul yang dipakai, sesuai ukuran sekolah.' },
      { t: 'Mendengar', b: 'Fitur berkembang dari masukan guru, tata usaha, dan wali.' },
    ],
    ctaTitle: 'Ingin tahu lebih jauh?',
    ctaBody: 'Kami senang bercerita dan membantu sekolah Anda memulai.',
  },
  contact: {
    metaTitle: 'Kontak',
    metaDesc: 'Hubungi tim Edusync lewat WhatsApp, email, atau telepon.',
    title: 'Hubungi kami',
    lead: 'Ada pertanyaan tentang paket, demo, atau migrasi data? Tulis atau telepon kami.',
    whatsappCta: 'Chat WhatsApp',
    emailCta: 'Kirim email',
    empty: 'Kontak belum diatur. Sementara itu, cari jawabannya di halaman bantuan.',
    helpLink: 'Buka bantuan',
    hours: 'Kami membalas pada jam kerja.',
    nextTitle: 'Siap mencoba sendiri?',
    nextBody: 'Pendaftaran lembaga hanya beberapa menit.',
  },
  help: {
    metaTitle: 'Bantuan',
    metaDesc: 'Jawaban atas pertanyaan umum tentang Edusync: memulai, akun, data, dan langganan.',
    title: 'Pusat bantuan',
    lead: 'Jawaban singkat untuk pertanyaan yang paling sering ditanyakan.',
    quick: [
      { t: 'Lupa kata sandi', b: 'Atur ulang akses akun Anda.', href: '/bantuan-sandi' },
      { t: 'Masuk ke aplikasi', b: 'Sudah punya akun? Masuk di sini.', href: '/login' },
      { t: 'Hubungi kami', b: 'Tanyakan langsung ke tim kami.', href: '/kontak' },
    ],
    groups: [
      {
        t: 'Memulai',
        items: [
          {
            q: 'Bagaimana cara memulai?',
            a: 'Daftarkan lembaga Anda, tambahkan sekolah dengan NPSN-nya, lalu undang guru dan staf. Modul inti langsung aktif.',
          },
          {
            q: 'Apakah perlu memasang aplikasi?',
            a: 'Tidak. Edusync dibuka lewat peramban di ponsel maupun laptop.',
          },
          {
            q: 'Bisakah memindahkan data dari lembar kerja?',
            a: 'Bisa. Data murid dan guru dapat diimpor dari lembar kerja, lengkap dengan pemeriksaan sebelum disimpan.',
          },
          {
            q: 'Bahasa apa saja yang tersedia?',
            a: 'Indonesia, English, dan Basa Sunda. Ganti dari tombol bahasa di pojok atas.',
          },
        ],
      },
      {
        t: 'Akun dan akses',
        items: [
          {
            q: 'Saya lupa kata sandi.',
            a: 'Buka halaman bantuan kata sandi, lalu ikuti langkahnya untuk mengatur ulang akses.',
          },
          {
            q: 'Wali murid belum bisa masuk.',
            a: 'Wali masuk lewat undangan dari sekolah. Minta tata usaha mengirim ulang undangannya.',
          },
          {
            q: 'Siapa yang bisa melihat data murid?',
            a: 'Hanya anggota sekolah dengan peran dan izin yang sesuai. Data tiap sekolah dipisahkan.',
          },
        ],
      },
      {
        t: 'Langganan',
        items: [
          {
            q: 'Bagaimana harga dihitung?',
            a: 'Lihat halaman harga. Ada kalkulator yang menghitung sesuai jumlah murid dan modul.',
          },
          { q: 'Bisakah menambah modul setelah berjalan?', a: 'Bisa, dari halaman langganan lembaga.' },
        ],
      },
    ],
    stillTitle: 'Belum menemukan jawabannya?',
    stillBody: 'Tulis ke kami, kami bantu.',
  },
};

type Copy = typeof id;

const en: Copy = {
  nav: {
    features: 'Features',
    pricing: 'Pricing',
    about: 'About',
    help: 'Help',
    contact: 'Contact',
    register: 'Sign up',
    menu: 'Open menu',
    closeMenu: 'Close menu',
  },
  footer: {
    product: 'Product',
    company: 'Company',
    support: 'Help',
    contactCol: 'Get in touch',
    passwordHelp: 'Forgot password',
    register: 'Register your school',
  },
  home: {
    seeFeatures: 'See features',
    mockLabel: 'Sample school dashboard view',
    mockSample: 'Sample data',
    mockAttendance: 'Attendance today',
    mockFees: 'Fees paid',
    mockReports: 'Reports done',
    mockToday: "Today's schedule",
    benefitsTitle: 'One app for everything in school',
    benefitsBody: 'From the classroom to the admin office, everything is connected and easy to use.',
    benefits: [
      {
        t: 'Save time',
        b: 'Attendance, grades, and letters assemble themselves, so teachers have more time for students.',
      },
      {
        t: 'Parents stay involved',
        b: 'Parents see attendance, grades, and fees for their child on a phone.',
      },
      {
        t: 'Organised and secure',
        b: 'Every school is separate, and everyone sees only what fits their role.',
      },
      { t: 'Pay for what you need', b: 'Start with the core module and add more later. No setup fee.' },
    ],
    modulesTitle: 'Choose the modules your school needs',
    modulesBody: 'Each module stands alone and works well with the others. Turn them on one by one.',
    allFeatures: 'All features',
    plansTitle: 'Clear pricing, no surprises',
    plansBody: 'Pick a ready-made plan or build your own. Price scales with student count.',
    from: 'From {price}',
    perMonth: 'per month',
    allPlans: 'See pricing and estimate cost',
  },
  features: {
    metaTitle: 'Features',
    title: 'Complete features for the modern school',
    subtitle: 'Everything a school needs, grouped so it is easy to choose.',
    groups: {
      academic: { t: 'Academic', b: 'Timetable, grades, exams, and student development.' },
      attendance: {
        t: 'Attendance and field work',
        b: 'Daily attendance and activities outside the classroom.',
      },
      finance: { t: 'Finance', b: 'Invoices, payments, and reports.' },
      communication: { t: 'Communication', b: 'Announcements, notifications, portal, and school website.' },
      admin: { t: 'Administration', b: 'Master data, letters, and new-student admissions.' },
    },
    core: 'Core module',
    coreHint: 'Always on',
    learnMore: 'Learn more',
    ctaTitle: 'Not sure which modules fit?',
    ctaBody: 'Start with the core module. You can add more any time.',
  },
  module: {
    breadcrumb: 'Features',
    coreBadge: 'Core module, included in every plan',
    addonBadge: 'Add-on module',
    addonPrice: 'From {price} per month per school',
    benefitsTitle: 'Benefits for your school',
    stepsTitle: 'How it works',
    usersTitle: 'Used by',
    relatedTitle: 'Often used together',
    ctaTitle: 'Try {name} at your school',
    ctaBody: 'Register your organisation in minutes, then turn on the modules you need.',
    ctaPrimary: 'Sign up now',
    ctaPricing: 'See pricing',
    metaDesc: '{name} in Edusync. {tagline}',
  },
  pricing: {
    metaTitle: 'Pricing',
    metaDesc:
      'Edusync pricing: Dasar, Akademik, and Lengkap plans, or pick your own modules. Estimate cost by student count.',
    title: 'Pricing that follows your school size',
    subtitle: 'Pick a ready-made plan or build your own. Prices are per school, per month, in Rupiah.',
    unavailable:
      'The price list could not be loaded right now, so standard prices are shown. Exact prices appear at registration.',
    fromLabel: 'From',
    perMonth: '/month',
    forUpTo: 'for up to {max} students',
    includes: 'Includes',
    coreIncluded: 'Core module (timetable and announcements)',
    save: 'Save {amount} per month',
    choose: 'Choose this plan',
    popular: 'Most popular',
    customTitle: 'Build your own',
    customBody: 'Start from the core module and add only the modules you use.',
    customCta: 'Estimate below',
    tiersTitle: 'Price follows student count',
    tiersBody: 'The plan or module price is multiplied by a factor based on active students.',
    tierColumn: 'Students',
    factorColumn: 'Multiplier',
    unlimited: 'No limit',
    calcTitle: 'Estimate your cost',
    calcBody: 'Enter student count and pick a plan or modules. The estimate updates instantly.',
    students: 'Active students',
    tooMany: 'This is above the available price tiers. Contact us for a custom quote.',
    period: 'Billing period',
    monthly: 'Monthly',
    yearly: 'Yearly',
    yearlyNote: 'Yearly: pay {months} months for 12.',
    estimate: 'Estimated cost',
    perPeriodMonthly: 'per month',
    perPeriodYearly: 'per year',
    tierUsed: 'Tier: {tier}',
    calcCta: 'Sign up with this selection',
    calcNote: 'Estimate for one school. The exact price appears in the registration form.',
    contactCta: 'Contact us',
    faqTitle: 'Pricing questions',
    faq: [
      {
        q: 'What is the core module?',
        a: 'The timetable and announcements. Both are always on for every school and included in the base price, not sold separately.',
      },
      {
        q: 'How is the price calculated?',
        a: 'The core module price or plan price, plus any other chosen modules, multiplied by a factor based on student count.',
      },
      {
        q: 'What is the difference between a plan and picking modules?',
        a: 'A plan has one fixed price that is lower than adding modules one by one. Modules outside the plan can still be added.',
      },
      {
        q: 'How does yearly billing work?',
        a: 'Yearly billing charges {months} months for 12 months of use.',
      },
      {
        q: 'Can I add modules later?',
        a: 'Yes. Plans and modules can be upgraded from the organisation subscription page once you are running.',
      },
      {
        q: 'We are a foundation with several schools.',
        a: 'One organisation can register several schools at once. Each school has its own address and is priced separately.',
      },
    ],
  },
  about: {
    metaTitle: 'About us',
    metaDesc: 'Edusync is a school management platform for foundations and schools in Indonesia.',
    title: 'Simple, dependable school technology',
    lead: 'Edusync helps foundations and schools manage learning, administration, and parent communication in one app.',
    storyTitle: 'Our story',
    story: [
      'Many schools handle attendance, grades, and fees in separate apps and spreadsheets. Teachers and admin staff spend their time copying the same data again and again.',
      'Edusync puts it all in one place, with the language and workflows Indonesian schools already know.',
    ],
    missionTitle: 'Mission',
    mission:
      'Give every school, small or large, tidy and affordable digital tools, so teacher time goes back to students.',
    valuesTitle: 'What we hold to',
    values: [
      { t: 'Simple', b: 'Features are built for everyday use, not for show.' },
      { t: 'Secure', b: "Each school's data is separate, and access follows roles." },
      { t: 'Affordable', b: 'Pay only for the modules you use, sized to your school.' },
      { t: 'Listening', b: 'Features grow from feedback by teachers, admin staff, and parents.' },
    ],
    ctaTitle: 'Want to know more?',
    ctaBody: 'We are happy to talk and help your school get started.',
  },
  contact: {
    metaTitle: 'Contact',
    metaDesc: 'Reach the Edusync team by WhatsApp, email, or phone.',
    title: 'Get in touch',
    lead: 'Questions about plans, a demo, or migrating data? Write or call us.',
    whatsappCta: 'Chat on WhatsApp',
    emailCta: 'Send an email',
    empty: 'Contact details are not set yet. Meanwhile, look for answers on the help page.',
    helpLink: 'Open help',
    hours: 'We reply during working hours.',
    nextTitle: 'Ready to try it yourself?',
    nextBody: 'Registering your organisation takes a few minutes.',
  },
  help: {
    metaTitle: 'Help',
    metaDesc: 'Answers to common Edusync questions: getting started, accounts, data, and subscription.',
    title: 'Help centre',
    lead: 'Short answers to the questions we hear most.',
    quick: [
      { t: 'Forgot password', b: 'Reset access to your account.', href: '/bantuan-sandi' },
      { t: 'Sign in to the app', b: 'Already have an account? Sign in here.', href: '/login' },
      { t: 'Contact us', b: 'Ask our team directly.', href: '/kontak' },
    ],
    groups: [
      {
        t: 'Getting started',
        items: [
          {
            q: 'How do I get started?',
            a: 'Register your organisation, add schools with their NPSN, then invite teachers and staff. The core module is on right away.',
          },
          { q: 'Do I need to install anything?', a: 'No. Edusync opens in a browser on a phone or laptop.' },
          {
            q: 'Can I move data from spreadsheets?',
            a: 'Yes. Student and teacher data can be imported from spreadsheets, with checks before saving.',
          },
          {
            q: 'Which languages are available?',
            a: 'Indonesian, English, and Sundanese. Switch with the language button at the top.',
          },
        ],
      },
      {
        t: 'Accounts and access',
        items: [
          {
            q: 'I forgot my password.',
            a: 'Open the password help page and follow the steps to reset access.',
          },
          {
            q: 'A parent cannot sign in yet.',
            a: 'Parents sign in through an invitation from the school. Ask the admin office to resend it.',
          },
          {
            q: 'Who can see student data?',
            a: "Only school members with the right role and permission. Each school's data is kept separate.",
          },
        ],
      },
      {
        t: 'Subscription',
        items: [
          {
            q: 'How is the price calculated?',
            a: 'See the pricing page. A calculator estimates it by student count and modules.',
          },
          { q: 'Can I add modules after launch?', a: 'Yes, from the organisation subscription page.' },
        ],
      },
    ],
    stillTitle: 'Did not find your answer?',
    stillBody: 'Write to us and we will help.',
  },
};

export const copyOf = (locale: string): Copy => (locale === 'en' ? en : id);

/** Isi {nama} pada teks. */
export const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
