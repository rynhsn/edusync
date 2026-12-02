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
        b: 'Rekap absensi, rapor, dan surat tersusun dari data yang sama, jadi guru dan tata usaha tidak menyalin ulang.',
      },
      {
        t: 'Wali ikut terlibat',
        b: 'Wali dapat kabar lewat WhatsApp dan melihat kehadiran, nilai, serta tagihan anaknya dari ponsel.',
      },
      {
        t: 'Data tertata dan aman',
        b: 'Tiap sekolah terpisah, dan setiap orang hanya melihat yang sesuai perannya.',
      },
      {
        t: 'Bayar sesuai kebutuhan',
        b: 'Pilih paket siap pakai atau susun modul sendiri. Harga mengikuti jumlah murid.',
      },
    ],
    wa: {
      eyebrow: 'Notifikasi WhatsApp',
      title: 'Wali tahu kabar anaknya, tanpa telepon satu per satu',
      body: 'Edusync mengirim pesan WhatsApp otomatis ke wali dari nomor sekolah. Sudah termasuk di paket Dasar, Akademik, dan Lengkap.',
      items: [
        { t: 'Datang dan pulang', b: 'Pesan otomatis saat murid menempelkan kartu di gerbang.' },
        {
          t: 'Belum tiba dan bolos pelajaran',
          b: 'Wali diberi tahu bila anak belum tercatat hadir, atau hadir di gerbang tetapi tidak masuk satu pelajaran.',
        },
        {
          t: 'Pembayaran dan tagihan',
          b: 'Konfirmasi pembayaran yang diterima, dan pengingat saat tagihan jatuh tempo.',
        },
        { t: 'Rapor terbit', b: 'Kabar bahwa rapor semester sudah bisa diambil.' },
        {
          t: 'Pengumuman',
          b: 'Siarkan pengumuman yang sudah terbit ke wali atau staf, dengan lampiran PDF atau gambar bila perlu.',
        },
        {
          t: 'Pesan langsung',
          b: 'Panggil orang tua tertentu atau kirim ke satu kelas, termasuk surat bertanda tangan sebagai PDF.',
        },
      ],
      sampleLabel: 'Contoh pesan otomatis',
      sample: 'Yth. Bapak/Ibu, Aisyah (VII-A) telah tiba di SMP Contoh pada pukul 06:52. Terima kasih.',
      note: 'Tersambung lewat pemindaian kode QR seperti WhatsApp Web, memakai nomor khusus sekolah. Anda mengatur jam kirim dan isi pesan, serta bisa melihat riwayat dan mengirim ulang pesan yang gagal.',
      cta: 'Lihat fitur WhatsApp',
    },
    highlightsTitle: 'Lebih dari sekadar catatan',
    highlightsBody: 'Beberapa hal yang membuat keseharian sekolah lebih ringan dan lebih hidup.',
    highlights: [
      {
        t: 'Denah kelas hidup',
        b: 'Di beranda sekolah, tiap kelas tampil sebagai ruangan: kursi terisi saat murid datang, lampu menyala saat ada pelajaran, dan tanda seru bila absen jam belum diisi.',
      },
      {
        t: 'Misi harian dan lencana',
        b: 'Misi hari ini (semua murid tercatat datang, 90% tepat waktu, absen kelas terisi) dan lencana di portal murid dan wali untuk hadir beruntun dan tepat waktu.',
      },
      {
        t: 'Kartu murid dan kiosk gerbang',
        b: 'Rancang dan cetak kartu murid. Kiosk di gerbang mencatat datang dan pulang, dan tap disimpan lalu dikirim ulang bila internet putus.',
      },
      {
        t: 'Situs sekolah sendiri',
        b: 'Beranda, profil, berita, agenda, galeri, dan pendaftaran murid baru, dengan alamat Edusync atau domain milik sekolah.',
      },
      {
        t: 'SPMB daring',
        b: 'Calon murid mendaftar dari ponsel tanpa akun dan mengunggah berkas. Panitia memverifikasi, lalu yang diterima langsung menjadi murid.',
      },
      {
        t: 'Banyak sekolah, satu lembaga',
        b: 'Yayasan mengelola beberapa sekolah dari satu akun, tiap sekolah dengan alamat dan data yang terpisah.',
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
    inPlans: 'Termasuk di paket {plans}',
    requires: 'Memerlukan modul {names}',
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
    waTitle: 'Notifikasi WhatsApp sudah termasuk di tiga paket',
    waBody:
      'Paket Dasar, Akademik, dan Lengkap sudah membawa notifikasi WhatsApp ke wali: kehadiran, pembayaran dan tagihan, rapor, pengumuman, dan pesan langsung. Harga paket tidak berubah.',
    waLink: 'Lihat fitur WhatsApp',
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
        q: 'Apakah notifikasi WhatsApp sudah termasuk?',
        a: 'Ya, di paket Dasar, Akademik, dan Lengkap. Bila Anda menyusun modul sendiri, Notifikasi WhatsApp bisa ditambahkan sebagai modul tersendiri.',
      },
      {
        q: 'Bagaimana cara membayar?',
        a: 'Setelah mendaftar, Anda mendapat tagihan dengan tautan pembayaran. Sekolah aktif otomatis begitu pembayaran terkonfirmasi. Punya kode kupon? Masukkan saat mendaftar, potongannya tampil di tagihan.',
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
    lead: 'Ada pertanyaan tentang paket, fitur, atau cara memindahkan data? Tulis atau telepon kami.',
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
            a: 'Daftarkan lembaga dan sekolah Anda (tiap sekolah dengan NPSN 8 angka), pilih paket atau modul, lalu bayar tagihan pendaftaran. Begitu pembayaran terkonfirmasi, sekolah aktif otomatis dan Anda bisa mengundang guru dan staf.',
          },
          {
            q: 'Apakah perlu memasang aplikasi?',
            a: 'Tidak. Edusync dibuka lewat peramban di ponsel maupun laptop. Belum ada aplikasi terpisah untuk diunduh.',
          },
          {
            q: 'Apakah bisa dipakai tanpa internet?',
            a: 'Edusync perlu internet. Pengecualiannya kiosk gerbang: tap kartu murid disimpan di perangkat saat internet putus, lalu dikirim ulang dengan waktu aslinya setelah tersambung.',
          },
          {
            q: 'Bisakah memindahkan data dari lembar kerja?',
            a: 'Bisa. Data murid beserta wali dan data guru dapat diimpor dari Excel, dengan pratinjau dan pemeriksaan sebelum disimpan. Soal ujian bisa diimpor dari Word atau Excel, dan kode kartu RFID dari Excel. Nilai diisi langsung di aplikasi.',
          },
          {
            q: 'Bahasa apa saja yang tersedia?',
            a: 'Indonesia, English, dan Basa Sunda. Ganti dari tombol bahasa.',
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
            a: 'Wali masuk lewat tautan undangan dari sekolah. Tautannya sekali pakai dan berlaku 14 hari. Minta admin sekolah membuat undangan baru di menu Akun portal.',
          },
          {
            q: 'Siapa yang bisa melihat data murid?',
            a: 'Hanya anggota sekolah dengan peran dan izin yang sesuai. Data tiap sekolah dipisahkan.',
          },
        ],
      },
      {
        t: 'Fitur',
        items: [
          {
            q: 'Bagaimana WhatsApp sekolah tersambung?',
            a: 'Admin sekolah memindai kode QR dari ponsel yang memakai nomor sekolah, lewat Perangkat tertaut di WhatsApp, seperti menautkan WhatsApp Web. Pakai nomor khusus sekolah, bukan nomor pribadi. Cara ini bukan layanan resmi WhatsApp, jadi Edusync membatasi laju kirim dengan jam kirim, jeda acak, dan batas harian.',
          },
          {
            q: 'Bisakah wali membayar tagihan online?',
            a: 'Bisa bila sekolah mengaktifkan pembayaran online lewat akun Midtrans milik sekolah sendiri. Tanpa itu, wali melihat rekening sekolah di portal dan bendahara mencatat pembayarannya di kasir.',
          },
          {
            q: 'Bisakah data diunduh?',
            a: 'Bisa. Rekap absensi, tunggakan dan kas harian, rekap nilai, dan laporan tahfidz serta ekstrakurikuler dapat diunduh ke Excel, sedangkan rapor, kwitansi, dan surat berupa PDF.',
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
          {
            q: 'Apakah notifikasi WhatsApp sudah termasuk?',
            a: 'Ya, di paket Dasar, Akademik, dan Lengkap.',
          },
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
        b: 'Attendance summaries, report cards, and letters build from the same data, so teachers and admin staff stop copying it again.',
      },
      {
        t: 'Parents stay involved',
        b: "Parents get news on WhatsApp and see their child's attendance, grades, and fees on a phone.",
      },
      {
        t: 'Organised and secure',
        b: 'Every school is separate, and everyone sees only what fits their role.',
      },
      {
        t: 'Pay for what you need',
        b: 'Pick a ready-made plan or build your own. Price scales with student count.',
      },
    ],
    wa: {
      eyebrow: 'WhatsApp notifications',
      title: 'Parents hear about their child, without a phone call each time',
      body: "Edusync sends automatic WhatsApp messages to parents from the school's number. Included in the Dasar, Akademik, and Lengkap plans.",
      items: [
        { t: 'Arrival and departure', b: 'An automatic message when a student taps their card at the gate.' },
        {
          t: 'Not arrived and skipped lessons',
          b: 'Parents are told if a child is not recorded present, or is at the gate but misses a lesson.',
        },
        {
          t: 'Payments and fees',
          b: 'Confirmation when a payment is received, and a reminder when a fee is overdue.',
        },
        { t: 'Report card ready', b: 'A note that the semester report card is ready to collect.' },
        {
          t: 'Announcements',
          b: 'Broadcast a published announcement to parents or staff, with a PDF or image attached if needed.',
        },
        {
          t: 'Direct messages',
          b: 'Call in a specific parent or message a whole class, including signed letters as PDF.',
        },
      ],
      sampleLabel: 'Sample automatic message',
      sample: 'Dear Sir/Madam, Aisyah (VII-A) has arrived at SMP Contoh at 06:52. Thank you.',
      note: 'Connected by scanning a QR code like WhatsApp Web, using a dedicated school number. You set the send hours and message text, and can review the history and resend failed messages.',
      cta: 'See WhatsApp features',
    },
    highlightsTitle: 'More than record keeping',
    highlightsBody: 'A few things that make everyday school life lighter and livelier.',
    highlights: [
      {
        t: 'Live class floor plan',
        b: 'On the school home, each class shows as a room: seats fill as students arrive, lights come on during lessons, and an exclamation mark appears when period attendance is not yet filled in.',
      },
      {
        t: 'Daily missions and badges',
        b: "Today's missions (every student recorded arriving, 90% on time, class attendance filled in) and badges in the student and parent portal for attendance streaks and punctuality.",
      },
      {
        t: 'Student cards and gate kiosk',
        b: 'Design and print student cards. A kiosk at the gate records arrivals and departures, and taps are stored and resent if the internet drops.',
      },
      {
        t: 'Your own school website',
        b: 'Home, profile, news, agenda, gallery, and new-student registration, on an Edusync address or a domain the school owns.',
      },
      {
        t: 'Online admissions',
        b: 'Applicants register from a phone without an account and upload documents. The committee verifies, and accepted applicants become students directly.',
      },
      {
        t: 'Many schools, one organisation',
        b: 'A foundation manages several schools from one account, each school with its own address and separate data.',
      },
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
    inPlans: 'Included in the {plans} plans',
    requires: 'Requires the {names} module',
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
    waTitle: 'WhatsApp notifications are included in all three plans',
    waBody:
      'The Dasar, Akademik, and Lengkap plans already bring WhatsApp notifications to parents: attendance, payments and fees, report cards, announcements, and direct messages. Plan prices are unchanged.',
    waLink: 'See WhatsApp features',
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
        q: 'Are WhatsApp notifications included?',
        a: 'Yes, in the Dasar, Akademik, and Lengkap plans. If you build your own selection, WhatsApp notifications can be added as a separate module.',
      },
      {
        q: 'How do I pay?',
        a: 'After registering you receive an invoice with a payment link. The school activates automatically once payment is confirmed. Have a coupon code? Enter it when registering and the discount shows on the invoice.',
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
    lead: 'Questions about plans, features, or moving your data? Write or call us.',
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
            a: 'Register your organisation and schools (each with an 8-digit NPSN), pick a plan or modules, then pay the registration invoice. Once payment is confirmed the school activates automatically and you can invite teachers and staff.',
          },
          {
            q: 'Do I need to install anything?',
            a: 'No. Edusync opens in a browser on a phone or laptop. There is no separate app to download yet.',
          },
          {
            q: 'Does it work without internet?',
            a: 'Edusync needs internet. The exception is the gate kiosk: student card taps are stored on the device while the connection is down, then resent with their original time once it is back.',
          },
          {
            q: 'Can I move data from spreadsheets?',
            a: 'Yes. Student data with parents, and teacher data, can be imported from Excel, with a preview and checks before saving. Exam questions can be imported from Word or Excel, and RFID card codes from Excel. Grades are entered in the app.',
          },
          {
            q: 'Which languages are available?',
            a: 'Indonesian, English, and Sundanese. Switch with the language button.',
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
            a: 'Parents sign in through an invitation link from the school. The link works once and is valid for 14 days. Ask the school admin to create a new invitation under Portal accounts.',
          },
          {
            q: 'Who can see student data?',
            a: "Only school members with the right role and permission. Each school's data is kept separate.",
          },
        ],
      },
      {
        t: 'Features',
        items: [
          {
            q: 'How does the school WhatsApp connect?',
            a: 'A school admin scans a QR code with the phone that uses the school number, through Linked devices in WhatsApp, like linking WhatsApp Web. Use a dedicated school number, not a personal one. This is not an official WhatsApp service, so Edusync paces sending with send hours, random delays, and a daily limit.',
          },
          {
            q: 'Can parents pay fees online?',
            a: "Yes, if the school turns on online payment through the school's own Midtrans account. Without it, parents see the school bank account in the portal and the treasurer records the payment at the cashier.",
          },
          {
            q: 'Can data be downloaded?',
            a: 'Yes. Attendance summaries, arrears and daily cash, grade summaries, and tahfidz and extracurricular reports can be downloaded to Excel, while report cards, receipts, and letters are PDF.',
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
          {
            q: 'Are WhatsApp notifications included?',
            a: 'Yes, in the Dasar, Akademik, and Lengkap plans.',
          },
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
