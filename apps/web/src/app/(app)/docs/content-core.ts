import type { DocArticle } from '@/lib/docs-types';

/** Panduan kerja panel sekolah per modul: data induk, absensi, jadwal, pengguna. Ditulis untuk pengguna sekolah. Isi: id, en, su. */
export const CORE_DOCS: DocArticle[] = [
  {
    slug: 'students',
    icon: 'graduation',
    tone: 'sky',
    group: 'master',
    text: {
      id: {
        title: 'Mengelola data murid dan wali',
        summary:
          'Tambah murid, pindahkan ke kelas lain, atur wali murid, dan masukkan banyak murid sekaligus lewat Excel.',
        forWho:
          'Admin sekolah dan operator TU yang mengurus data murid; guru dan Kepala sekolah hanya bisa melihat.',
        sections: [
          {
            heading: 'Menambah murid baru',
            body: 'Yang wajib diisi hanya nama dan jenis kelamin. NIS dan NISN boleh dikosongkan, tetapi kalau diisi tidak boleh sama dengan murid lain. Data diri lain (tempat lahir, NIK 16 digit angka, agama, alamat, telepon/WA, email) boleh menyusul.',
            steps: [
              'Buka menu Murid di kelompok Kesiswaan, lalu klik Tambah murid.',
              'Isi nama, NIS, NISN, jenis kelamin, tanggal lahir, agama, dan status.',
              'Pilih Kelas bila tahun ajaran aktif sudah punya kelas. Murid baru boleh dibiarkan Tanpa kelas dulu.',
              'Isi kontak dan alamat bila ada, lalu klik Tambah.',
            ],
            tip: 'Belum punya semua data? Simpan dulu nama dan jenis kelamin, lalu lengkapi nanti lewat Ubah di menu baris murid.',
            href: '/students',
          },
          {
            heading: 'NIK, kelengkapan data, dan saringan Belum punya NIK',
            body: 'NIK murid, guru, dan wali bisa dipakai untuk masuk dan memulihkan kata sandi, asalkan akunnya sudah terhubung (murid dan wali lewat tautan portal, guru lewat akun login guru). NIK terdiri dari 16 digit dan tidak boleh sama dengan orang lain di sekolah yang sama; kalau sama, muncul pesan NIK itu sudah dipakai. NIK lengkap hanya terlihat oleh pengguna yang boleh mengelola data itu; pengguna lain hanya melihat empat digit terakhir.',
            steps: [
              'Di halaman Murid, pakai saringan Belum punya NIK untuk menampilkan murid yang NIK-nya masih kosong.',
              'Perhatikan lencana Kelengkapan data pada tiap murid: Data lengkap atau NIK belum diisi.',
              'Klik Ubah pada murid tersebut, isi NIK, lalu simpan.',
            ],
            tip: 'Bila NIK yang sama tercatat pada lebih dari satu akun, masuk dengan NIK tidak berfungsi dan orangnya harus memakai email.',
          },
          {
            heading: 'Memindahkan murid ke kelas lain atau mengubah statusnya',
            body: 'Kelas yang tampil adalah kelas pada tahun ajaran aktif. Status murid ada empat: Aktif, Lulus, Pindah, dan Keluar.',
            steps: [
              'Cari murid dengan kotak pencarian (nama, NIS, atau NISN).',
              'Klik menu baris murid, lalu pilih Ubah.',
              'Ganti Kelas atau Status, lalu simpan.',
            ],
            warning:
              'Murid yang sudah lulus atau pindah sebaiknya diubah statusnya, bukan dihapus. Hapus hanya menyembunyikan murid dari daftar.',
          },
          {
            heading: 'Mengatur wali murid',
            body: 'Satu wali bisa dipakai bersama oleh beberapa anak, misalnya kakak dan adik. Bila data wali diubah, perubahan berlaku untuk semua anaknya.',
            steps: [
              'Klik menu baris murid, lalu pilih Wali.',
              'Untuk wali baru, isi nama, hubungan (ayah, ibu, wali, atau lainnya), NIK, telepon, email, alamat, dan pekerjaan, lalu klik Tambah wali.',
              'Untuk wali yang sudah ada (misalnya orang tua kakaknya), ketik minimal 2 huruf nama atau telepon pada Tautkan wali yang sudah ada, lalu klik Tautkan.',
              'Centang Jadikan wali utama, atau klik Jadikan utama pada wali yang sudah tertaut. Klik Lepas untuk melepas wali dari murid itu.',
            ],
            tip: 'Untuk kakak-adik, jangan buat wali baru. Tautkan wali yang sudah ada supaya datanya tidak ganda. Semua wali sekolah juga bisa dilihat dan diubah sekaligus di menu Data wali (lihat panduan Data wali).',
          },
          {
            heading: 'Mendaftarkan kartu untuk satu murid',
            body: 'Bila modul Absensi aktif dan Anda boleh mengatur absensi, menu baris murid memuat Kartu RFID. Menu ini membuka jendela khusus untuk mendaftarkan kode kartu murid yang belum punya kartu, atau menghapus kartunya.',
            tip: 'Untuk mendaftarkan kartu satu kelas sekaligus, lebih cepat memakai menu Kartu RFID (lihat panduan Kartu RFID, kiosk, dan gerbang).',
          },
          {
            heading: 'Memasukkan dan mengunduh data lewat Excel',
            body: 'Berkas Excel memuat kolom data murid (termasuk NIK, HP, Email, dan Alamat), Kelas, lalu Wali 1 dan Wali 2 (masing-masing nama, hubungan, NIK, telepon/WA, email, alamat, dan pekerjaan). Wali 1 menjadi wali utama. Wali dengan nomor telepon yang sama dipakai bersama, jadi kakak-adik tidak tercatat dobel.',
            steps: [
              'Klik Impor Excel di halaman Murid, lalu unduh templat.',
              'Isi lembar Murid mulai baris 2 tanpa mengubah judul kolom. Hanya Nama dan Jenis Kelamin (L atau P) yang wajib.',
              'Isi kolom Kelas persis seperti nama kelas di tahun ajaran aktif.',
              'Unggah berkas, lalu periksa pratinjau. Tidak ada yang tersimpan sebelum semua baris benar.',
              'Klik impor. Satu berkas paling banyak 1000 baris.',
            ],
            warning:
              'Bila ada satu baris yang salah, tidak ada murid yang disimpan. Perbaiki baris yang ditandai lalu unggah ulang.',
            href: '/students/import',
          },
        ],
        faq: [
          {
            q: 'Kenapa kelas tidak muncul di daftar pilihan kelas?',
            a: 'Daftar kelas mengikuti tahun ajaran yang sedang aktif. Pastikan tahun ajaran sudah dibuat dan diaktifkan di menu Tahun ajaran, lalu kelasnya dibuat di menu Kelas.',
          },
          {
            q: 'NIS yang saya isi ditolak karena sudah dipakai. Bagaimana?',
            a: 'NIS dan NISN tidak boleh sama dengan murid lain. Cari NIS itu di kotak pencarian untuk melihat siapa pemakainya. Bila itu data ganda, perbaiki salah satunya. Bila NIS belum ada, kosongkan dulu.',
          },
          {
            q: 'Impor Excel gagal terus. Apa yang harus saya periksa?',
            a: 'Periksa tiga hal: judul kolom tidak diubah, Jenis Kelamin hanya L atau P, dan isi Kelas sama persis dengan nama kelas tahun ajaran aktif. Lihat pratinjau untuk tahu baris mana yang salah.',
          },
          {
            q: 'Saya tidak melihat tombol Tambah murid atau menu Wali. Kenapa?',
            a: 'Hanya Admin sekolah dan Operator yang bisa mengubah data murid. Peran lain hanya bisa melihat. Minta Admin sekolah mengubah peran Anda di menu Anggota.',
          },
        ],
      },
      en: {
        title: 'Managing students and guardians',
        summary:
          'Add students, move them to another class, set up guardians, and bring in many students at once with Excel.',
        forWho:
          'School admins and administration staff who look after student records; teachers and the Principal can only view.',
        sections: [
          {
            heading: 'Adding a new student',
            body: 'Only the name and gender are required. NIS and NISN can stay empty, but if filled they must not match another student. The other details (birth place, 16-digit NIK, religion, address, phone/WhatsApp, email) can be added later.',
            steps: [
              'Open the Students menu in the Students group, then click Add a student.',
              'Fill in the name, NIS, NISN, gender, birth date, religion, and status.',
              'Pick a Class if the active academic year already has classes. A new student can stay without a class for now.',
              'Fill in the contact and address if you have them, then click Add.',
            ],
            tip: 'Do not have all the details yet? Save the name and gender first, then complete the rest later with Edit in the student row menu.',
            href: '/students',
          },
          {
            heading: 'NIK, data completeness, and the No NIK yet filter',
            body: 'The NIK of a student, teacher, or guardian can be used to sign in and to recover the password, as long as the account is linked (students and guardians through the portal link, teachers through the teacher login account). A NIK is 16 digits and must be unique within the school; a duplicate shows the message NIK already in use. The full NIK is visible only to users who can manage that data; everyone else sees just the last four digits.',
            steps: [
              'On the Students page, use the No NIK yet filter to list students whose NIK is still empty.',
              'Check the Data completeness badge on each student: Complete data or NIK not filled in.',
              'Click Edit on that student, enter the NIK, then save.',
            ],
            tip: 'If the same NIK is recorded on more than one account, signing in with the NIK does not work and that person must use their email.',
          },
          {
            heading: 'Moving a student to another class or changing the status',
            body: 'The classes shown are those of the active academic year. A student has one of four statuses: Active, Graduated, Transferred, and Dropped.',
            steps: [
              'Find the student with the search box (name, NIS, or NISN).',
              'Click the student row menu, then choose Edit.',
              'Change the Class or Status, then save.',
            ],
            warning:
              'For students who graduated or transferred, change the status instead of deleting. Deleting only hides the student from the list.',
          },
          {
            heading: 'Setting up guardians',
            body: 'One guardian can be shared by several children, for example siblings. When the guardian details change, the change applies to all of their children.',
            steps: [
              'Click the student row menu, then choose Guardians.',
              'For a new guardian, fill in the name, relation (father, mother, guardian, or other), NIK, phone, email, address, and occupation, then click Add guardian.',
              'For an existing guardian (for example the parent of an older sibling), type at least 2 letters of the name or phone under Link an existing guardian, then click Link.',
              'Tick Make primary guardian, or click Make primary on a linked guardian. Click Remove to detach a guardian from that student.',
            ],
            tip: 'For siblings, do not create a new guardian. Link the existing one so the details are not duplicated. All guardians at the school can also be viewed and edited in one place in the Guardians menu (see the Guardians guide).',
          },
          {
            heading: 'Registering a card for one student',
            body: 'When the Attendance module is active and you may manage attendance, the student row menu includes RFID card. It opens a separate window to register the card code of a student who has no card yet, or to delete the card.',
            tip: 'To register the cards of a whole class, the RFID cards menu is faster (see the guide on RFID cards, kiosk, and the gate).',
          },
          {
            heading: 'Bringing in and downloading data with Excel',
            body: 'The Excel file has columns for the student details (including NIK, HP, Email, and Alamat), Class, then Guardian 1 and Guardian 2 (each with name, relation, NIK, phone/WhatsApp, email, address, and occupation). Guardian 1 becomes the primary guardian. Guardians with the same phone number are shared, so siblings are not recorded twice.',
            steps: [
              'Click Import from Excel on the Students page, then download the template.',
              'Fill in the Siswa sheet from row 2 without changing the column titles. Only Nama (name) and Jenis Kelamin (gender, L or P) are required.',
              'Fill the Class column exactly like the class name in the active academic year.',
              'Upload the file and check the preview. Nothing is saved until every row is correct.',
              'Click import. One file holds at most 1000 rows.',
            ],
            warning: 'If even one row is wrong, no student is saved. Fix the marked rows and upload again.',
            href: '/students/import',
          },
        ],
        faq: [
          {
            q: 'Why does the class not appear in the class list?',
            a: 'The class list follows the active academic year. Make sure the academic year has been created and activated in the Academic years menu, and that the class exists in the Classes menu.',
          },
          {
            q: 'The NIS I entered is rejected because it is already used. What now?',
            a: 'NIS and NISN must not match another student. Search for that NIS to see who has it. If it is a duplicate record, fix one of them. If you do not have the NIS yet, leave it empty.',
          },
          {
            q: 'The Excel import keeps failing. What should I check?',
            a: 'Check three things: the column titles are unchanged, Jenis Kelamin is only L or P, and the Kelas value is exactly the class name of the active academic year. The preview shows which row is wrong.',
          },
          {
            q: 'I cannot see the Add a student button or the Guardians menu. Why?',
            a: 'Only School admin and Operator can change student records. Other roles can only view. Ask a School admin to change your role in the Members menu.',
          },
        ],
      },
      su: {
        title: 'Ngatur data murid jeung wali',
        summary:
          'Tambihan murid, pindahkeun ka kelas séjén, atur wali murid, sarta asupkeun loba murid sakaligus lewat Excel.',
        forWho:
          'Admin sakola jeung operator TU nu ngurus data murid; guru jeung Kapala sakola ngan bisa ningali.',
        sections: [
          {
            heading: 'Nambihan murid anyar',
            body: 'Nu wajib dieusian ngan ngaran jeung jenis kelamin. NIS jeung NISN meunang kosong, tapi lamun dieusian teu meunang sarua jeung murid séjén. Data diri séjénna (tempat lahir, NIK 16 angka, agama, alamat, telepon/WA, surélék) meunang nyusul.',
            steps: [
              'Buka menu Murid dina kelompok Kasiswaan, tuluy klik Tambih murid.',
              'Eusian ngaran, NIS, NISN, jenis kelamin, tanggal lahir, agama, jeung status.',
              'Pilih Kelas lamun taun pangajaran aktip geus boga kelas. Murid anyar meunang dibiarkeun Tanpa kelas heula.',
              'Eusian kontak jeung alamat lamun aya, tuluy klik Tambih.',
            ],
            tip: 'Acan boga sakabéh data? Simpen heula ngaran jeung jenis kelamin, engké lengkepan lewat Robah dina menu baris murid.',
            href: '/students',
          },
          {
            heading: 'NIK, kalengkepan data, jeung saringan Acan boga NIK',
            body: 'NIK murid, guru, jeung wali bisa dipaké pikeun asup jeung mulihkeun kecap sandi, lamun akunna geus nyambung (murid jeung wali lewat tumbu portal, guru lewat akun asup guru). NIK diwangun ku 16 angka sarta teu meunang sarua jeung nu séjén dina sakola nu sarua; lamun sarua, pesen NIK éta geus dipaké mucunghul. NIK lengkep ngan katingali ku pamaké nu meunang ngatur data éta; pamaké séjén ngan ningali opat angka pamungkas.',
            steps: [
              'Dina kaca Murid, paké saringan Acan boga NIK pikeun mintonkeun murid nu NIK-na masih kosong.',
              'Titénan lencana Kalengkepan data dina unggal murid: Data lengkep atawa NIK acan diisi.',
              'Klik Robah dina murid éta, eusian NIK, tuluy simpen.',
            ],
            tip: 'Lamun NIK nu sarua kacatet dina leuwih ti hiji akun, asup maké NIK teu tiasa jalan sarta jalmana kudu maké surélék.',
          },
          {
            heading: 'Mindahkeun murid ka kelas séjén atawa ngarobah statusna',
            body: 'Kelas nu kaciri nyaéta kelas dina taun pangajaran aktip. Status murid aya opat: Aktip, Lulus, Pindah, jeung Kaluar.',
            steps: [
              'Teangan murid ku kotak pamaluruhan (ngaran, NIS, atawa NISN).',
              'Klik menu baris murid, tuluy pilih Robah.',
              'Ganti Kelas atawa Status, tuluy simpen.',
            ],
            warning:
              'Murid nu geus lulus atawa pindah leuwih alus dirobah statusna, ulah dipupus. Pupus ngan nyumputkeun murid tina daptar.',
          },
          {
            heading: 'Ngatur wali murid',
            body: 'Hiji wali bisa dipaké babarengan ku sababaraha anak, upamana lanceuk jeung adi. Lamun data wali dirobah, parobahan lumaku pikeun sakabéh anakna.',
            steps: [
              'Klik menu baris murid, tuluy pilih Wali.',
              'Pikeun wali anyar, eusian ngaran, hubungan (bapa, indung, wali, atawa séjén), NIK, telepon, surélék, alamat, jeung pagawéan, tuluy klik Tambah wali.',
              'Pikeun wali nu geus aya (upamana kolot lanceukna), ketik sahenteuna 2 hurup ngaran atawa telepon dina Tumbu wali nu geus aya, tuluy klik Tumbu.',
              'Centang Jadikeun wali utama, atawa klik Jadikeun utama dina wali nu geus katumbu. Klik Lepas pikeun ngalepas wali tina murid éta.',
            ],
            tip: 'Pikeun lanceuk-adi, ulah nyieun wali anyar. Tumbu wali nu geus aya sangkan datana teu ganda. Sakabéh wali sakola ogé bisa katempo jeung dirobah sakaligus dina menu Data wali (tingali pituduh Data wali).',
          },
          {
            heading: 'Ngadaptarkeun kartu pikeun hiji murid',
            body: 'Lamun modul Absénsi aktip jeung Anjeun meunang ngatur absénsi, menu baris murid ngandung Kartu RFID. Menu ieu muka jandela husus pikeun ngadaptarkeun kode kartu murid nu acan boga kartu, atawa mupus kartuna.',
            tip: 'Pikeun ngadaptarkeun kartu sakelas sakaligus, menu Kartu RFID leuwih gancang (tingali pituduh Kartu RFID, kiosk, jeung gerbang).',
          },
          {
            heading: 'Ngasupkeun jeung ngundeur data lewat Excel',
            body: 'Berkas Excel ngandung kolom data murid (kaasup NIK, HP, Email, jeung Alamat), Kelas, tuluy Wali 1 jeung Wali 2 (masing-masing ngaran, hubungan, NIK, telepon/WA, surélék, alamat, jeung pagawéan). Wali 1 jadi wali utama. Wali nu nomer teleponna sarua dipaké babarengan, jadi lanceuk-adi teu kacatet dua kali.',
            steps: [
              'Klik Impor Excel dina kaca Murid, tuluy unduh templat.',
              'Eusian lembar Siswa ti baris 2 tanpa ngarobah judul kolom. Ngan Nama jeung Jenis Kelamin (L atawa P) nu wajib.',
              'Eusian kolom Kelas persis siga ngaran kelas dina taun pangajaran aktip.',
              'Unggah berkas, tuluy pariksa pratinjau. Teu aya nu disimpen saméméh sakabéh baris bener.',
              'Klik impor. Hiji berkas pangpangna 1000 baris.',
            ],
            warning:
              'Lamun aya hiji baris nu lepat, teu aya murid nu disimpen. Bénerkeun baris nu ditandaan tuluy unggah deui.',
            href: '/students/import',
          },
        ],
        faq: [
          {
            q: 'Naha kelas teu kaciri dina daptar pilihan kelas?',
            a: 'Daptar kelas nuturkeun taun pangajaran nu keur aktip. Pastikeun taun pangajaran geus dijieun jeung diaktipkeun dina menu Taun pangajaran, tuluy kelasna dijieun dina menu Kelas.',
          },
          {
            q: 'NIS nu kuring eusian ditolak sabab geus dipaké. Kumaha?',
            a: 'NIS jeung NISN teu meunang sarua jeung murid séjén. Teangan NIS éta pikeun nyaho saha nu maké. Lamun data ganda, bénerkeun salah sahijina. Lamun NIS acan aya, kosongkeun heula.',
          },
          {
            q: 'Impor Excel gagal waé. Naon nu kudu dipariksa?',
            a: 'Pariksa tilu hal: judul kolom teu dirobah, Jenis Kelamin ngan L atawa P, jeung eusi Kelas persis sarua jeung ngaran kelas taun pangajaran aktip. Pratinjau nuduhkeun baris mana nu lepat.',
          },
          {
            q: 'Kuring teu ningali tombol Tambih murid atawa menu Wali. Naha?',
            a: 'Ngan Admin sakola jeung Operator nu bisa ngarobah data murid. Peran séjén ngan bisa ningali. Menta Admin sakola ngarobah peran Anjeun dina menu Anggota.',
          },
        ],
      },
    },
  },
  {
    slug: 'guardians',
    icon: 'users',
    tone: 'sky',
    group: 'master',
    text: {
      id: {
        title: 'Data wali',
        summary:
          'Lihat semua wali murid dalam satu daftar, lengkapi NIK dan kontaknya, undang ke portal, dan hapus wali yang tidak terpakai.',
        forWho:
          'Admin sekolah dan operator TU yang mengurus data wali; guru, bendahara, dan Kepala sekolah hanya bisa melihat.',
        sections: [
          {
            heading: 'Apa isi halaman Data wali',
            body: 'Menu Data wali di kelompok Kesiswaan memuat semua wali murid sekolah, tidak hanya wali satu murid. Tiap baris menampilkan nama dan lencana Kelengkapan data, NIK, HP, email, daftar anak beserta kelasnya, dan status akun portal (Aktif, Diundang, atau Belum). Kartu di bagian atas menghitung Total wali, wali yang Belum punya NIK, dan wali yang Belum punya akun portal. NIK lengkap hanya terlihat oleh pengguna yang boleh mengelola data murid; yang lain hanya melihat empat digit terakhir.',
            href: '/guardians',
          },
          {
            heading: 'Mencari dan menyaring wali',
            body: 'Kotak pencarian mengenali nama wali, email, nama anak, NIK (cukup angkanya), dan nomor HP (0812… dan 62812… sama-sama ditemukan). Saringan di sebelahnya: Semua, Belum punya NIK, Belum punya akun portal, dan Sudah punya akun. Klik nama anak untuk membuka halaman Murid yang sudah dicari dengan nama itu.',
            steps: [
              'Buka menu Data wali.',
              'Ketik kata kunci; hasil muncul setelah Anda berhenti mengetik sebentar.',
              'Klik saringan Belum punya NIK untuk menemukan wali yang datanya perlu dilengkapi.',
            ],
            tip: 'NIK, HP, dan email wali dipakai untuk masuk dan memulihkan kata sandi. Wali yang Belum punya NIK dan tanpa HP atau email tidak bisa memulihkan akunnya sendiri.',
          },
          {
            heading: 'Mengubah data wali',
            body: 'Klik baris wali atau pilih Ubah di menu baris. Isian dan aturannya sama dengan panel Wali pada tiap murid; isian yang salah ditandai merah. Perubahan berlaku untuk semua anak wali itu.',
            steps: [
              'Pilih Ubah pada wali tersebut.',
              'Lengkapi NIK (16 digit), telepon, email, alamat, atau pekerjaan.',
              'Klik Simpan.',
            ],
          },
          {
            heading: 'Mengundang wali ke portal',
            body: 'Bila modul Portal wali aktif, pilih Undang ke portal pada wali yang sudah punya anak dan belum punya akun. Email boleh diisi dan otomatis terisi dari email wali bila ada; bila diisi, tautan juga dikirim ke email itu dan akun hanya bisa dibuat dengan email tersebut. Tautan tampil sekali saja dengan tombol Salin dan berlaku 14 hari.',
            steps: [
              'Pilih Undang ke portal pada wali tersebut.',
              'Isi email bila perlu, lalu klik Buat tautan.',
              'Klik Salin dan kirim tautan itu kepada wali.',
            ],
            tip: 'Status Diundang berarti ada undangan yang belum dipakai dan belum kedaluwarsa. Mengundang lagi mencabut undangan lama.',
          },
          {
            heading: 'Menghapus wali',
            body: 'Hapus hanya tersedia untuk wali yang tidak menaungi murid mana pun dan tidak punya akun portal. Wali yang masih terhubung ditolak dengan pesan bahwa wali itu masih dipakai.',
            warning:
              'Hapus bersifat permanen. Untuk wali yang masih punya anak, lepaskan dulu dari panel Wali pada murid, atau cabut akun portalnya di menu Akun portal.',
          },
        ],
        faq: [
          {
            q: 'Wali yang baru saya tambahkan tidak muncul di daftar.',
            a: 'Periksa kotak pencarian dan saringan, lalu klik Hapus saringan. Wali ditambahkan lewat tombol Wali pada murid atau saat impor Excel murid, dan langsung muncul di sini.',
          },
          {
            q: 'Tombol Undang ke portal tidak ada.',
            a: 'Tombol hanya tampil bila modul Portal wali aktif, wali punya minimal satu anak, dan wali belum punya akun portal.',
          },
        ],
      },
      en: {
        title: 'Guardians',
        summary:
          'See every guardian in one list, complete their NIK and contact details, invite them to the portal, and delete unused guardians.',
        forWho:
          'School admins and administration staff who look after guardian records; teachers, the treasurer, and the Principal can only view.',
        sections: [
          {
            heading: 'What the Guardians page shows',
            body: 'The Guardians menu in the Students group lists every guardian at the school, not just the guardians of one student. Each row shows the name with a Data completeness badge, NIK, phone, email, the children with their classes, and the portal account status (Active, Invited, or None). The cards at the top count Total guardians, guardians with No NIK yet, and guardians with No portal account. The full NIK is visible only to users who can manage student data; everyone else sees just the last four digits.',
            href: '/guardians',
          },
          {
            heading: 'Searching and filtering guardians',
            body: 'The search box recognises the guardian name, email, a child name, the NIK (digits are enough), and the phone number (0812… and 62812… both match). The filters next to it are All, No NIK yet, No portal account, and Has an account. Click a child name to open the Students page already searched for that name.',
            steps: [
              'Open the Guardians menu.',
              'Type a keyword; results appear shortly after you stop typing.',
              'Click the No NIK yet filter to find guardians whose details need completing.',
            ],
            tip: 'A guardian NIK, phone, and email are used for signing in and password recovery. A guardian with no NIK and no phone or email cannot recover the account alone.',
          },
          {
            heading: 'Editing a guardian',
            body: 'Click the guardian row or choose Edit in the row menu. The fields and rules are the same as the Guardians panel on each student; wrong fields are marked in red. Changes apply to all of that guardian children.',
            steps: [
              'Choose Edit on the guardian.',
              'Complete the NIK (16 digits), phone, email, address, or occupation.',
              'Click Save.',
            ],
          },
          {
            heading: 'Inviting a guardian to the portal',
            body: 'When the Parent portal module is on, choose Invite to portal on a guardian who has at least one child and no account yet. An email is optional and is prefilled from the guardian email when there is one; if filled, the link is also emailed and the account can only be created with that email. The link is shown once with a Copy button and is valid for 14 days.',
            steps: [
              'Choose Invite to portal on the guardian.',
              'Fill in the email if needed, then click Create link.',
              'Click Copy and send the link to the guardian.',
            ],
            tip: 'The Invited status means an invitation exists that is unused and not expired. Inviting again revokes the old invitation.',
          },
          {
            heading: 'Deleting a guardian',
            body: 'Delete is only available for a guardian who looks after no student and has no portal account. A guardian who is still linked is refused with a message that the guardian is still in use.',
            warning:
              'Deleting is permanent. For a guardian who still has children, first unlink them in the Guardians panel on the student, or revoke the portal account in the Portal accounts menu.',
          },
        ],
        faq: [
          {
            q: 'A guardian I just added is not in the list.',
            a: 'Check the search box and the filters, then click Clear filters. Guardians are added with the Guardian button on a student or through the student Excel import, and show up here right away.',
          },
          {
            q: 'There is no Invite to portal button.',
            a: 'The button only appears when the Parent portal module is on, the guardian has at least one child, and the guardian has no portal account yet.',
          },
        ],
      },
      su: {
        title: 'Data wali',
        summary:
          'Tingali sakabéh wali murid dina hiji daptar, lengkepan NIK jeung kontakna, ondang ka portal, jeung pupus wali nu teu kapaké.',
        forWho:
          'Admin sakola jeung operator TU nu ngurus data wali; guru, bendahara, jeung Kepala sakola ngan bisa nempo.',
        sections: [
          {
            heading: 'Naon eusi kaca Data wali',
            body: 'Menu Data wali dina kelompok Kasiswaan ngandung sakabéh wali murid sakola, lain ngan wali hiji murid. Unggal baris nuduhkeun ngaran jeung lencana Kalengkepan data, NIK, HP, surélék, daptar anak jeung kelasna, sarta status akun portal (Aktif, Diondang, atawa Can). Kartu di luhur ngitung Jumlah wali, wali nu Can boga NIK, jeung wali nu Can boga akun portal. NIK lengkep ngan katingali ku pamaké nu meunang ngatur data murid; nu séjén ngan ningali opat angka pamungkas.',
            href: '/guardians',
          },
          {
            heading: 'Néangan jeung nyaring wali',
            body: 'Kotak pamaluruhan wanoh kana ngaran wali, surélék, ngaran anak, NIK (cukup angkana), jeung nomer HP (0812… jeung 62812… sarua kapanggih). Saringan di gigireunana: Kabéh, Can boga NIK, Can boga akun portal, jeung Geus boga akun. Klik ngaran anak pikeun muka kaca Murid nu geus dipilarian ku ngaran éta.',
            steps: [
              'Buka menu Data wali.',
              'Ketik kecap konci; hasil mucunghul sanggeus anjeun eureun ngetik sakeudeung.',
              'Klik saringan Can boga NIK pikeun manggihan wali nu datana perlu dilengkepan.',
            ],
            tip: 'NIK, HP, jeung surélék wali dipaké pikeun asup jeung mulihkeun kecap sandi. Wali nu Can boga NIK jeung taya HP atawa surélék teu bisa mulihkeun akunna sorangan.',
          },
          {
            heading: 'Ngarobah data wali',
            body: 'Klik baris wali atawa pilih Robah dina menu baris. Eusian jeung aturanana sarua jeung panel Wali dina unggal murid; eusian nu lepat ditandaan beureum. Parobahan lumaku pikeun sakabéh anak wali éta.',
            steps: [
              'Pilih Robah dina wali éta.',
              'Lengkepan NIK (16 angka), telepon, surélék, alamat, atawa pagawéan.',
              'Klik Simpen.',
            ],
          },
          {
            heading: 'Ngondang wali ka portal',
            body: 'Lamun modul Portal wali aktip, pilih Ondang ka portal dina wali nu geus boga anak jeung acan boga akun. Surélék meunang diisi sarta otomatis dieusian tina surélék wali upami aya; lamun diisi, tumbu ogé dikirim ka surélék éta jeung akun ngan bisa dijieun maké surélék éta. Tumbu mucunghul sakali wungkul kalawan tombol Salin jeung lumaku 14 poé.',
            steps: [
              'Pilih Ondang ka portal dina wali éta.',
              'Eusian surélék lamun perlu, tuluy klik Jieun tumbu.',
              'Klik Salin tuluy kirim tumbu éta ka wali.',
            ],
            tip: 'Status Diondang hartina aya udangan nu acan dipaké jeung acan kadaluwarsa. Ngondang deui nyabut udangan heubeul.',
          },
          {
            heading: 'Mupus wali',
            body: 'Pupus ngan sayogi pikeun wali nu teu ngaping murid mana waé jeung teu boga akun portal. Wali nu masih nyambung ditolak ku pesen yén wali éta masih dipaké.',
            warning:
              'Pupus téh permanén. Pikeun wali nu masih boga anak, leupaskeun heula dina panel Wali dina murid, atawa cabut akun portalna dina menu Akun portal.',
          },
        ],
        faq: [
          {
            q: 'Wali nu karek ditambahkeun teu mucunghul dina daptar.',
            a: 'Pariksa kotak pamaluruhan jeung saringan, tuluy klik Hapus saringan. Wali ditambahkeun ku tombol Wali dina murid atawa waktu impor Excel murid, tuluy langsung mucunghul di dieu.',
          },
          {
            q: 'Tombol Ondang ka portal teu aya.',
            a: 'Tombol ngan mucunghul lamun modul Portal wali aktip, wali boga sahenteuna hiji anak, jeung wali acan boga akun portal.',
          },
        ],
      },
    },
  },
  {
    slug: 'student-transfers',
    icon: 'history',
    tone: 'amber',
    group: 'master',
    text: {
      id: {
        title: 'Mutasi murid: pindah masuk atau keluar sekolah',
        summary:
          'Catat murid yang pindah dari atau ke sekolah lain, lihat riwayat murid dari tahun ke tahun, dan batalkan bila salah catat.',
        forWho:
          'Admin sekolah dan operator TU yang mengurus data murid; guru dan Kepala sekolah hanya bisa melihat.',
        sections: [
          {
            heading: 'Apa itu mutasi murid',
            body: 'Mutasi adalah perpindahan murid masuk ke sekolah ini atau keluar dari sekolah ini. Mutasi keluar berarti murid pindah ke sekolah lain atau putus sekolah. Mutasi masuk berarti murid pindahan dari sekolah lain. Semuanya tercatat di menu Mutasi murid, lengkap dengan tanggal, alasan, sekolah asal atau tujuan, dan nomor surat.',
            href: '/transfers',
          },
          {
            heading: 'Mencatat mutasi keluar',
            body: 'Setelah dicatat, status murid berubah menjadi Pindah atau Keluar. Riwayat kelas dan rapor yang sudah final tetap tersimpan. Rapor semester berjalan yang masih draf disimpan sebagai keterangan nilai saat pindah, supaya bisa diberikan kepada sekolah baru.',
            steps: [
              'Buka menu Mutasi murid di kelompok Kesiswaan, lalu klik Catat mutasi keluar.',
              'Cari murid dengan nama, NIS, atau NISN, lalu pilih orangnya. Hanya murid yang berstatus Aktif yang muncul.',
              'Isi tanggal mutasi, jenis (pindah sekolah atau putus sekolah), dan alasan.',
              'Isi sekolah tujuan, NPSN sekolah (8 angka, boleh dikosongkan), serta nomor dan tanggal surat pindah bila ada.',
              'Klik Catat mutasi.',
            ],
            tip: 'Anda juga bisa mulai dari menu Murid: klik menu baris murid, lalu pilih Catat mutasi keluar.',
            warning:
              'Keterangan nilai saat pindah hanya salinan rapor sementara. Itu bukan rapor final dan tidak menggantikan rapor resmi.',
            href: '/transfers',
          },
          {
            heading: 'Aturan semester genap di tingkat akhir',
            body: 'Murid tingkat akhir (misalnya kelas XII) tidak boleh pindah sekolah pada semester genap. Bila Anda mencobanya, muncul penjelasan dan mutasi belum dicatat. Putus sekolah tidak terkena aturan ini. Admin dengan hak kelola sekolah dapat mengecualikan aturan ini dengan menuliskan alasannya; alasan itu tersimpan pada catatan mutasi.',
            steps: [
              'Baca penjelasan yang muncul di dalam formulir.',
              'Bila Anda berhak, isi kolom Alasan pengecualian.',
              'Klik Catat dengan pengecualian.',
            ],
            warning:
              'Gunakan pengecualian hanya bila benar-benar perlu. Alasannya tersimpan dan bisa dilihat kemudian di detail mutasi.',
          },
          {
            heading: 'Mencatat mutasi masuk',
            body: 'Murid baru dibuat berstatus Aktif dan langsung ditempatkan di kelas yang dipilih. Nilai dari sekolah asal tidak ikut dipindahkan.',
            steps: [
              'Di menu Mutasi murid, klik Catat mutasi masuk.',
              'Isi data murid. Yang wajib hanya nama dan jenis kelamin; data lain boleh menyusul.',
              'Pilih Kelas tujuan. Kelas yang tampil adalah kelas pada tahun ajaran aktif.',
              'Isi tanggal mutasi, alasan, sekolah asal, NPSN, serta nomor dan tanggal surat bila ada.',
              'Klik Catat mutasi.',
            ],
            href: '/transfers',
          },
          {
            heading: 'Mengubah atau membatalkan mutasi',
            body: 'Keterangan (alasan, sekolah, NPSN, nomor dan tanggal surat) bisa diubah lewat menu baris, pilihan Ubah keterangan. Tanggal, arah, dan kelas tidak bisa diubah di sini; bila keliru, batalkan lalu catat ulang. Hanya mutasi keluar yang bisa dibatalkan: catatan mutasi dihapus dan murid kembali berstatus Aktif.',
            warning:
              'Pembatalan ditolak bila status murid sudah diubah setelah mutasi dicatat, atau bila ada mutasi yang lebih baru. Mutasi masuk tidak bisa dibatalkan; ubah status murid bila perlu.',
          },
          {
            heading: 'Melihat riwayat murid',
            body: 'Riwayat murid menampilkan perjalanan seorang murid per tahun ajaran: kelas, perpindahan kelas beserta tanggal dan alasannya, keputusan kenaikan atau kelulusan, status rapor tiap semester, dan mutasi.',
            steps: ['Buka menu Murid dan cari muridnya.', 'Klik menu baris murid, lalu pilih Riwayat murid.'],
            href: '/students',
          },
          {
            heading: 'Pindah kelas dengan tanggal dan alasan',
            body: 'Saat memindahkan murid ke kelas lain lewat Ubah di menu Murid, Anda bisa mengisi tanggal berlaku dan alasan. Keduanya boleh dikosongkan; bila tanggal kosong, yang dipakai adalah hari ini. Keduanya masuk ke riwayat murid.',
            warning:
              'Bila rapor semester itu sudah final, perpindahan kelas ditolak. Buka kembali rapornya atau tunggu semester berikutnya.',
            href: '/students',
          },
        ],
        faq: [
          {
            q: 'Apa bedanya mutasi dengan mengubah status murid menjadi Pindah?',
            a: 'Mutasi mencatat tanggal, alasan, sekolah tujuan, dan nomor surat, serta menyimpan keterangan nilai saat pindah. Mengubah status saja tidak menyimpan hal-hal itu. Gunakan mutasi untuk murid yang benar-benar pindah atau berhenti.',
          },
          {
            q: 'Murid yang saya cari tidak muncul di formulir mutasi keluar.',
            a: 'Hanya murid berstatus Aktif yang bisa dimutasi keluar. Periksa dulu statusnya di menu Murid.',
          },
          {
            q: 'Saya salah mengisi tanggal mutasi keluar. Bagaimana?',
            a: 'Batalkan mutasi keluar itu, lalu catat ulang dengan tanggal yang benar. Mutasi masuk tidak bisa dibatalkan; Anda hanya bisa mengubah keterangannya.',
          },
        ],
      },
      en: {
        title: 'Student transfers: moving in or out of the school',
        summary:
          'Record students who move from or to another school, see a student history year by year, and cancel a transfer that was recorded by mistake.',
        forWho:
          'School admins and administration staff who manage student data; teachers and the principal can only view.',
        sections: [
          {
            heading: 'What a student transfer is',
            body: 'A transfer is a student moving into this school or out of it. An outgoing transfer means the student moves to another school or drops out. An incoming transfer means a student arrives from another school. Everything is kept in the Student transfers menu, with the date, reason, the other school, and the letter number.',
            href: '/transfers',
          },
          {
            heading: 'Recording a transfer out',
            body: 'Once recorded, the student status changes to Transferred or Dropped out. The class history and any final report cards stay saved. The current semester report card, if it is still a draft, is saved as a grade statement at departure so it can be given to the new school.',
            steps: [
              'Open the Student transfers menu in the Students group, then click Record transfer out.',
              'Search by name, NIS, or NISN and choose the student. Only students with the Active status appear.',
              'Enter the transfer date, the type (moved to another school or dropped out), and the reason.',
              'Enter the new school, the school NPSN (8 digits, may be left empty), and the transfer letter number and date if you have them.',
              'Click Record transfer.',
            ],
            tip: 'You can also start from the Students menu: open the student row menu and choose Record transfer out.',
            warning:
              'The grade statement at departure is only a temporary copy of the report card. It is not a final report card and does not replace the official one.',
            href: '/transfers',
          },
          {
            heading: 'The even-semester rule for the final grade',
            body: 'Final-grade students (for example grade 12) may not change schools in the even semester. If you try, an explanation appears and the transfer is not recorded. Dropping out is not covered by this rule. A school admin with the school management permission can make an exception by writing the reason; the reason is saved with the transfer.',
            steps: [
              'Read the explanation shown in the form.',
              'If you are allowed to, fill in the Reason for the exception field.',
              'Click Record with exception.',
            ],
            warning:
              'Use the exception only when it is really needed. The reason is saved and can be seen later in the transfer details.',
          },
          {
            heading: 'Recording a transfer in',
            body: 'The new student is created as Active and placed straight into the chosen class. Grades from the previous school are not carried over.',
            steps: [
              'In the Student transfers menu, click Record transfer in.',
              'Fill in the student details. Only the name and gender are required; the rest can come later.',
              'Choose the class. The classes shown belong to the active academic year.',
              'Enter the transfer date, reason, previous school, NPSN, and the letter number and date if you have them.',
              'Click Record transfer.',
            ],
            href: '/transfers',
          },
          {
            heading: 'Editing or cancelling a transfer',
            body: 'The details (reason, school, NPSN, letter number and date) can be edited from the row menu with Edit details. The date, direction, and class cannot be changed here; if they are wrong, cancel the transfer and record it again. Only outgoing transfers can be cancelled: the transfer record is deleted and the student becomes Active again.',
            warning:
              'A cancellation is refused if the student status was changed after the transfer was recorded, or if there is a newer transfer. Incoming transfers cannot be cancelled; change the student status if needed.',
          },
          {
            heading: 'Viewing a student history',
            body: 'The student history shows a student year by year: class, class changes with their date and reason, the promotion or graduation decision, the report card status of each semester, and transfers.',
            steps: [
              'Open the Students menu and find the student.',
              'Open the student row menu and choose Student history.',
            ],
            href: '/students',
          },
          {
            heading: 'Changing class with a date and reason',
            body: 'When you move a student to another class with Edit in the Students menu, you can fill in the effective date and a reason. Both are optional; if the date is empty, today is used. Both appear in the student history.',
            warning:
              'If the report card of that semester is already final, the class change is refused. Reopen the report card or wait for the next semester.',
            href: '/students',
          },
        ],
        faq: [
          {
            q: 'What is the difference between a transfer and changing the student status to Transferred?',
            a: 'A transfer records the date, reason, new school, and letter number, and saves the grade statement at departure. Changing only the status does not keep any of that. Use a transfer for students who really move or stop.',
          },
          {
            q: 'The student I am looking for does not appear in the transfer out form.',
            a: 'Only students with the Active status can be transferred out. Check the status in the Students menu first.',
          },
          {
            q: 'I entered the wrong date for a transfer out. What now?',
            a: 'Cancel that transfer out, then record it again with the right date. Incoming transfers cannot be cancelled; you can only edit their details.',
          },
        ],
      },
      su: {
        title: 'Mutasi murid: pindah lebet atawa kaluar sakola',
        summary:
          'Catet murid anu pindah ti atawa ka sakola sejen, tempo riwayat murid ti taun ka taun, jeung batalkeun upami lepat nyatet.',
        forWho:
          'Admin sakola jeung operator TU anu ngurus data siswa; guru jeung Kepala sakola ngan bisa nempo.',
        sections: [
          {
            heading: 'Naon éta mutasi murid',
            body: 'Mutasi nyaéta murid pindah lebet ka sakola ieu atawa kaluar ti sakola ieu. Mutasi kaluar hartosna murid pindah ka sakola sejen atawa eureun sakola. Mutasi lebet hartosna murid pindahan ti sakola sejen. Sadayana kacatet dina ménu Mutasi murid, lengkep jeung tanggal, alesan, sakola asal atawa tujuan, jeung nomer surat.',
            href: '/transfers',
          },
          {
            heading: 'Nyatet mutasi kaluar',
            body: 'Sanggeus dicatet, status murid robih jadi Pindah atawa Kaluar. Riwayat kelas jeung rapor anu parantos final tetep disimpen. Rapor semester anu keur jalan, upami masih draf, disimpen salaku katerangan nilai nalika pindah, supados bisa dipasihkeun ka sakola anyar.',
            steps: [
              'Buka ménu Mutasi murid dina kelompok Kasiswaan, terus klik Catet mutasi kaluar.',
              'Golédag murid maké ngaran, NIS, atawa NISN, terus pilih jalmana. Ngan murid status Aktif anu muncul.',
              'Eusian tanggal mutasi, jinis (pindah sakola atawa eureun sakola), jeung alesan.',
              'Eusian sakola tujuan, NPSN sakola (8 angka, tiasa dikosongkeun), jeung nomer sarta tanggal surat pindah upami aya.',
              'Klik Catet mutasi.',
            ],
            tip: 'Anjeun ogé bisa ngamimitian ti ménu Siswa: klik ménu baris murid, terus pilih Catet mutasi kaluar.',
            warning:
              'Katerangan nilai nalika pindah ngan salinan rapor samentara. Éta lain rapor final jeung teu ngagentos rapor resmi.',
            href: '/transfers',
          },
          {
            heading: 'Aturan semester genap di tingkat tungtung',
            body: 'Murid tingkat tungtung (upamana kelas XII) teu meunang pindah sakola dina semester genap. Upami dicoba, aya katerangan sarta mutasi can dicatet. Eureun sakola teu kaasup aturan ieu. Admin anu boga hak ngurus sakola bisa ngaiwalkeun aturan ieu ku nuliskeun alesanna; alesan éta disimpen dina catetan mutasi.',
            steps: [
              'Baca katerangan anu muncul dina formulir.',
              'Upami Anjeun boga hak, eusian kolom Alesan iwal.',
              'Klik Catet kalayan iwal.',
            ],
            warning:
              'Paké iwal ngan upami bener-bener perlu. Alesanna disimpen sarta bisa ditempo engké dina rincian mutasi.',
          },
          {
            heading: 'Nyatet mutasi lebet',
            body: 'Murid anyar dijieun status Aktif sarta langsung ditempatkeun di kelas anu dipilih. Nilai ti sakola asal teu milu dipindahkeun.',
            steps: [
              'Dina ménu Mutasi murid, klik Catet mutasi lebet.',
              'Eusian data murid. Anu wajib ngan ngaran jeung jenis kelamin; data sejenna tiasa nyusul.',
              'Pilih Kelas tujuan. Kelas anu muncul nyaéta kelas dina taun ajaran aktif.',
              'Eusian tanggal mutasi, alesan, sakola asal, NPSN, jeung nomer sarta tanggal surat upami aya.',
              'Klik Catet mutasi.',
            ],
            href: '/transfers',
          },
          {
            heading: 'Ngarobih atawa ngabatalkeun mutasi',
            body: 'Katerangan (alesan, sakola, NPSN, nomer jeung tanggal surat) bisa dirobah ngaliwatan ménu baris, pilihan Robih katerangan. Tanggal, arah, jeung kelas teu tiasa dirobah di dieu; upami lepat, batalkeun terus catet deui. Ngan mutasi kaluar anu bisa dibatalkeun: catetan mutasi dihapus sarta murid status Aktif deui.',
            warning:
              'Pembatalan ditolak upami status murid parantos dirobah sanggeus mutasi dicatet, atawa upami aya mutasi anu leuwih anyar. Mutasi lebet teu tiasa dibatalkeun; robih status murid upami perlu.',
          },
          {
            heading: 'Nempo riwayat murid',
            body: 'Riwayat murid mintonkeun lalampahan hiji murid per taun ajaran: kelas, pindah kelas kalayan tanggal jeung alesanna, kaputusan naék kelas atawa lulus, status rapor unggal semester, jeung mutasi.',
            steps: [
              'Buka ménu Siswa terus golédag muridna.',
              'Klik ménu baris murid, terus pilih Riwayat murid.',
            ],
            href: '/students',
          },
          {
            heading: 'Pindah kelas kalayan tanggal jeung alesan',
            body: 'Upami mindahkeun murid ka kelas sejen ngaliwatan Robih dina ménu Siswa, Anjeun bisa ngeusian tanggal berlaku jeung alesan. Dua-duana opsional; upami tanggal kosong, anu dipaké nyaéta dinten ieu. Dua-duana asup kana riwayat murid.',
            warning:
              'Upami rapor semester éta parantos final, pindah kelas ditolak. Buka deui raporna atawa antosan semester salajengna.',
            href: '/students',
          },
        ],
        faq: [
          {
            q: 'Naon bédana mutasi jeung ngarobih status murid jadi Pindah?',
            a: 'Mutasi nyatet tanggal, alesan, sakola tujuan, jeung nomer surat, sarta nyimpen katerangan nilai nalika pindah. Ngarobih status wungkul teu nyimpen éta kabéh. Paké mutasi pikeun murid anu sabenerna pindah atawa eureun.',
          },
          {
            q: 'Murid anu dipilarian teu muncul dina formulir mutasi kaluar.',
            a: 'Ngan murid status Aktif anu bisa dimutasi kaluar. Parios heula statusna dina ménu Siswa.',
          },
          {
            q: 'Kuring lepat ngeusian tanggal mutasi kaluar. Kumaha?',
            a: 'Batalkeun mutasi kaluar éta, terus catet deui kalayan tanggal anu bener. Mutasi lebet teu tiasa dibatalkeun; ngan katerangannana anu bisa dirobah.',
          },
        ],
      },
    },
  },
  {
    slug: 'teachers',
    icon: 'users',
    tone: 'violet',
    group: 'master',
    text: {
      id: {
        title: 'Mengelola data guru dan akun login guru',
        summary:
          'Tambah guru, masukkan banyak guru dari Excel, dan hubungkan akun login supaya guru melihat kelasnya sendiri.',
        forWho:
          'Admin sekolah dan operator TU untuk data guru; menghubungkan akun login hanya bisa dilakukan Admin sekolah.',
        sections: [
          {
            heading: 'Menambah guru baru',
            body: 'Data guru terdiri dari nama, NIP, dan status Aktif atau Nonaktif. NIP boleh kosong, tetapi kalau diisi tidak boleh sama dengan guru lain. NUPTK (16 digit) juga opsional dan tidak pernah menghalangi penyimpanan, jadi guru honorer yang belum punya NUPTK tetap bisa disimpan; kalau diisi tidak boleh sama dengan guru lain, dan tidak dihitung sebagai data yang kurang. Data diri lain boleh menyusul: NIK (16 digit, tidak boleh sama dengan orang lain di sekolah yang sama), HP/WhatsApp, email, jenis kelamin, tempat dan tanggal lahir, alamat, agama, dan pendidikan terakhir.',
            steps: [
              'Buka menu Guru di kelompok Data sekolah.',
              'Klik Tambah guru.',
              'Isi nama, NIP, dan status, lalu data diri bila ada.',
              'Simpan. Untuk mengubahnya nanti, klik baris guru.',
            ],
            tip: 'Gunakan kotak pencarian (nama atau NIP), saringan status, dan saringan Belum punya NIK untuk menemukan guru dengan cepat. Lencana Kelengkapan data menunjukkan Data lengkap atau NIK belum diisi. NIK lengkap hanya terlihat oleh pengguna yang boleh mengelola data guru; yang lain hanya melihat empat digit terakhir. Daftar juga bisa diekspor ke Excel.',
            href: '/teachers',
          },
          {
            heading: 'Memasukkan banyak guru dari Excel',
            body: 'Templat berisi kolom Nama, NIP, dan Status (Aktif atau Nonaktif; kosong dianggap Aktif), ditambah NIK, HP, Email, JK, Tempat Lahir, Tanggal Lahir, Alamat, Agama, dan Pendidikan. Hanya Nama yang wajib, dan satu berkas paling banyak 1000 baris.',
            steps: [
              'Klik Impor Excel di halaman Guru, lalu unduh templat.',
              'Isi mulai baris 2 tanpa mengubah judul kolom, lalu unggah berkas.',
              'Periksa pratinjau, lalu klik impor.',
            ],
            warning:
              'Guru baru tersimpan hanya bila semua baris benar. Satu baris yang salah menahan semuanya.',
            href: '/teachers/import',
          },
          {
            heading: 'Menghubungkan guru dengan akun login',
            body: 'Setelah terhubung, sistem tahu guru mana yang sedang masuk, sehingga absensi dan nilai dibatasi ke kelas dan mata pelajaran yang ia ajar. Menu Akun login hanya muncul bagi Admin sekolah.',
            steps: [
              'Klik menu baris guru, lalu pilih Akun login.',
              'Kalau guru sudah punya akun di sekolah ini, pilih Tautkan akun yang ada, pilih namanya di Anggota sekolah, lalu klik Tautkan.',
              'Kalau belum, pilih Undang lewat email, periksa Email guru (otomatis terisi dari email di data guru bila ada), lalu klik Kirim undangan. Guru menerima tautan yang berlaku 7 hari dengan peran Guru, dan akunnya otomatis terhubung setelah undangan diterima.',
              'Untuk memutus hubungan, buka lagi Akun login lalu klik Lepas tautan. Data guru tetap ada.',
            ],
            tip: 'Satu akun hanya bisa dihubungkan ke satu guru. Bila nama tidak muncul di pilihan, akun itu mungkin sudah terhubung atau tidak aktif. Setelah terhubung, guru juga bisa masuk dan memulihkan kata sandi dengan NIK-nya, asalkan hanya satu akun yang cocok; kode pemulihan lewat WhatsApp dikirim ke HP akun, atau ke HP guru bila akun belum punya.',
          },
          {
            heading: 'Bila guru tidak mengajar lagi',
            body: 'Ubah status guru menjadi Nonaktif lewat Ubah. Datanya tetap tersimpan, hanya tidak dianggap mengajar. Penugasan guru ke kelas dan mata pelajaran diatur di halaman Kelas.',
            warning:
              'Guru yang masih ditugaskan mengajar suatu mata pelajaran tidak bisa dihapus. Nonaktifkan saja, atau lepas dulu penugasannya di halaman Kelas.',
          },
        ],
        faq: [
          {
            q: 'Kenapa menu Akun login tidak ada di baris guru?',
            a: 'Menu itu hanya untuk Admin sekolah. Operator bisa mengubah data guru tetapi tidak bisa menghubungkan akun. Minta Admin sekolah melakukannya.',
          },
          {
            q: 'Nama anggota yang ingin saya tautkan tidak muncul di pilihan. Bagaimana?',
            a: 'Pilihan hanya memuat anggota aktif yang belum terhubung ke guru lain. Periksa di menu Anggota apakah akunnya aktif. Bila orang itu belum punya akun, pakai Undang lewat email.',
          },
          {
            q: 'Guru sudah menerima undangan tetapi kelasnya belum muncul. Kenapa?',
            a: 'Pastikan guru sudah ditugaskan di halaman Kelas (Guru pengampu) untuk mata pelajaran yang ia ajar. Akun yang terhubung hanya mengenali guru; kelasnya ditentukan dari penugasan.',
          },
          {
            q: 'Guru tidak bisa dihapus. Apa yang harus saya lakukan?',
            a: 'Berarti guru itu masih ditugaskan mengajar. Buka halaman Kelas, lepas penugasannya pada menu Guru pengampu, lalu hapus. Atau cukup ubah statusnya menjadi Nonaktif.',
          },
        ],
      },
      en: {
        title: 'Managing teachers and teacher login accounts',
        summary:
          'Add teachers, bring in many teachers from Excel, and connect a login account so teachers see their own classes.',
        forWho:
          'School admins and administration staff for teacher records; only a School admin can connect a login account.',
        sections: [
          {
            heading: 'Adding a new teacher',
            body: 'A teacher record has a name, an NIP, and a status of Active or Inactive. The NIP can stay empty, but if filled it must not match another teacher. The NUPTK (16 digits) is optional too and never blocks saving, so honorary teachers without one can still be saved; if filled it must not match another teacher, and it is not counted as missing data. The other details can be added later: NIK (16 digits, unique within the school), phone/WhatsApp, email, gender, birth place and date, address, religion, and last education.',
            steps: [
              'Open the Teachers menu in the School data group.',
              'Click Add a teacher.',
              'Fill in the name, NIP, and status, then the personal details if you have them.',
              'Save. To change it later, click the teacher row.',
            ],
            tip: 'Use the search box (name or NIP), the status filter, and the No NIK yet filter to find a teacher quickly. The Data completeness badge shows Complete data or NIK not filled in. The full NIK is visible only to users who can manage teacher records; everyone else sees just the last four digits. The list can also be exported to Excel.',
            href: '/teachers',
          },
          {
            heading: 'Bringing in many teachers from Excel',
            body: 'The template has the columns Nama (name), NIP, and Status (Aktif or Nonaktif; empty counts as Aktif), plus NIK, HP, Email, JK, Tempat Lahir, Tanggal Lahir, Alamat, Agama, and Pendidikan. Only the name is required, and one file holds at most 1000 rows.',
            steps: [
              'Click Import from Excel on the Teachers page, then download the template.',
              'Fill it in from row 2 without changing the column titles, then upload the file.',
              'Check the preview, then click import.',
            ],
            warning:
              'New teachers are saved only when every row is correct. One wrong row holds everything back.',
            href: '/teachers/import',
          },
          {
            heading: 'Connecting a teacher to a login account',
            body: 'Once connected, the system knows which teacher is signed in, so attendance and grades are limited to the classes and subjects that teacher teaches. The Login account menu appears only for a School admin.',
            steps: [
              'Click the teacher row menu, then choose Login account.',
              'If the teacher already has an account at this school, choose Link an existing account, pick the name under School member, then click Link.',
              'If not, choose Invite by email, check the Teacher email (prefilled from the teacher record when it has one), then click Send invitation. The teacher gets a link valid for 7 days with the Teacher role, and the account connects automatically once the invitation is accepted.',
              'To disconnect, open Login account again and click Unlink. The teacher record stays.',
            ],
            tip: 'One account can be connected to only one teacher. If a name is missing from the choices, that account may already be connected or inactive. Once connected, the teacher can also sign in and recover the password with their NIK, as long as exactly one account matches; the WhatsApp recovery code goes to the account phone, or to the teacher phone if the account has none.',
          },
          {
            heading: 'When a teacher no longer teaches',
            body: 'Change the teacher status to Inactive with Edit. The record is kept, but the teacher is no longer counted as teaching. Assigning teachers to classes and subjects is done on the Classes page.',
            warning:
              'A teacher who is still assigned to teach a subject cannot be deleted. Just deactivate them, or remove the assignment first on the Classes page.',
          },
        ],
        faq: [
          {
            q: 'Why is there no Login account menu on the teacher row?',
            a: 'That menu is only for a School admin. An Operator can edit teacher records but cannot connect accounts. Ask a School admin to do it.',
          },
          {
            q: 'The member I want to link is not in the choices. What now?',
            a: 'The choices only list active members who are not connected to another teacher. Check in the Members menu whether the account is active. If the person has no account yet, use Invite by email.',
          },
          {
            q: 'The teacher accepted the invitation but their classes do not show up. Why?',
            a: 'Make sure the teacher is assigned on the Classes page (Assigned teachers) for the subjects they teach. A connected account only identifies the teacher; the classes come from the assignments.',
          },
          {
            q: 'A teacher cannot be deleted. What should I do?',
            a: 'It means the teacher is still assigned to teach. Open the Classes page, remove the assignment under Assigned teachers, then delete. Or simply change the status to Inactive.',
          },
        ],
      },
      su: {
        title: 'Ngatur data guru jeung akun asup guru',
        summary:
          'Tambihan guru, asupkeun loba guru tina Excel, sarta sambungkeun akun asup sangkan guru ningali kelasna sorangan.',
        forWho:
          'Admin sakola jeung operator TU pikeun data guru; nyambungkeun akun asup ngan bisa dilakukeun ku Admin sakola.',
        sections: [
          {
            heading: 'Nambihan guru anyar',
            body: 'Data guru diwangun ku ngaran, NIP, jeung status Aktip atawa Nonaktip. NIP meunang kosong, tapi lamun dieusian teu meunang sarua jeung guru séjén. NUPTK (16 angka) oge opsional sarta tara nyegah nyimpen, jadi guru honorer nu acan boga NUPTK tetep bisa disimpen; lamun dieusian teu meunang sarua jeung guru séjén, sarta teu diitung data nu kurang. Data diri séjén meunang nyusul: NIK (16 angka, teu meunang sarua jeung nu séjén dina sakola nu sarua), HP/WhatsApp, surélék, jenis kelamin, tempat jeung tanggal lahir, alamat, agama, jeung atikan pamungkas.',
            steps: [
              'Buka menu Guru dina kelompok Data sakola.',
              'Klik Tambih guru.',
              'Eusian ngaran, NIP, jeung status, tuluy data diri lamun aya.',
              'Simpen. Pikeun ngarobahna engké, klik baris guru.',
            ],
            tip: 'Anggo kotak pamaluruhan (ngaran atawa NIP), saringan status, jeung saringan Acan boga NIK pikeun manggihan guru gancang. Lencana Kalengkapan data nuduhkeun Data lengkep atawa NIK acan diisi. NIK lengkep ngan katingali ku pamaké nu meunang ngatur data guru; nu séjén ngan ningali opat angka pamungkas. Daptar ogé bisa diékspor ka Excel.',
            href: '/teachers',
          },
          {
            heading: 'Ngasupkeun loba guru tina Excel',
            body: 'Templat ngandung kolom Nama, NIP, jeung Status (Aktif atawa Nonaktif; kosong dianggap Aktif), ditambah NIK, HP, Email, JK, Tempat Lahir, Tanggal Lahir, Alamat, Agama, jeung Pendidikan. Ngan Nama nu wajib, sarta hiji berkas pangpangna 1000 baris.',
            steps: [
              'Klik Impor Excel dina kaca Guru, tuluy unduh templat.',
              'Eusian ti baris 2 tanpa ngarobah judul kolom, tuluy unggah berkas.',
              'Pariksa pratinjau, tuluy klik impor.',
            ],
            warning:
              'Guru anyar disimpen ngan lamun sakabéh baris bener. Hiji baris nu lepat nahan sakabéhna.',
            href: '/teachers/import',
          },
          {
            heading: 'Nyambungkeun guru jeung akun asup',
            body: 'Sanggeus nyambung, sistem apal guru mana nu keur asup, jadi absénsi jeung nilai dibatesan kana kelas jeung mata pelajaran nu diajarna. Menu Akun asup ngan némbongan pikeun Admin sakola.',
            steps: [
              'Klik menu baris guru, tuluy pilih Akun asup.',
              'Lamun guru geus boga akun di sakola ieu, pilih Tautkeun akun nu aya, pilih ngaranna dina Anggota sakola, tuluy klik Tautkeun.',
              'Lamun acan, pilih Uleman ku surélék, pariksa Surélék guru (otomatis dieusian tina surélék dina data guru upami aya), tuluy klik Kirim uleman. Guru narima tumbu nu lumaku 7 poé kalayan peran Guru, sarta akunna otomatis nyambung sanggeus uleman ditarima.',
              'Pikeun megatkeun sambungan, buka deui Akun asup tuluy klik Pupus tautan. Data guru tetep aya.',
            ],
            tip: 'Hiji akun ngan bisa disambungkeun ka hiji guru. Lamun ngaran teu aya dina pilihan, akun éta bisa jadi geus nyambung atawa teu aktip. Sanggeus nyambung, guru ogé bisa asup jeung mulihkeun kecap sandi maké NIK-na, lamun persis hiji akun nu cocog; kode pamulihan WhatsApp dikirim ka HP akun, atawa ka HP guru lamun akun acan boga.',
          },
          {
            heading: 'Lamun guru geus teu ngajar deui',
            body: 'Robah status guru jadi Nonaktip lewat Robah. Datana tetep disimpen, ngan teu dianggap ngajar. Panugasan guru kana kelas jeung mata pelajaran diatur dina kaca Kelas.',
            warning:
              'Guru nu masih ditugaskeun ngajar hiji mata pelajaran teu bisa dipupus. Nonaktipkeun waé, atawa lepas heula panugasanana dina kaca Kelas.',
          },
        ],
        faq: [
          {
            q: 'Naha menu Akun asup teu aya dina baris guru?',
            a: 'Menu éta ngan pikeun Admin sakola. Operator bisa ngarobah data guru tapi teu bisa nyambungkeun akun. Menta Admin sakola nyieunna.',
          },
          {
            q: 'Ngaran anggota nu rék ditautkeun teu aya dina pilihan. Kumaha?',
            a: 'Pilihan ngan ngandung anggota aktip nu acan nyambung ka guru séjén. Pariksa dina menu Anggota naha akunna aktip. Lamun jalmana acan boga akun, anggo Uleman ku surélék.',
          },
          {
            q: 'Guru geus narima uleman tapi kelasna acan kaciri. Naha?',
            a: 'Pastikeun guru geus ditugaskeun dina kaca Kelas (Guru pangampu) pikeun mata pelajaran nu diajarna. Akun nu nyambung ngan ngaweruhkeun guru; kelasna ditangtukeun ku panugasan.',
          },
          {
            q: 'Guru teu bisa dipupus. Naon nu kudu dilakukeun?',
            a: 'Hartina guru éta masih ditugaskeun ngajar. Buka kaca Kelas, lepas panugasanana dina Guru pangampu, tuluy pupus. Atawa cekap robah statusna jadi Nonaktip.',
          },
        ],
      },
    },
  },
  {
    slug: 'classes-years',
    icon: 'school',
    tone: 'emerald',
    group: 'master',
    text: {
      id: {
        title: 'Menyusun tahun ajaran, kelas, mata pelajaran, dan kalender',
        summary:
          'Siapkan tahun ajaran dan semester, buat kelas, tetapkan guru pengampu, dan isi kalender libur dan ujian.',
        forWho:
          'Admin sekolah, operator TU, dan staf Kurikulum yang menyiapkan struktur akademik setiap tahun ajaran.',
        sections: [
          {
            heading: 'Membuat tahun ajaran dan semester',
            body: 'Hanya satu tahun ajaran yang aktif pada satu waktu, dan itulah yang menentukan daftar kelas dan tempat murid berada. Tahun ajaran pertama otomatis aktif.',
            steps: [
              'Buka menu Tahun ajaran, lalu klik Buat tahun ajaran.',
              'Isi nama yang belum pernah dipakai (misalnya 2026/2027) serta tanggal mulai dan selesai, lalu simpan.',
              'Buka bagian Semester pada tahun itu, lalu klik Buat Ganjil dan Genap atau Tambah semester.',
              'Klik Jadikan aktif pada tahun ajaran atau semester yang sedang berjalan.',
            ],
            warning:
              'Mengganti tahun ajaran aktif mengubah kelas yang tampil di seluruh aplikasi, dan penempatan murid mengikutinya. Lakukan hanya saat tahun ajaran baru benar-benar dimulai.',
            href: '/academic-years',
          },
          {
            heading: 'Membuat kelas baru',
            body: 'Kelas dibuat untuk satu tahun ajaran, dan namanya tidak boleh sama dengan kelas lain di tahun itu. Jurusan boleh dikosongkan; gunakan hanya untuk sekolah yang punya jurusan atau peminatan. Di tombol Jurusan, tiap jurusan bisa diberi lama studi (3 atau 4 tahun, misalnya SMK) dan tingkat akhir; tingkat akhir inilah yang dianggap kelas akhir saat kenaikan kelas.',
            steps: [
              'Buka menu Kelas, lalu pilih Tahun ajaran.',
              'Klik Tambah kelas.',
              'Isi nama dan tingkat (misalnya 7, X, atau Kelas 1), lalu pilih Jurusan dan Wali kelas bila ada.',
              'Simpan, lalu tempatkan murid ke kelas lewat menu Murid.',
            ],
            warning: 'Kelas tidak bisa dihapus selama masih ada murid atau guru pengampu di dalamnya.',
            href: '/classes',
          },
          {
            heading: 'Menetapkan guru pengampu per mata pelajaran',
            body: 'Guru pengampu menentukan siapa yang mengajar suatu mata pelajaran di suatu kelas. Satu mata pelajaran di satu kelas hanya punya satu guru. Penetapan ini dibutuhkan sebelum menyusun jadwal.',
            steps: [
              'Di menu Kelas, klik menu baris kelas lalu pilih Guru pengampu.',
              'Pilih Mata pelajaran dan Guru, lalu klik Tetapkan.',
              'Klik Lepas bila ingin mengganti guru, lalu tetapkan guru yang baru.',
            ],
          },
          {
            heading: 'Menambah mata pelajaran',
            body: 'Setiap mata pelajaran punya kode dan nama, dan kode tidak boleh sama dengan yang lain di sekolah. Anda bisa menambahnya satu per satu, atau menyalin dari bank kurikulum lewat menu Kurikulum. Mata pelajaran yang kodenya sudah ada akan dilewati, dan hasil salinan bebas diubah.',
            tip: 'Mulailah dari bank kurikulum (menu Kurikulum) lalu sesuaikan namanya. Cara ini lebih cepat daripada mengetik satu per satu.',
            href: '/subjects',
          },
          {
            heading: 'Mengisi kalender akademik',
            body: 'Kalender menyimpan acara per tahun ajaran dengan empat jenis: Libur, Jeda, Ujian, dan Kegiatan. Libur dan jeda mengurangi hari belajar efektif, sedangkan ujian dan kegiatan hanya penanda.',
            steps: [
              'Buka menu Kalender, lalu pilih tahun ajaran.',
              'Pilih hari belajar per pekan: 5 hari atau 6 hari.',
              'Klik Tambah acara, lalu isi jenis, judul, serta tanggal mulai dan selesai.',
              'Buka Tampilan tahunan dan PDF, lalu klik Unduh PDF bila ingin mencetak.',
            ],
            tip: 'Libur dan jeda berlaku untuk seluruh sekolah. Ujian dan kegiatan bisa untuk seluruh sekolah atau satu kelas saja.',
            href: '/calendar',
          },
        ],
        faq: [
          {
            q: 'Kenapa kelas tidak muncul di daftar?',
            a: 'Periksa Tahun ajaran yang dipilih di bagian atas menu Kelas. Kelas dibuat per tahun ajaran, jadi kelas tahun lalu tidak tampil di tahun yang baru. Buat kelas untuk tahun ajaran yang sedang dipilih.',
          },
          {
            q: 'Saya tidak bisa menghapus kelas. Kenapa?',
            a: 'Kelas yang masih punya murid atau guru pengampu tidak bisa dihapus. Pindahkan muridnya lewat menu Murid, lepas guru pengampunya, lalu hapus.',
          },
          {
            q: 'Nama tahun ajaran atau kode mata pelajaran ditolak. Bagaimana?',
            a: 'Nama tahun ajaran dan kode mata pelajaran harus berbeda dari yang sudah ada. Cari dulu di daftar. Kalau sudah ada, pakai yang itu atau beri nama atau kode lain.',
          },
          {
            q: 'Pilihan mata pelajaran di jadwal kosong. Apa yang kurang?',
            a: 'Jadwal hanya menampilkan mata pelajaran yang sudah punya guru pengampu di kelas itu. Buka menu Kelas, pilih Guru pengampu pada kelasnya, dan tetapkan gurunya.',
          },
        ],
      },
      en: {
        title: 'Setting up academic years, classes, subjects, and the calendar',
        summary:
          'Prepare the academic year and semesters, create classes, assign teachers, and fill in the holiday and exam calendar.',
        forWho:
          'School admins, administration staff, and Curriculum staff who prepare the academic structure each year.',
        sections: [
          {
            heading: 'Creating an academic year and semesters',
            body: 'Only one academic year is active at a time, and it decides the class list and where students are placed. The first academic year becomes active automatically.',
            steps: [
              'Open the Academic years menu, then click Create academic year.',
              'Enter a name not used before (for example 2026/2027) plus start and end dates, then save.',
              'Open the Semester section of that year, then click Create Odd and Even or Add semester.',
              'Click Make active on the academic year or semester that is currently running.',
            ],
            warning:
              'Changing the active academic year changes the classes shown across the app, and student placement follows it. Do it only when the new academic year really starts.',
            href: '/academic-years',
          },
          {
            heading: 'Creating a new class',
            body: 'A class belongs to one academic year, and its name must not match another class in that year. The program can stay empty; use it only for schools with majors or specialisations. Under the Programs button, each program can be given a length of study (3 or 4 years, for example for vocational schools) and a final level; that final level is the one treated as the final class during promotion.',
            steps: [
              'Open the Classes menu, then pick the Academic year.',
              'Click Add a class.',
              'Fill in the name and level (for example 7, X, or Class 1), then pick a Program and Homeroom teacher if any.',
              'Save, then place students into the class through the Students menu.',
            ],
            warning: 'A class cannot be deleted while it still has students or assigned teachers.',
            href: '/classes',
          },
          {
            heading: 'Assigning teachers per subject',
            body: 'Assigned teachers decide who teaches a subject in a class. One subject in one class has only one teacher. This is needed before you build the timetable.',
            steps: [
              'In the Classes menu, click the class row menu and choose Assigned teachers.',
              'Pick the Subject and the Teacher, then click Assign.',
              'Click Remove if you want to change the teacher, then assign the new one.',
            ],
          },
          {
            heading: 'Adding subjects',
            body: 'Each subject has a code and a name, and the code must not match another one in the school. You can add them one by one or copy from the curriculum bank through the Curriculum menu. Subjects whose code already exists are skipped, and copied subjects can be freely edited.',
            tip: 'Start from the curriculum bank (Curriculum menu) and then adjust the names. It is faster than typing them one by one.',
            href: '/subjects',
          },
          {
            heading: 'Filling in the academic calendar',
            body: 'The calendar stores events per academic year in four types: Holiday, Break, Exam, and Activity. Holidays and breaks reduce the effective school days, while exams and activities are only markers.',
            steps: [
              'Open the Calendar menu, then pick the academic year.',
              'Choose the school days per week: 5 days or 6 days.',
              'Click Add an event, then fill in the type, title, and start and end dates.',
              'Open Yearly view and PDF, then click Download PDF if you want to print.',
            ],
            tip: 'Holidays and breaks apply to the whole school. Exams and activities can be for the whole school or for one class only.',
            href: '/calendar',
          },
        ],
        faq: [
          {
            q: 'Why does the class not appear in the list?',
            a: 'Check the Academic year selected at the top of the Classes menu. Classes belong to an academic year, so last year classes do not show in the new year. Create the class for the academic year you have selected.',
          },
          {
            q: 'I cannot delete a class. Why?',
            a: 'A class that still has students or assigned teachers cannot be deleted. Move the students through the Students menu, remove the assigned teachers, then delete.',
          },
          {
            q: 'An academic year name or subject code is rejected. What now?',
            a: 'The academic year name and the subject code must differ from existing ones. Look in the list first. If it already exists, use that one or choose another name or code.',
          },
          {
            q: 'The subject choices in the timetable are empty. What is missing?',
            a: 'The timetable only shows subjects that already have an assigned teacher in that class. Open the Classes menu, choose Assigned teachers on the class, and assign the teacher.',
          },
        ],
      },
      su: {
        title: 'Nyusun taun pangajaran, kelas, mata pelajaran, jeung kalénder',
        summary:
          'Siapkeun taun pangajaran jeung semester, jieun kelas, tetepkeun guru pangampu, sarta eusian kalénder libur jeung ujian.',
        forWho:
          'Admin sakola, operator TU, jeung staf Kurikulum nu nyiapkeun struktur akadémik unggal taun pangajaran.',
        sections: [
          {
            heading: 'Nyieun taun pangajaran jeung semester',
            body: 'Ngan hiji taun pangajaran nu aktip dina hiji waktu, sarta éta nu nangtukeun daptar kelas jeung tempat murid. Taun pangajaran kahiji otomatis aktip.',
            steps: [
              'Buka menu Taun pangajaran, tuluy klik Jieun taun pangajaran.',
              'Eusian ngaran nu acan kungsi dipaké (upamana 2026/2027) sarta tanggal mimiti jeung réngsé, tuluy simpen.',
              'Buka bagian Semester dina taun éta, tuluy klik Jieun Ganjil jeung Genep atawa Tambih semester.',
              'Klik Jadikeun aktip dina taun pangajaran atawa semester nu keur jalan.',
            ],
            warning:
              'Ngaganti taun pangajaran aktip ngarobah kelas nu kaciri di sakabéh aplikasi, sarta panempatan murid nuturkeunana. Laksanakeun ngan waktu taun pangajaran anyar enya-enya dimimitian.',
            href: '/academic-years',
          },
          {
            heading: 'Nyieun kelas anyar',
            body: 'Kelas dijieun pikeun hiji taun pangajaran, sarta ngaranna teu meunang sarua jeung kelas séjén dina taun éta. Jurusan meunang kosong; anggo ngan pikeun sakola nu boga jurusan atawa peminatan. Dina tombol Jurusan, unggal jurusan bisa dibéré lilana diajar (3 atawa 4 taun, upamana SMK) jeung tingkat ahir; tingkat ahir éta nu dianggap kelas ahir nalika kanaékan kelas.',
            steps: [
              'Buka menu Kelas, tuluy pilih Taun pangajaran.',
              'Klik Tambih kelas.',
              'Eusian ngaran jeung tingkat (upamana 7, X, atawa Kelas 1), tuluy pilih Jurusan jeung Wali kelas lamun aya.',
              'Simpen, tuluy tempatkeun murid kana kelas lewat menu Murid.',
            ],
            warning: 'Kelas teu bisa dipupus salila masih aya murid atawa guru pangampu di jerona.',
            href: '/classes',
          },
          {
            heading: 'Netepkeun guru pangampu per mata pelajaran',
            body: 'Guru pangampu nangtukeun saha nu ngajar hiji mata pelajaran dina hiji kelas. Hiji mata pelajaran dina hiji kelas ngan boga hiji guru. Ieu diperlukeun saméméh nyusun jadwal.',
            steps: [
              'Dina menu Kelas, klik menu baris kelas tuluy pilih Guru pangampu.',
              'Pilih Mata pelajaran jeung Guru, tuluy klik Tetepkeun.',
              'Klik Lepas lamun rék ngaganti guru, tuluy tetepkeun guru nu anyar.',
            ],
          },
          {
            heading: 'Nambihan mata pelajaran',
            body: 'Unggal mata pelajaran boga kode jeung ngaran, sarta kode teu meunang sarua jeung nu séjén di sakola. Anjeun bisa nambihanana hiji-hiji, atawa nyalin tina bank kurikulum lewat menu Kurikulum. Mata pelajaran nu kodena geus aya dilangkungan, sarta hasil salinan bébas dirobah.',
            tip: 'Mimitian tina bank kurikulum (menu Kurikulum) tuluy saluyukeun ngaranna. Leuwih gancang tibatan ngetik hiji-hiji.',
            href: '/subjects',
          },
          {
            heading: 'Ngeusian kalénder akadémik',
            body: 'Kalénder nyimpen acara per taun pangajaran dina opat jinis: Libur, Jeda, Ujian, jeung Kagiatan. Libur jeung jeda ngurangan poé diajar éféktif, sedengkeun ujian jeung kagiatan ngan jadi tanda.',
            steps: [
              'Buka menu Kalénder, tuluy pilih taun pangajaran.',
              'Pilih poé diajar per minggu: 5 poé atawa 6 poé.',
              'Klik Tambih acara, tuluy eusian jinis, judul, sarta tanggal mimiti jeung réngsé.',
              'Buka Témbongan taunan jeung PDF, tuluy klik Unduh PDF lamun rék dicitak.',
            ],
            tip: 'Libur jeung jeda lumaku pikeun sakabéh sakola. Ujian jeung kagiatan bisa pikeun sakabéh sakola atawa hiji kelas waé.',
            href: '/calendar',
          },
        ],
        faq: [
          {
            q: 'Naha kelas teu kaciri dina daptar?',
            a: 'Pariksa Taun pangajaran nu dipilih di luhur menu Kelas. Kelas dijieun per taun pangajaran, jadi kelas taun kamari teu kaciri dina taun anyar. Jieun kelas pikeun taun pangajaran nu keur dipilih.',
          },
          {
            q: 'Kuring teu bisa mupus kelas. Naha?',
            a: 'Kelas nu masih boga murid atawa guru pangampu teu bisa dipupus. Pindahkeun muridna lewat menu Murid, lepas guru pangampuna, tuluy pupus.',
          },
          {
            q: 'Ngaran taun pangajaran atawa kode mata pelajaran ditolak. Kumaha?',
            a: 'Ngaran taun pangajaran jeung kode mata pelajaran kudu béda ti nu geus aya. Teangan heula dina daptar. Lamun geus aya, anggo nu éta atawa pilih ngaran atawa kode séjén.',
          },
          {
            q: 'Pilihan mata pelajaran dina jadwal kosong. Naon nu kurang?',
            a: 'Jadwal ngan nuduhkeun mata pelajaran nu geus boga guru pangampu di kelas éta. Buka menu Kelas, pilih Guru pangampu dina kelasna, tuluy tetepkeun gurunya.',
          },
        ],
      },
    },
  },
  {
    slug: 'curriculum',
    icon: 'book',
    tone: 'teal',
    group: 'master',
    text: {
      id: {
        title: 'Mengatur struktur kurikulum dan jam pelajaran',
        summary:
          'Ambil mata pelajaran dari bank kurikulum, isi jam pelajaran tiap mapel per tingkat, tentukan kurikulum yang dipakai tiap tingkat, dan bawa semuanya ke tahun ajaran baru.',
        forWho:
          'Kurikulum, Operator, dan Admin sekolah yang menyusun mata pelajaran dan jam pelajaran tiap tahun ajaran. Peran lain, termasuk guru, bisa melihat tetapi tidak bisa mengubah.',
        sections: [
          {
            heading: 'Sebelum mulai',
            body: 'Struktur kurikulum disimpan per tahun ajaran, jadi buat tahun ajarannya lebih dulu. Daftar tingkat sekolah (misalnya 7, 8, 9 atau X, XI, XII) juga harus sudah diisi di Pengaturan sekolah. Halaman Kurikulum punya tiga bagian: Struktur mapel, Versi kurikulum, dan Ambil dari bank.',
            href: '/academic-years',
          },
          {
            heading: 'Mengambil mata pelajaran dari bank kurikulum',
            body: 'Bank kurikulum berisi contoh daftar mata pelajaran untuk tiap kurikulum dan jenjang. Mata pelajaran yang diambil disalin ke daftar mapel sekolah dan bebas Anda ubah. Mapel yang sudah pernah diambil, atau yang kodenya sudah ada, dilewati. Bila bank mendapat mapel baru, kotak Pembaruan acuan menawarkan untuk mengambilnya tanpa menyentuh mapel yang sudah Anda ubah.',
            steps: [
              'Buka menu Kurikulum, lalu pilih bagian Ambil dari bank.',
              'Pilih Kurikulum dan Jenjang.',
              'Hilangkan centang pada mapel yang tidak dipakai, lalu klik Ambil mapel terpilih.',
            ],
            tip: 'Data bank hanyalah contoh awal. Periksa kembali dengan aturan terbaru sebelum dipakai.',
            href: '/curriculum',
          },
          {
            heading: 'Mengisi jam pelajaran tiap mapel',
            body: 'Di bagian Struktur mapel, pilih tahun ajaran, tingkat, dan jurusan bila ada. Isi jam pelajaran (JP) per minggu dan per tahun untuk tiap mapel; keduanya adalah JP intrakurikuler (pelajaran di kelas). JP kokurikuler per tahun diisi di kolom sendiri dan dijumlahkan terpisah. Kolom Minggu hanya muncul untuk mapel Praktik kerja lapangan (PKL). Pilihan Semua jurusan berlaku untuk semua jurusan di tingkat itu. Di atas tabel tampil jumlah JP per minggu, per tahun, dan kokurikuler. Menit per JP dan minggu efektif tiap tingkat bisa diisi di Pengaturan sekolah untuk menghitung jam efektif, tetapi boleh dikosongkan. Bila semua kolom satu mapel dikosongkan, mapel itu tidak punya alokasi di tingkat tersebut.',
            steps: [
              'Pilih Tahun ajaran, Tingkat, dan Jurusan.',
              'Isi JP per minggu dan JP per tahun pada mapel yang diperlukan. Isi dengan bilangan bulat 0 sampai 9999.',
              'Klik Simpan perubahan. Hanya baris yang Anda ubah yang disimpan.',
            ],
            tip: 'Anda bisa berpindah tingkat setelah menyimpan. Perubahan yang belum disimpan tidak terbawa saat berpindah tingkat, tahun, atau jurusan.',
            href: '/curriculum',
          },
          {
            heading: 'Menentukan kurikulum tiap tingkat',
            body: 'Di bagian Versi kurikulum, pilih kurikulum acuan yang dipakai tiap tingkat pada tahun ajaran terpilih, misalnya satu tingkat memakai Kurikulum Merdeka dan tingkat lain masih memakai kurikulum sebelumnya. Tanggal berlaku boleh diisi bila perlu. Memilih Belum ditentukan lalu menyimpan akan menghapus versi tingkat itu.',
            steps: [
              'Buka bagian Versi kurikulum dan pilih tahun ajaran.',
              'Pilih kurikulum pada tiap tingkat, lalu isi tanggal berlaku bila perlu.',
              'Klik Simpan versi.',
            ],
            href: '/curriculum',
          },
          {
            heading: 'Kelompok mapel dan muatan lokal',
            body: 'Tiap mata pelajaran bisa diberi kelompok (misalnya Pendidikan Agama, Umum, atau Kejuruan; daftarnya mengikuti jenjang sekolah Anda), jenis mapel (wajib, pilihan, muatan lokal, projek, atau praktik kerja lapangan), agama untuk mapel agama, diberi urutan tampil, dan dinonaktifkan bila tidak dipakai lagi. Kelompok lama yang sudah terpakai tetap tampil dengan keterangan data lama. Semua itu diatur di menu Mata pelajaran. Mapel nonaktif tidak muncul di tabel jam pelajaran kecuali sudah punya alokasi.',
            href: '/subjects',
          },
          {
            heading: 'Membawa struktur ke tahun ajaran baru',
            body: 'Saat menyalin tahun ajaran di menu Kenaikan kelas, pilihan Struktur kurikulum menyalin jam pelajaran dan versi kurikulum ke tahun tujuan. Yang sudah ada di tahun tujuan tidak ditimpa, jadi aman dijalankan ulang. Tanggal berlaku tidak ikut disalin karena tahun baru menentukannya sendiri.',
            tip: 'Pakai Pratinjau dulu untuk melihat berapa baris yang akan dibuat.',
            href: '/promotion',
          },
        ],
        faq: [
          {
            q: 'Menu Kurikulum tampil tetapi saya tidak bisa mengubah apa pun. Kenapa?',
            a: 'Mengubah jam pelajaran dan versi kurikulum hanya untuk peran yang mengelola kurikulum, seperti Kurikulum dan Admin sekolah. Peran lain bisa melihat saja. Minta admin sekolah mengatur peran Anda di menu Peran.',
          },
          {
            q: 'Daftar tingkat atau tahun ajaran kosong. Apa yang kurang?',
            a: 'Tahun ajaran dibuat di menu Tahun ajaran, dan daftar tingkat diisi di Pengaturan sekolah. Setelah keduanya ada, pilihannya muncul di halaman Kurikulum.',
          },
          {
            q: 'Mapel baru tidak muncul di tabel jam pelajaran. Kenapa?',
            a: 'Mapel yang dinonaktifkan disembunyikan. Aktifkan lagi di menu Mata pelajaran. Pastikan juga Anda memilih tahun ajaran dan tingkat yang benar.',
          },
          {
            q: 'Simpan ditolak dengan pesan tingkat tidak ada. Bagaimana?',
            a: 'Tingkat itu belum ada atau sudah dihapus dari daftar tingkat sekolah. Tambahkan lagi di Pengaturan sekolah, lalu muat ulang halaman.',
          },
        ],
      },
      en: {
        title: 'Setting up the curriculum structure and lesson periods',
        summary:
          'Pick subjects from the curriculum bank, fill in each subject’s lesson periods per level, choose the curriculum each level uses, and carry everything over to the new academic year.',
        forWho:
          'Curriculum staff, administration staff, and School admins who set up subjects and lesson periods every academic year. Other roles, including teachers, can view but not change.',
        sections: [
          {
            heading: 'Before you start',
            body: 'The curriculum structure is kept per academic year, so create the academic year first. The school level list (for example 7, 8, 9 or X, XI, XII) must also be filled in under School settings. The Curriculum page has three parts: Subject structure, Curriculum versions, and Pick from the bank.',
            href: '/academic-years',
          },
          {
            heading: 'Picking subjects from the curriculum bank',
            body: 'The curriculum bank holds sample subject lists for each curriculum and level. Subjects you pick are copied into the school’s subject list and can be edited freely. Subjects already taken, or whose code already exists, are skipped. When the bank gains new subjects, the Reference updates box offers to take them without touching subjects you have changed.',
            steps: [
              'Open the Curriculum menu, then choose the Pick from the bank part.',
              'Choose the Curriculum and the Level.',
              'Untick subjects you do not use, then click Add selected subjects.',
            ],
            tip: 'Bank data is only a starting sample. Check it against the latest regulations before using it.',
            href: '/curriculum',
          },
          {
            heading: 'Filling in lesson periods for each subject',
            body: 'In the Subject structure part, choose the academic year, the level, and the program if there is one. Fill in the lesson periods (JP) per week and per year for each subject; both are intracurricular periods (lessons in class). Yearly co-curricular periods go in their own column and are totalled separately. The Weeks column only appears for work-based internship subjects. The All programs choice applies to every program at that level. The totals per week, per year, and co-curricular show above the table. Minutes per period and effective weeks of each level can be filled in under School settings to work out effective hours, but they may be left empty. If every column of a subject is emptied, the subject has no allocation at that level.',
            steps: [
              'Choose the Academic year, Level, and Program.',
              'Fill in Periods per week and Periods per year for the subjects that need them. Use a whole number from 0 to 9999.',
              'Click Save changes. Only the rows you changed are saved.',
            ],
            tip: 'You can switch levels after saving. Unsaved changes are not carried over when you switch level, year, or program.',
            href: '/curriculum',
          },
          {
            heading: 'Choosing the curriculum for each level',
            body: 'In the Curriculum versions part, choose the reference curriculum each level uses in the selected academic year, for example one level on the Merdeka Curriculum while another still uses the earlier one. The effective date is optional. Choosing Not set and saving removes that level’s version.',
            steps: [
              'Open the Curriculum versions part and choose the academic year.',
              'Choose a curriculum for each level, then fill in the effective date if needed.',
              'Click Save versions.',
            ],
            href: '/curriculum',
          },
          {
            heading: 'Subject groups and local content',
            body: 'Each subject can be given a group (for example Religious Education, General, or Vocational; the list follows your school level), a subject type (compulsory, elective, local content, project, or work-based internship), a religion for religion subjects, a display order, and be made inactive when no longer used. Older groups that are already in use still show, marked as legacy. All of this is set in the Subjects menu. Inactive subjects do not appear in the lesson-period table unless they already have an allocation.',
            href: '/subjects',
          },
          {
            heading: 'Carrying the structure to a new academic year',
            body: 'When you copy an academic year in the Class promotion menu, the Curriculum structure option copies the lesson periods and curriculum versions to the target year. Anything already in the target year is not overwritten, so it is safe to run again. Effective dates are not copied because the new year sets its own.',
            tip: 'Use Preview first to see how many rows will be created.',
            href: '/promotion',
          },
        ],
        faq: [
          {
            q: 'The Curriculum menu shows but I cannot change anything. Why?',
            a: 'Changing lesson periods and curriculum versions is only for roles that manage the curriculum, such as Curriculum and School admin. Other roles can only view. Ask the school admin to set your role in the Roles menu.',
          },
          {
            q: 'The level list or academic year list is empty. What is missing?',
            a: 'Academic years are created in the Academic years menu, and the level list is filled in under School settings. Once both exist, the choices appear on the Curriculum page.',
          },
          {
            q: 'A new subject does not appear in the lesson-period table. Why?',
            a: 'Inactive subjects are hidden. Make the subject active again in the Subjects menu. Also check that you chose the right academic year and level.',
          },
          {
            q: 'Saving is refused with a message that the level does not exist. What now?',
            a: 'That level is not in the school level list yet, or it was removed. Add it again under School settings, then reload the page.',
          },
        ],
      },
      su: {
        title: 'Ngatur struktur kurikulum jeung jam pelajaran',
        summary:
          'Candak mata pelajaran tina bank kurikulum, eusian jam pelajaran unggal mapél per tingkat, tangtukeun kurikulum nu dipaké unggal tingkat, tuluy bawa sakabéhna ka taun ajaran anyar.',
        forWho:
          'Kurikulum, Operator, jeung Admin sakola nu nyusun mata pelajaran jeung jam pelajaran unggal taun ajaran. Peran séjén, kaasup guru, bisa ningali tapi teu bisa ngarobah.',
        sections: [
          {
            heading: 'Samemeh mimiti',
            body: 'Struktur kurikulum disimpen per taun ajaran, ku kituna jieun heula taun ajaranna. Daptar tingkat sakola (upamana 7, 8, 9 atawa X, XI, XII) ogé kudu geus kaeusi dina Setélan sakola. Kaca Kurikulum boga tilu bagian: Struktur mapél, Vérsi kurikulum, jeung Candak tina bank.',
            href: '/academic-years',
          },
          {
            heading: 'Nyandak mata pelajaran tina bank kurikulum',
            body: 'Bank kurikulum eusina conto daptar mata pelajaran pikeun unggal kurikulum jeung jenjang. Mata pelajaran nu dicandak disalin kana daptar mapél sakola jeung bébas dirobah. Mapél nu geus kungsi dicandak, atawa nu kodéna geus aya, dilaliwatan. Lamun bank meunang mapél anyar, kotak Pembaruan rujukan nawarkeun pikeun nyandakna tanpa noel mapél nu geus Anjeun robah.',
            steps: [
              'Buka menu Kurikulum, tuluy pilih bagian Candak tina bank.',
              'Pilih Kurikulum jeung Jenjang.',
              'Leungitkeun centang dina mapél nu teu dipaké, tuluy klik Candak mata pelajaran nu dipilih.',
            ],
            tip: 'Data bank téh ngan conto awal. Pariksa deui jeung aturan panganyarna samemeh dipaké.',
            href: '/curriculum',
          },
          {
            heading: 'Ngeusian jam pelajaran unggal mapél',
            body: 'Dina bagian Struktur mapél, pilih taun ajaran, tingkat, jeung jurusan lamun aya. Eusian jam pelajaran (JP) per minggu jeung per taun pikeun unggal mapél; duanana téh JP intrakurikuler (pelajaran di kelas). JP kokurikuler per taun diisi dina kolom sorangan jeung dijumlahkeun misah. Kolom Minggu ngan mucunghul pikeun mapél Praktik kerja lapangan (PKL). Pilihan Sadaya jurusan lumaku pikeun sakabéh jurusan di tingkat éta. Di luhur tabel mucunghul jumlah JP per minggu, per taun, jeung kokurikuler. Menit per JP jeung minggu éfektif unggal tingkat bisa diisi dina Setélan sakola pikeun ngitung jam éfektif, tapi meunang dikosongkeun. Lamun sakabéh kolom hiji mapél dikosongkeun, hartina mapél éta teu boga alokasi di tingkat éta.',
            steps: [
              'Pilih Taun ajaran, Tingkat, jeung Jurusan.',
              'Eusian JP per minggu jeung JP per taun dina mapél nu diperlukeun. Eusian wilangan bulat 0 nepi ka 9999.',
              'Klik Simpen parobahan. Ngan baris nu Anjeun robah nu kasimpen.',
            ],
            tip: 'Anjeun bisa pindah tingkat sanggeus nyimpen. Parobahan nu acan kasimpen teu kabawa upami pindah tingkat, taun, atawa jurusan.',
            href: '/curriculum',
          },
          {
            heading: 'Nangtukeun kurikulum unggal tingkat',
            body: 'Dina bagian Vérsi kurikulum, pilih kurikulum rujukan nu dipaké unggal tingkat dina taun ajaran nu dipilih, upamana hiji tingkat maké Kurikulum Merdéka sedengkeun tingkat séjén masih maké kurikulum saméméhna. Tanggal lumaku meunang diisi lamun perlu. Milih Acan ditangtukeun tuluy nyimpen bakal ngahapus vérsi tingkat éta.',
            steps: [
              'Buka bagian Vérsi kurikulum jeung pilih taun ajaran.',
              'Pilih kurikulum dina unggal tingkat, tuluy eusian tanggal lumaku lamun perlu.',
              'Klik Simpen vérsi.',
            ],
            href: '/curriculum',
          },
          {
            heading: 'Golongan mapél jeung muatan lokal',
            body: 'Unggal mata pelajaran bisa dibéré golongan (upamana Atikan Agama, Umum, atawa Kajuruan; daptarna nuturkeun jenjang sakola), jenis mapél (wajib, pilihan, muatan lokal, proyék, atawa praktik kerja lapangan), agama pikeun mapél agama, dibéré urutan tampil, jeung dinonaktipkeun lamun geus teu dipaké. Golongan heubeul nu geus kapaké tetep mucunghul kalayan katerangan data heubeul. Sakabéhna diatur dina menu Mata pelajaran. Mapél nu teu aktif teu mucunghul dina tabel jam pelajaran iwal geus boga alokasi.',
            href: '/subjects',
          },
          {
            heading: 'Mawa struktur ka taun ajaran anyar',
            body: 'Waktu nyalin taun ajaran dina menu Kenaikan kelas, pilihan Struktur kurikulum nyalin jam pelajaran jeung vérsi kurikulum ka taun tujuan. Nu geus aya di taun tujuan teu ditimpa, jadi aman dijalankeun deui. Tanggal lumaku teu milu disalin sabab taun anyar nangtukeun sorangan.',
            tip: 'Pake Pratinjau heula pikeun nempo sabaraha baris nu bakal dijieun.',
            href: '/promotion',
          },
        ],
        faq: [
          {
            q: 'Menu Kurikulum mucunghul tapi kuring teu bisa ngarobah nanaon. Naha?',
            a: 'Ngarobah jam pelajaran jeung vérsi kurikulum ngan pikeun peran nu ngokolakeun kurikulum, saperti Kurikulum jeung Admin sakola. Peran séjén ngan bisa ningali. Mentaan admin sakola pikeun ngatur peran Anjeun dina menu Peran.',
          },
          {
            q: 'Daptar tingkat atawa taun ajaran kosong. Naon nu kurang?',
            a: 'Taun ajaran dijieun dina menu Taun ajaran, jeung daptar tingkat diisi dina Setélan sakola. Sanggeus duanana aya, pilihanana mucunghul di kaca Kurikulum.',
          },
          {
            q: 'Mapél anyar teu mucunghul dina tabel jam pelajaran. Naha?',
            a: 'Mapél nu dinonaktipkeun disumputkeun. Aktipkeun deui dina menu Mata pelajaran. Pastikeun ogé Anjeun milih taun ajaran jeung tingkat nu bener.',
          },
          {
            q: 'Nyimpen ditolak jeung pesen yén tingkat teu aya. Kumaha?',
            a: 'Tingkat éta acan aya atawa geus dihapus tina daptar tingkat sakola. Tambihkeun deui dina Setélan sakola, tuluy muat deui kaca.',
          },
        ],
      },
    },
  },
  {
    slug: 'school-settings',
    icon: 'settings',
    tone: 'slate',
    group: 'master',
    text: {
      id: {
        title: 'Mengatur pengaturan dasar sekolah',
        summary:
          'Atur zona waktu, hari belajar, nama semester, jam pelajaran awal, dan daftar tingkat kelas untuk satu unit sekolah.',
        forWho: 'Admin sekolah dan Operator, biasanya sekali saat sekolah mulai memakai aplikasi.',
        sections: [
          {
            heading: 'Jenjang unit',
            body: 'Satu unit sekolah punya satu jenjang (SD, MI, SMP, MTs, SMA, MA, SMK, atau MAK). Jenjang dipilih saat unit didaftarkan dan menentukan tingkat kelas bawaan beserta fasenya, serta fitur yang tampil (PKL hanya untuk jenjang kejuruan). Lembaga yang punya beberapa jenjang mendaftarkannya sebagai unit terpisah, masing-masing beralamat sendiri.',
            tip: 'Jenjang tampil di bagian Identitas pada Pengaturan sekolah. Sekolah lama yang belum punya jenjang dapat diisi oleh admin platform lewat tiket Laporan.',
            warning:
              'Jenjang tidak bisa diganti sendiri. Admin platform hanya bisa menggantinya selama unit belum punya tahun ajaran.',
            href: '/school-settings',
          },
          {
            heading: 'Memilih zona waktu',
            body: 'Zona waktu menjadi acuan tanggal dan jam di seluruh aplikasi: absensi, tagihan, pesan, dan pendaftaran murid baru (SPMB).',
            steps: [
              'Buka menu Pengaturan sekolah.',
              'Pilih zona waktu. Jam saat ini di zona itu ditampilkan sebagai pembanding.',
              'Klik Simpan.',
            ],
            warning:
              'Mengubah zona waktu tidak mengubah data lama, hanya cara hari dan jam dihitung mulai saat itu. Jangan diubah di tengah hari bila absensi sedang berjalan.',
            href: '/school-settings',
          },
          {
            heading: 'Menentukan hari belajar dan nama semester',
            body: 'Hari belajar (Senin sampai Minggu, minimal satu hari) dipakai oleh jadwal pelajaran dan kalender akademik. Nama semester (1 sampai 4) dipakai saat Anda membuat semester otomatis di menu Tahun ajaran. Nama tidak boleh kosong atau kembar.',
            tip: 'Semester yang sudah telanjur dibuat tidak ikut berubah. Atur nama semester sebelum membuat semester.',
          },
          {
            heading: 'Menyiapkan jam pelajaran awal',
            body: 'Isi jam mulai pelajaran pertama dan lama tiap jam pelajaran (10 sampai 180 menit). Isian ini hanya menjadi nilai awal saat Anda membuat jam pelajaran otomatis di menu Jadwal pelajaran. Jam pelajaran yang sudah ada tidak berubah.',
          },
          {
            heading: 'Menyusun daftar tingkat kelas',
            body: 'Daftar tingkat (misalnya 7, 8, 9 atau X, XI, XII) dipakai di kelas, tarif SPP, dan periode pendaftaran supaya penulisannya seragam. Selama daftar masih kosong, tingkat di tempat-tempat itu boleh diketik bebas.',
            steps: [
              'Bila daftar masih kosong, pilih jenjang (SD/MI, SMP/MTs, SMA/MA, atau SMK) lalu klik Isi bawaan.',
              'Atau klik Tambah tingkat, lalu isi kode, nama tampilan, dan urutan.',
              'Gunakan Ubah untuk mengganti nama tampilan atau urutan.',
            ],
            warning:
              'Kode tingkat tidak bisa diubah setelah dibuat, dan tingkat yang masih dipakai kelas, tarif, atau periode pendaftaran tidak bisa dihapus.',
          },
          {
            heading: 'Memilih mode rapor per tingkat',
            body: 'Setiap tingkat punya Mode rapor: Angka (nilai, predikat, dan deskripsi) atau Deskriptif (hanya deskripsi, tanpa angka). Layar menyarankan Deskriptif untuk tingkat yang berada di Fase A, tetapi pilihan baru berlaku setelah Anda menekan Pakai saran dan menyimpan. Pada mode deskriptif, angka tetap tersimpan di sekolah tetapi tidak ditampilkan di rapor, dan portal orang tua tidak memuatnya.',
            steps: ['Klik Ubah pada tingkat yang dimaksud.', 'Pilih Mode rapor.', 'Simpan.'],
            warning: 'Mengganti mode tidak mengubah rapor yang sudah final.',
          },
        ],
        faq: [
          {
            q: 'Kenapa menu Pengaturan sekolah tidak ada di menu saya?',
            a: 'Menu ini hanya muncul untuk Admin sekolah dan Operator. Minta Admin sekolah mengubah peran Anda di menu Anggota bila memang perlu.',
          },
          {
            q: 'Apakah pengaturan ini berlaku untuk semua unit sekolah di lembaga kami?',
            a: 'Tidak. Pengaturan berlaku per unit sekolah. Pindah ke unit yang ingin diatur, lalu isi pengaturannya di sana.',
          },
          {
            q: 'Saya sudah mengganti nama semester tetapi semester lama tidak berubah. Kenapa?',
            a: 'Nama baru hanya dipakai saat semester dibuat otomatis berikutnya. Semester yang sudah ada tidak ikut berubah dan perlu diperbaiki di menu Tahun ajaran.',
          },
        ],
      },
      en: {
        title: 'Setting up the basic school settings',
        summary:
          'Set the time zone, school days, semester names, starting lesson period, and the list of class levels for one school unit.',
        forWho: 'School admins and Operators, usually once when the school starts using the app.',
        sections: [
          {
            heading: 'School unit level',
            body: 'Each school unit has exactly one school level (SD, MI, SMP, MTs, SMA, MA, SMK, or MAK). It is chosen when the unit is registered and decides the default grade levels and their phases, and which features appear (internship (PKL) is only for vocational levels). An institution with several levels registers them as separate units, each with its own address.',
            tip: 'The level shows in the Identity section of School settings. An older school without a level can be set by a platform admin through a Report ticket.',
            warning:
              'You cannot change the level yourself. A platform admin can only change it while the unit has no academic year.',
            href: '/school-settings',
          },
          {
            heading: 'Choosing the time zone',
            body: 'The time zone is the reference for dates and times across the app: attendance, invoices, messages, and new student admissions (SPMB).',
            steps: [
              'Open the School settings menu.',
              'Pick the time zone. The current time in that zone is shown for comparison.',
              'Click Save.',
            ],
            warning:
              'Changing the time zone does not alter old data, only how days and times are counted from then on. Do not change it in the middle of the day while attendance is running.',
            href: '/school-settings',
          },
          {
            heading: 'Setting school days and semester names',
            body: 'School days (Monday to Sunday, at least one) are used by the timetable and the academic calendar. Semester names (1 to 4) are used when you create semesters automatically in the Academic years menu. Names cannot be empty or duplicated.',
            tip: 'Semesters that were already created do not change. Set the semester names before you create semesters.',
          },
          {
            heading: 'Preparing the starting lesson period',
            body: 'Fill in the start time of the first lesson and the length of each lesson (10 to 180 minutes). These only become the starting values when you generate lesson periods in the Timetable menu. Existing lesson periods do not change.',
          },
          {
            heading: 'Building the list of class levels',
            body: 'The list of levels (for example 7, 8, 9 or X, XI, XII) is used for classes, tuition rates, and admission periods so they are written consistently. While the list is empty, levels in those places can be typed freely.',
            steps: [
              'If the list is still empty, pick a stage (SD/MI, SMP/MTs, SMA/MA, or SMK) and click Fill defaults.',
              'Or click Add a level, then fill in the code, display name, and order.',
              'Use Edit to change the display name or order.',
            ],
            warning:
              'A level code cannot be changed once created, and a level still used by classes, rates, or admission periods cannot be deleted.',
          },
          {
            heading: 'Choosing the report card mode per level',
            body: 'Each level has a Report card mode: Scores (scores, grades, and descriptions) or Descriptive (descriptions only, no scores). The screen suggests Descriptive for levels in Phase A, but the choice only applies after you press Use suggestion and save. In descriptive mode, scores are still kept by the school but not shown on the report card, and the parent portal does not load them.',
            steps: ['Click Edit on the level in question.', 'Choose the Report card mode.', 'Save.'],
            warning: 'Changing the mode does not change report cards that are already final.',
          },
        ],
        faq: [
          {
            q: 'Why is the School settings menu missing from my menu?',
            a: 'This menu appears only for School admin and Operator. Ask a School admin to change your role in the Members menu if you really need it.',
          },
          {
            q: 'Do these settings apply to every school unit in our institution?',
            a: 'No. Settings apply per school unit. Switch to the unit you want to set up, then fill in the settings there.',
          },
          {
            q: 'I changed the semester names but the old semesters did not change. Why?',
            a: 'The new names are only used the next time semesters are generated. Existing semesters do not change and must be corrected in the Academic years menu.',
          },
        ],
      },
      su: {
        title: 'Ngatur setélan dasar sakola',
        summary:
          'Atur zona waktu, poé diajar, ngaran semester, jam pangajaran awal, jeung daptar tingkat kelas pikeun hiji unit sakola.',
        forWho: 'Admin sakola jeung Operator, biasana sakali waktu sakola mimiti maké aplikasi.',
        sections: [
          {
            heading: 'Jenjang unit',
            body: 'Hiji unit sakola boga hiji jenjang (SD, MI, SMP, MTs, SMA, MA, SMK, atawa MAK). Jenjang dipilih basa unit didaptarkeun jeung nangtukeun tingkat kelas bawaan sarta fasena, ogé fitur nu muncul (PKL ngan pikeun jenjang kejuruan). Lembaga nu boga sababaraha jenjang ngadaptarkeunana salaku unit sorangan-sorangan, tiap unit boga alamat sorangan.',
            tip: 'Jenjang muncul dina bagian Idéntitas di Setélan sakola. Sakola heubeul nu can boga jenjang bisa dieusian ku admin platform ngaliwatan tikét Laporan.',
            warning:
              'Jenjang teu bisa diganti ku sorangan. Admin platform ngan bisa ngagantina salila unit can boga taun pangajaran.',
            href: '/school-settings',
          },
          {
            heading: 'Milih zona waktu',
            body: 'Zona waktu jadi patokan tanggal jeung jam di sakabéh aplikasi: absénsi, tagihan, pesen, jeung pendaptaran murid anyar (SPMB).',
            steps: [
              'Buka menu Setélan sakola.',
              'Pilih zona waktu. Jam ayeuna di zona éta dipintonkeun minangka pamadaan.',
              'Klik Simpen.',
            ],
            warning:
              'Ngarobah zona waktu teu ngarobah data heubeul, ngan cara poé jeung jam diitung ti harita. Ulah dirobah satengah poé lamun absénsi keur jalan.',
            href: '/school-settings',
          },
          {
            heading: 'Netepkeun poé diajar jeung ngaran semester',
            body: 'Poé diajar (Senén nepi ka Minggu, sahenteuna sapoé) dipaké ku jadwal pangajaran jeung kalénder akadémik. Ngaran semester (1 nepi ka 4) dipaké waktu Anjeun nyieun semester otomatis dina menu Taun pangajaran. Ngaran teu meunang kosong atawa kembar.',
            tip: 'Semester nu geus kadung dijieun teu milu robah. Atur ngaran semester saméméh nyieun semester.',
          },
          {
            heading: 'Nyiapkeun jam pangajaran awal',
            body: 'Eusian jam mimiti pangajaran kahiji jeung lilana unggal jam pangajaran (10 nepi ka 180 menit). Eusian ieu ngan jadi nilai awal waktu Anjeun nyieun jam pangajaran otomatis dina menu Jadwal pangajaran. Jam pangajaran nu geus aya teu robah.',
          },
          {
            heading: 'Nyusun daptar tingkat kelas',
            body: 'Daptar tingkat (upamana 7, 8, 9 atawa X, XI, XII) dipaké dina kelas, tarif SPP, jeung périodeu pendaptaran sangkan panulisanana sarua. Salila daptar masih kosong, tingkat di éta tempat meunang diketik bébas.',
            steps: [
              'Lamun daptar masih kosong, pilih jenjang (SD/MI, SMP/MTs, SMA/MA, atawa SMK) tuluy klik Eusian dasar.',
              'Atawa klik Tambih tingkat, tuluy eusian kode, ngaran tampilan, jeung urutan.',
              'Anggo Robah pikeun ngaganti ngaran tampilan atawa urutan.',
            ],
            warning:
              'Kode tingkat teu bisa dirobah sanggeus dijieun, sarta tingkat nu masih dipaké ku kelas, tarif, atawa périodeu pendaptaran teu bisa dipupus.',
          },
          {
            heading: 'Milih mode rapor per tingkat',
            body: 'Unggal tingkat boga Mode rapor: Angka (nilai, prédikat, jeung déskripsi) atawa Déskriptif (déskripsi wungkul, tanpa angka). Layar nyarankeun Déskriptif keur tingkat nu aya di Fase A, tapi pilihanana karék berlaku sanggeus anjeun mencét Anggo saran tuluy nyimpen. Dina mode déskriptif, angka tetep disimpen ku sakola tapi teu ditémbongkeun dina rapor, jeung portal kolot teu ngamuat.',
            steps: ['Klik Robah dina tingkat nu dimaksud.', 'Pilih Mode rapor.', 'Simpen.'],
            warning: 'Ngarobah mode teu ngarobah rapor nu geus final.',
          },
        ],
        faq: [
          {
            q: 'Naha menu Setélan sakola euweuh dina menu kuring?',
            a: 'Menu ieu ngan némbongan pikeun Admin sakola jeung Operator. Menta Admin sakola ngarobah peran Anjeun dina menu Anggota lamun enya-enya perlu.',
          },
          {
            q: 'Naha setélan ieu lumaku pikeun sakabéh unit sakola di lembaga urang?',
            a: 'Henteu. Setélan lumaku per unit sakola. Pindah ka unit nu rék diatur, tuluy eusian setélanana didinya.',
          },
          {
            q: 'Kuring geus ngaganti ngaran semester tapi semester heubeul teu robah. Naha?',
            a: 'Ngaran anyar ngan dipaké waktu semester dijieun otomatis nu pamungkas. Semester nu geus aya teu milu robah sarta kudu dibenerkeun dina menu Taun pangajaran.',
          },
        ],
      },
    },
  },
  {
    slug: 'attendance',
    icon: 'clipboard',
    tone: 'amber',
    group: 'attendance',
    module: 'attendance',
    text: {
      id: {
        title: 'Absensi: melihat rekap dan mengisi absensi per jam',
        summary:
          'Lihat kehadiran murid, isi absensi tiap jam pelajaran, dan atur batas jam terlambat serta guru piket.',
        forWho:
          'Guru untuk mengisi absensi; Admin sekolah dan Operator untuk pengaturan; Kepala sekolah dan Kurikulum untuk melihat rekap.',
        sections: [
          {
            heading: 'Melihat rekap kehadiran',
            body: 'Rekap menggabungkan kehadiran di gerbang dan di tiap jam pelajaran. Murid yang hadir di gerbang tetapi alpa di jam pelajaran dihitung sebagai Bolos kelas. Rentang tanggal paling lama 366 hari.',
            steps: [
              'Buka menu Rekap absensi di kelompok Absensi.',
              'Pilih kelas (atau Semua kelas) serta tanggal Dari dan Sampai.',
              'Cari murid, atau periksa jumlah Hadir, Terlambat, Izin, Sakit, Alpa, dan Bolos kelas.',
              'Klik Ekspor Excel atau Ekspor PDF bila perlu.',
            ],
            tip: 'Guru yang tidak mengatur absensi hanya melihat rekap kelas yang ia ajar.',
            href: '/attendance',
          },
          {
            heading: 'Mengisi absensi per jam pelajaran',
            body: 'Guru mengisi kehadiran murid pada jam pelajaran sesuai jadwal dengan status Hadir, Izin, Sakit, atau Alpa. Kolom gerbang menunjukkan murid yang sudah menempelkan kartu, jadi murid yang ada di gerbang tetapi tidak di kelas mudah terlihat.',
            steps: [
              'Buka menu Absensi per jam, lalu pilih tanggal.',
              'Klik Isi absensi pada jam pelajaran Anda.',
              'Tandai status tiap murid, atau klik Semua hadir lalu ubah yang berbeda.',
              'Klik Simpan absensi.',
            ],
            tip: 'Klik Semua hadir dulu, lalu ubah hanya murid yang tidak hadir. Cara ini jauh lebih cepat.',
            warning:
              'Tanggal yang belum tiba serta hari libur atau jeda ditolak. Absensi hanya bisa diisi oleh guru yang tertulis di jadwal, guru piket hari itu, atau Admin sekolah dan Operator.',
            href: '/lessons',
          },
          {
            heading: 'Mengatur batas terlambat dan jam pulang',
            body: 'Di Pengaturan absensi, tab Kebijakan menentukan jam terlambat, jam mulai pulang, dan jeda tempel kartu ganda. Absensi per jam memakai jadwal pelajaran, jadi jadwal harus sudah terisi lebih dulu.',
            steps: [
              'Buka Pengaturan absensi, tab Kebijakan.',
              'Isi Terlambat setelah dan Pulang mulai. Jam terlambat harus lebih awal dari jam pulang.',
              'Isi Jeda tap ganda (0 sampai 600 detik), lalu klik Simpan.',
            ],
            warning: 'Murid yang menempelkan kartu setelah batas Terlambat setelah ditandai terlambat.',
            href: '/attendance-settings',
          },
          {
            heading: 'Menentukan guru piket',
            body: 'Guru piket bisa mengisi absensi per jam menggantikan guru yang berhalangan. Guru piket ditentukan per tanggal.',
            steps: [
              'Buka Pengaturan absensi, tab Jadwal piket.',
              'Pilih tanggal, lalu centang guru yang bertugas.',
              'Klik Simpan.',
            ],
          },
          {
            heading: 'Memberi tahu wali murid',
            body: 'Pemberitahuan ke wali saat murid menempelkan kartu tidak diatur di Pengaturan absensi, tetapi di menu Notifikasi WhatsApp. Menu itu berasal dari modul Notifikasi WhatsApp yang terpisah.',
            href: '/messaging',
          },
        ],
        faq: [
          {
            q: 'Kenapa tombol Isi absensi tidak bisa dipakai atau ditolak?',
            a: 'Cek tanggalnya: tanggal yang belum tiba, hari libur, dan jeda tidak bisa diisi. Cek juga apakah Anda guru yang tertulis di jadwal jam itu. Bila bukan, minta guru piket atau Admin sekolah yang mengisi.',
          },
          {
            q: 'Jam pelajaran saya tidak muncul di Absensi per jam. Kenapa?',
            a: 'Daftar jam diambil dari jadwal pelajaran. Pastikan jadwal kelas dan jam itu sudah diisi di menu Jadwal pelajaran dan Anda ditulis sebagai gurunya.',
          },
          {
            q: 'Apa bedanya Alpa dan Bolos kelas di rekap?',
            a: 'Alpa berarti murid tidak hadir. Bolos kelas berarti murid tercatat hadir di gerbang hari itu tetapi alpa di jam pelajaran tertentu.',
          },
          {
            q: 'Pengaturan Kebijakan tidak mau disimpan. Apa yang salah?',
            a: 'Pastikan jam Terlambat setelah lebih awal dari jam Pulang mulai, dan Jeda tap ganda berada di antara 0 dan 600 detik. Perbaiki lalu klik Simpan lagi.',
          },
        ],
      },
      en: {
        title: 'Attendance: viewing the report and recording lesson attendance',
        summary:
          'See student attendance, record attendance every lesson, and set the late cutoff and duty teachers.',
        forWho:
          'Teachers to record attendance; School admins and Operators for settings; the Principal and Curriculum to view the report.',
        sections: [
          {
            heading: 'Viewing the attendance report',
            body: 'The report combines attendance at the gate and in each lesson. A student who is present at the gate but absent in a lesson counts as Skipped class. The date range is at most 366 days.',
            steps: [
              'Open the Attendance report menu in the Attendance group.',
              'Pick a class (or All classes) and the From and To dates.',
              'Search for a student, or review the counts of Present, Late, Excused, Sick, Absent, and Skipped class.',
              'Click Export Excel or Export PDF if needed.',
            ],
            tip: 'A teacher who does not manage attendance sees the report only for the classes they teach.',
            href: '/attendance',
          },
          {
            heading: 'Recording attendance per lesson',
            body: 'Teachers record student attendance for each lesson on the timetable with the status Present, Excused, Sick, or Absent. The gate column shows who already tapped a card, so students at the gate but missing from class are easy to spot.',
            steps: [
              'Open the Lesson attendance menu, then pick the date.',
              'Click Record attendance on your lesson.',
              'Mark each student, or click Mark all present and then change the exceptions.',
              'Click Save attendance.',
            ],
            tip: 'Click Mark all present first, then change only the students who are absent. It is much faster.',
            warning:
              'Future dates and holidays or breaks are rejected. Attendance can only be recorded by the teacher on the timetable, that day duty teacher, or a School admin or Operator.',
            href: '/lessons',
          },
          {
            heading: 'Setting the late cutoff and departure time',
            body: 'In Attendance settings, the Policy tab sets the late time, the departure start time, and the double-tap interval. Lesson attendance uses the timetable, so the timetable must be filled in first.',
            steps: [
              'Open Attendance settings, Policy tab.',
              'Fill in Late after and Departure from. The late time must be earlier than the departure time.',
              'Fill in the Double-tap interval (0 to 600 seconds), then click Save.',
            ],
            warning: 'A student who taps a card after the Late after time is marked late.',
            href: '/attendance-settings',
          },
          {
            heading: 'Choosing the duty teacher',
            body: 'A duty teacher can record lesson attendance in place of a teacher who cannot. Duty teachers are set per date.',
            steps: [
              'Open Attendance settings, Duty roster tab.',
              'Pick a date, then tick the teachers on duty.',
              'Click Save.',
            ],
          },
          {
            heading: 'Letting guardians know',
            body: 'Messages to guardians when a student taps a card are not set in Attendance settings but in the WhatsApp notifications menu. That menu belongs to the separate WhatsApp notifications module.',
            href: '/messaging',
          },
        ],
        faq: [
          {
            q: 'Why can I not use Record attendance, or why is it rejected?',
            a: 'Check the date: future dates, holidays, and breaks cannot be recorded. Also check whether you are the teacher on the timetable for that lesson. If not, ask the duty teacher or a School admin to record it.',
          },
          {
            q: 'My lesson does not appear in Lesson attendance. Why?',
            a: 'The list comes from the timetable. Make sure the class and that period are filled in under the Timetable menu and that you are listed as the teacher.',
          },
          {
            q: 'What is the difference between Absent and Skipped class in the report?',
            a: 'Absent means the student was not there. Skipped class means the student was recorded present at the gate that day but absent in a particular lesson.',
          },
          {
            q: 'The Policy settings will not save. What is wrong?',
            a: 'Make sure the Late after time is earlier than the Departure from time, and the Double-tap interval is between 0 and 600 seconds. Fix it and click Save again.',
          },
        ],
      },
      su: {
        title: 'Absénsi: ningali rékap jeung ngeusian absénsi per jam',
        summary:
          'Tingali kahadiran murid, eusian absénsi unggal jam pangajaran, jeung atur wates jam telat sarta guru piket.',
        forWho:
          'Guru pikeun ngeusian absénsi; Admin sakola jeung Operator pikeun pangaturan; Kapala sakola jeung Kurikulum pikeun ningali rékap.',
        sections: [
          {
            heading: 'Ningali rékap kahadiran',
            body: 'Rékap ngahijikeun kahadiran di gerbang jeung di unggal jam pangajaran. Murid nu hadir di gerbang tapi alfa dina jam pangajaran diitung Bolos kelas. Rentang tanggal pangpanjangna 366 poé.',
            steps: [
              'Buka menu Rékap absénsi dina kelompok Kahadiran.',
              'Pilih kelas (atawa Sadaya kelas) sarta tanggal Ti jeung Nepi ka.',
              'Teangan murid, atawa pariksa jumlah Hadir, Telat, Idin, Gering, Alfa, jeung Bolos kelas.',
              'Klik Ékspor Excel atawa Ékspor PDF lamun perlu.',
            ],
            tip: 'Guru nu teu ngatur absénsi ngan ningali rékap kelas nu diajarna.',
            href: '/attendance',
          },
          {
            heading: 'Ngeusian absénsi per jam pangajaran',
            body: 'Guru ngeusian kahadiran murid dina jam pangajaran luyu jeung jadwal kalayan status Hadir, Idin, Gering, atawa Alfa. Kolom gerbang nuduhkeun murid nu geus nempelkeun kartu, jadi murid nu aya di gerbang tapi teu aya di kelas gampang katingali.',
            steps: [
              'Buka menu Absénsi per jam, tuluy pilih tanggal.',
              'Klik Eusian absénsi dina jam pangajaran Anjeun.',
              'Tandaan status unggal murid, atawa klik Sadayana hadir tuluy robah nu béda.',
              'Klik Simpen absénsi.',
            ],
            tip: 'Klik Sadayana hadir heula, tuluy robah ngan murid nu teu hadir. Leuwih gancang pisan.',
            warning:
              'Tanggal nu acan datang jeung poé libur atawa jeda ditolak. Absénsi ngan bisa dieusian ku guru nu kacatet dina jadwal, guru piket poé éta, atawa Admin sakola jeung Operator.',
            href: '/lessons',
          },
          {
            heading: 'Ngatur wates telat jeung jam mulih',
            body: 'Dina Pangaturan absénsi, tab Kawijakan nangtukeun jam telat, jam mimiti mulih, jeung jeda tap ganda. Absénsi per jam maké jadwal pangajaran, jadi jadwal kudu geus kaeusian heula.',
            steps: [
              'Buka Pangaturan absénsi, tab Kawijakan.',
              'Eusian Telat sanggeus jeung Mulih mimiti. Jam telat kudu leuwih awal batan jam mulih.',
              'Eusian Jeda tap ganda (0 nepi ka 600 detik), tuluy klik Simpen.',
            ],
            warning: 'Murid nu nempelkeun kartu sanggeus jam Telat sanggeus dicirian telat.',
            href: '/attendance-settings',
          },
          {
            heading: 'Nangtukeun guru piket',
            body: 'Guru piket bisa ngeusian absénsi per jam ngagantikeun guru nu halangan. Guru piket ditangtukeun per tanggal.',
            steps: [
              'Buka Pangaturan absénsi, tab Jadwal piket.',
              'Pilih tanggal, tuluy centang guru nu keur tugas.',
              'Klik Simpen.',
            ],
          },
          {
            heading: 'Ngawartosan wali murid',
            body: 'Béwara ka wali waktu murid nempelkeun kartu teu diatur dina Pangaturan absénsi, tapi dina menu Béwara WhatsApp. Menu éta asalna tina modul Béwara WhatsApp nu misah.',
            href: '/messaging',
          },
        ],
        faq: [
          {
            q: 'Naha Eusian absénsi teu bisa dipaké atawa ditolak?',
            a: 'Pariksa tanggalna: tanggal nu acan datang, poé libur, jeung jeda teu bisa dieusian. Pariksa ogé naha Anjeun guru nu kacatet dina jadwal jam éta. Lamun lain, menta guru piket atawa Admin sakola nu ngeusian.',
          },
          {
            q: 'Jam pangajaran kuring teu kaciri dina Absénsi per jam. Naha?',
            a: 'Daptar jam dicokot tina jadwal pangajaran. Pastikeun kelas jeung jam éta geus kaeusian dina menu Jadwal pangajaran sarta Anjeun kacatet minangka gurunya.',
          },
          {
            q: 'Naon bédana Alfa jeung Bolos kelas dina rékap?',
            a: 'Alfa hartina murid teu hadir. Bolos kelas hartina murid kacatet hadir di gerbang poé éta tapi alfa dina jam pangajaran nu tangtu.',
          },
          {
            q: 'Setélan Kawijakan teu hayang disimpen. Naon nu lepat?',
            a: 'Pastikeun jam Telat sanggeus leuwih awal batan jam Mulih mimiti, jeung Jeda tap ganda aya di antara 0 jeung 600 detik. Bénerkeun tuluy klik Simpen deui.',
          },
        ],
      },
    },
  },
  {
    slug: 'rfid-gate',
    icon: 'scan',
    tone: 'teal',
    group: 'attendance',
    module: 'attendance',
    text: {
      id: {
        title: 'Kartu murid, kiosk, dan gerbang',
        summary:
          'Daftarkan kartu murid, pasang perangkat kiosk di gerbang, dan pantau murid yang masuk dan pulang.',
        forWho:
          'Admin sekolah dan Operator yang menyiapkan kartu dan perangkat gerbang; guru piket untuk memantau gerbang.',
        sections: [
          {
            heading: 'Mendaftarkan kartu untuk satu murid',
            body: 'Menu Kartu RFID menampilkan kartu yang sudah terdaftar dan jumlah murid aktif yang belum punya kartu. Kode kartu dibaca langsung oleh pembaca kartu. Satu kode kartu hanya boleh dipakai satu murid.',
            steps: [
              'Buka menu Kartu RFID, lalu klik Tambah kartu.',
              'Cari dan pilih murid.',
              'Tempelkan kartu pada pembaca sampai kodenya terisi.',
              'Klik Buat.',
            ],
            tip: 'Pembaca kartu USB bekerja seperti papan ketik. Klik dulu kolom kode kartu, lalu tempelkan kartu.',
            href: '/attendance/cards',
          },
          {
            heading: 'Mendaftarkan kartu untuk satu kelas sekaligus',
            body: 'Pendaftaran cepat menyorot murid satu per satu sesuai urutan kelas, jadi Anda cukup menempelkan kartu bergantian.',
            steps: [
              'Di menu Kartu RFID, klik Daftar cepat.',
              'Pilih kelas.',
              'Tempelkan kartu satu per satu sesuai murid yang sedang disorot.',
              'Klik Lewati bila murid tidak membawa kartu, atau Batalkan terakhir bila salah tempel.',
            ],
          },
          {
            heading: 'Mendaftarkan banyak kartu dari Excel',
            body: 'Cara ini cocok bila kode kartu sudah tercatat di daftar. Satu berkas paling banyak 1000 baris.',
            steps: [
              'Klik Impor Excel, lalu unduh templat yang berisi NIS dan Kode kartu.',
              'Isi templat tanpa mengubah judul kolom.',
              'Unggah berkas.',
              'Periksa hasilnya. Baris yang gagal ditampilkan beserta alasannya.',
            ],
            tip: 'Baris yang benar tetap tersimpan walau ada baris lain yang gagal. Perbaiki hanya baris yang ditandai, lalu unggah ulang baris itu saja.',
          },
          {
            heading: 'Memasang perangkat kiosk di gerbang',
            body: 'Kiosk adalah tablet atau komputer di gerbang tempat murid menempelkan kartu. Setiap kiosk punya kunci sendiri, yaitu kode rahasia yang menghubungkannya ke sekolah Anda.',
            steps: [
              'Buka Pengaturan absensi, tab Perangkat, lalu klik Tambah perangkat.',
              'Beri nama (misalnya Gerbang utama), lalu klik Buat.',
              'Salin kunci yang tampil.',
              'Di perangkat gerbang, buka halaman kiosk lalu tempel kunci itu.',
              'Pada kartu perangkat, gunakan menu untuk Nonaktifkan, Ganti kunci, atau Hapus.',
            ],
            warning:
              'Kunci lengkap hanya tampil sekali. Bila hilang, pakai Ganti kunci. Kunci lama langsung tidak berlaku setelah diganti, jadi perangkat harus diisi kunci yang baru. Perangkat yang sudah pernah mencatat tap tidak bisa dihapus; nonaktifkan saja.',
            href: '/attendance-settings',
          },
          {
            heading: 'Memakai satu pembaca untuk beberapa unit sekolah',
            body: 'Secara bawaan satu perangkat hanya melayani sekolah tempat ia dibuat. Bila lembaga punya beberapa unit sekolah, satu pembaca bisa melayani beberapa unit sekaligus.',
            steps: [
              'Buka tab Perangkat, lalu pilih Atur jangkauan pada perangkat (atau centang unitnya saat Tambah perangkat).',
              'Centang unit yang ikut dilayani. Yang tampil hanya unit lembaga yang sama, aktif, punya modul Absensi, dan tempat Anda juga boleh mengatur absensi.',
              'Simpan. Nama unit tampil di layar kiosk, dan kartu tiap murid tetap tercatat di unitnya sendiri.',
            ],
            warning:
              'Satu kode kartu tidak boleh terdaftar di dua unit pada perangkat yang sama. Tap dengan kartu seperti itu akan ditolak.',
          },
          {
            heading: 'Memantau murid masuk dan pulang',
            body: 'Layar kiosk menampilkan Selamat datang, Terlambat, atau Sampai jumpa beserta nama dan kelas murid, lima tap terbaru, jam, dan tombol layar penuh. Di menu Gerbang & piket, Anda melihat kehadiran masuk dan pulang hari ini, yang menyegarkan diri tiap 10 detik, lengkap dengan ringkasan per status dan daftar murid yang bisa disaring per kelas. Tap sebelum jam pulang dihitung masuk dan sesudahnya dihitung pulang. Tap masuk setelah batas terlambat ditandai terlambat.',
            tip: 'Bila jaringan putus, tap tetap tersimpan di perangkat dan dikirim ulang dengan waktu aslinya saat jaringan kembali.',
            href: '/gate',
          },
        ],
        faq: [
          {
            q: 'Kartu ditolak karena sudah dipakai murid lain, bagaimana?',
            a: 'Satu kode kartu hanya boleh dipakai satu murid. Cari kartu itu di menu Kartu RFID untuk tahu siapa pemakainya. Bila kartu berpindah tangan, hapus kartu lama lalu daftarkan ke murid yang benar.',
          },
          {
            q: 'Saya menempelkan kartu tetapi layar kiosk bilang kartu tidak dikenal. Kenapa?',
            a: 'Kartu itu belum didaftarkan, atau muridnya tidak aktif. Buka menu Kartu RFID dan periksa apakah kartunya ada. Tap juga ditolak pada hari libur.',
          },
          {
            q: 'Kunci perangkat hilang atau perangkat tidak bisa tersambung. Apa yang harus dilakukan?',
            a: 'Buka Pengaturan absensi, tab Perangkat, pilih Ganti kunci pada perangkatnya, salin kunci yang baru, lalu tempel di halaman kiosk. Kunci lama langsung mati.',
          },
          {
            q: 'Internet gerbang sempat mati. Apakah tap murid hilang?',
            a: 'Tidak. Tap disimpan di perangkat dan dikirim ulang dengan waktu aslinya setelah jaringan kembali. Biarkan halaman kiosk tetap terbuka.',
          },
          {
            q: 'Perangkat lama tidak bisa dihapus. Bagaimana?',
            a: 'Perangkat yang pernah mencatat tap tidak bisa dihapus agar riwayat tetap utuh. Pilih Nonaktifkan, dan perangkat tidak akan dipakai lagi.',
          },
        ],
      },
      en: {
        title: 'Student cards, kiosk, and the gate',
        summary:
          'Register student cards, set up the kiosk device at the gate, and follow students arriving and leaving.',
        forWho:
          'School admins and Operators who prepare the cards and gate devices; duty teachers to watch the gate.',
        sections: [
          {
            heading: 'Registering a card for one student',
            body: 'The RFID cards menu shows registered cards and the number of active students without a card. The card code is read directly by the card reader. One card code can belong to only one student.',
            steps: [
              'Open the RFID cards menu, then click Add card.',
              'Search for and pick the student.',
              'Place the card on the reader until the code is filled in.',
              'Click Create.',
            ],
            tip: 'A USB card reader works like a keyboard. Click the card code field first, then place the card.',
            href: '/attendance/cards',
          },
          {
            heading: 'Registering cards for a whole class at once',
            body: 'Quick registration highlights students one by one in class order, so you only need to tap the cards in turn.',
            steps: [
              'In the RFID cards menu, click Quick registration.',
              'Pick the class.',
              'Place the cards one at a time for the student currently highlighted.',
              'Click Skip if the student has no card with them, or Undo last if you tapped the wrong card.',
            ],
          },
          {
            heading: 'Registering many cards from Excel',
            body: 'This suits you if the card codes are already written down in a list. One file holds at most 1000 rows.',
            steps: [
              'Click Import from Excel, then download the template with NIS and Card code.',
              'Fill in the template without changing the column titles.',
              'Upload the file.',
              'Check the result. Failed rows are listed with the reason.',
            ],
            tip: 'Correct rows stay saved even if other rows fail. Fix only the marked rows and upload just those again.',
          },
          {
            heading: 'Setting up the kiosk device at the gate',
            body: 'The kiosk is a tablet or computer at the gate where students tap their cards. Each kiosk has its own key, a secret code that connects it to your school.',
            steps: [
              'Open Attendance settings, Devices tab, then click Add device.',
              'Give it a name (for example Main gate), then click Create.',
              'Copy the key that appears.',
              'On the gate device, open the kiosk page and paste the key.',
              'On the device card, use the menu to Deactivate, Replace key, or Delete.',
            ],
            warning:
              'The full key is shown only once. If it is lost, use Replace key. The old key stops working as soon as it is replaced, so the device must be given the new key. A device that has recorded taps cannot be deleted; deactivate it instead.',
            href: '/attendance-settings',
          },
          {
            heading: 'Using one reader for several school units',
            body: 'By default a device serves only the school where it was created. When the institution has several school units, one reader can serve several units at once.',
            steps: [
              'Open the Devices tab, then choose Set scope on the device (or tick the units when adding the device).',
              'Tick the units to serve. Only units of the same institution that are active, have the Attendance module, and where you may also manage attendance are listed.',
              'Save. The unit name shows on the kiosk screen, and each student card stays recorded in its own unit.',
            ],
            warning:
              'One card code must not be registered in two units on the same device. A tap with such a card is rejected.',
          },
          {
            heading: 'Following students arriving and leaving',
            body: 'The kiosk screen shows Welcome, Late, or Goodbye with the student name and class, the five latest taps, the clock, and a fullscreen button. In the Gate & duty menu you see today arrivals and departures, which refresh every 10 seconds, with a summary per status and a student list that can be filtered by class. A tap before the departure time counts as arrival and after it counts as departure. An arrival tap after the late cutoff is marked late.',
            tip: 'When the network drops, taps stay on the device and are sent again with their original time once it is back.',
            href: '/gate',
          },
        ],
        faq: [
          {
            q: 'A card is rejected because another student already uses it. What now?',
            a: 'One card code can belong to only one student. Find the card in the RFID cards menu to see who has it. If the card changed hands, delete the old card and register it to the right student.',
          },
          {
            q: 'I tapped a card but the kiosk screen says the card is unknown. Why?',
            a: 'The card has not been registered, or the student is not active. Open the RFID cards menu and check that the card is there. Taps are also rejected on holidays.',
          },
          {
            q: 'The device key is lost or the device cannot connect. What should I do?',
            a: 'Open Attendance settings, Devices tab, choose Replace key on the device, copy the new key, and paste it on the kiosk page. The old key stops working immediately.',
          },
          {
            q: 'The gate internet went down for a while. Are student taps lost?',
            a: 'No. Taps are kept on the device and sent again with their original time once the network is back. Keep the kiosk page open.',
          },
          {
            q: 'An old device cannot be deleted. How?',
            a: 'A device that has recorded taps cannot be deleted so the history stays complete. Choose Deactivate and it will no longer be used.',
          },
        ],
      },
      su: {
        title: 'Kartu murid, kiosk, jeung gerbang',
        summary:
          'Daptarkeun kartu murid, pasang parangkat kiosk di gerbang, jeung titénan murid nu asup sarta mulih.',
        forWho:
          'Admin sakola jeung Operator nu nyiapkeun kartu jeung parangkat gerbang; guru piket pikeun mantuan gerbang.',
        sections: [
          {
            heading: 'Ngadaptarkeun kartu pikeun hiji murid',
            body: 'Menu Kartu RFID nuduhkeun kartu nu geus kadaptar jeung jumlah murid aktip nu acan boga kartu. Kode kartu dibaca langsung ku pamaca kartu. Hiji kode kartu ngan meunang dipaké ku hiji murid.',
            steps: [
              'Buka menu Kartu RFID, tuluy klik Tambah kartu.',
              'Teangan jeung pilih murid.',
              'Tempelkeun kartu kana pamaca nepi ka kodena kaeusian.',
              'Klik Jieun.',
            ],
            tip: 'Pamaca kartu USB gawéna siga papan ketik. Klik heula kolom kode kartu, tuluy tempelkeun kartuna.',
            href: '/attendance/cards',
          },
          {
            heading: 'Ngadaptarkeun kartu sakelas sakaligus',
            body: 'Daptar gancang nyorot murid hiji-hiji luyu jeung urutan kelas, jadi Anjeun cekap nempelkeun kartu gilir-gilir.',
            steps: [
              'Dina menu Kartu RFID, klik Daptar gancang.',
              'Pilih kelas.',
              'Tempelkeun kartu hiji-hiji pikeun murid nu keur disorot.',
              'Klik Lewat lamun murid teu mawa kartu, atawa Batalkeun nu pandeuri lamun lepat nempelkeun.',
            ],
          },
          {
            heading: 'Ngadaptarkeun loba kartu tina Excel',
            body: 'Cara ieu cocok lamun kode kartu geus kacatet dina daptar. Hiji berkas pangpangna 1000 baris.',
            steps: [
              'Klik Impor Excel, tuluy unduh templat nu ngandung NIS jeung Kode kartu.',
              'Eusian templat tanpa ngarobah judul kolom.',
              'Unggah berkas.',
              'Pariksa hasilna. Baris nu gagal dipintonkeun jeung alesanana.',
            ],
            tip: 'Baris nu bener tetep disimpen sanajan baris séjén gagal. Bénerkeun ngan baris nu ditandaan, tuluy unggah baris éta waé.',
          },
          {
            heading: 'Masang parangkat kiosk di gerbang',
            body: 'Kiosk nyaéta tablét atawa komputer di gerbang tempat murid nempelkeun kartu. Unggal kiosk boga konci sorangan, nyaéta kode rusiah nu nyambungkeunana ka sakola Anjeun.',
            steps: [
              'Buka Pangaturan absénsi, tab Parangkat, tuluy klik Tambah parangkat.',
              'Pasihan ngaran (upamana Gerbang utama), tuluy klik Jieun.',
              'Salin konci nu kaluar.',
              'Dina parangkat gerbang, buka kaca kiosk tuluy tempelkeun konci éta.',
              'Dina kartu parangkat, anggo menu pikeun Nonaktipkeun, Ganti konci, atawa Hapus.',
            ],
            warning:
              'Konci lengkep ngan némbongan sakali. Lamun leungit, anggo Ganti konci. Konci heubeul langsung teu lumaku sanggeus diganti, jadi parangkat kudu diisi konci nu anyar. Parangkat nu geus kungsi nyatet tap teu bisa dipupus; nonaktipkeun waé.',
            href: '/attendance-settings',
          },
          {
            heading: 'Maké hiji pamaca pikeun sababaraha unit sakola',
            body: 'Sacara dasar hiji parangkat ngan ngalayanan sakola tempat dijieunna. Lamun lembaga boga sababaraha unit sakola, hiji pamaca bisa ngalayanan sababaraha unit sakaligus.',
            steps: [
              'Buka tab Parangkat, tuluy pilih Atur jangkauan dina parangkat (atawa centang unitna waktu Tambah parangkat).',
              'Centang unit nu milu dilayanan. Nu kaciri ngan unit lembaga nu sarua, aktip, boga modul Absénsi, jeung nu Anjeun ogé meunang ngatur absénsi.',
              'Simpen. Ngaran unit kaciri dina layar kiosk, sarta kartu unggal murid tetep kacatet dina unitna sorangan.',
            ],
            warning:
              'Hiji kode kartu teu meunang kadaptar di dua unit dina parangkat nu sarua. Tap ku kartu siga kitu bakal ditolak.',
          },
          {
            heading: 'Nitenan murid asup jeung mulih',
            body: 'Layar kiosk nuduhkeun Wilujeng sumping, Telat, atawa Dugi ka patepang jeung ngaran sarta kelas murid, lima tap panungtung, jam, jeung tombol layar pinuh. Dina menu Gerbang & piket, Anjeun ningali kahadiran asup jeung mulih poé ieu, nu nyegerkeun diri unggal 10 detik, lengkep jeung rangkuman per status sarta daptar murid nu bisa disaring per kelas. Tap saméméh jam mulih diitung asup sarta sanggeusna diitung mulih. Tap asup sanggeus wates telat dicirian telat.',
            tip: 'Lamun jaringan potong, tap tetep disimpen dina parangkat tuluy dikirim deui jeung waktu aslina sanggeus jaringan balik.',
            href: '/gate',
          },
        ],
        faq: [
          {
            q: 'Kartu ditolak sabab geus dipaké murid séjén, kumaha?',
            a: 'Hiji kode kartu ngan meunang dipaké ku hiji murid. Teangan kartu éta dina menu Kartu RFID pikeun nyaho saha nu maké. Lamun kartu pindah leungeun, pupus kartu heubeul tuluy daptarkeun ka murid nu bener.',
          },
          {
            q: 'Kuring nempelkeun kartu tapi layar kiosk nyebutkeun kartu teu dikenal. Naha?',
            a: 'Kartu éta acan kadaptar, atawa muridna teu aktip. Buka menu Kartu RFID tuluy pariksa naha kartuna aya. Tap ogé ditolak dina poé libur.',
          },
          {
            q: 'Konci parangkat leungit atawa parangkat teu bisa nyambung. Naon nu kudu dilakukeun?',
            a: 'Buka Pangaturan absénsi, tab Parangkat, pilih Ganti konci dina parangkatna, salin konci nu anyar, tuluy tempelkeun dina kaca kiosk. Konci heubeul langsung pareum.',
          },
          {
            q: 'Internét gerbang kungsi pareum. Naha tap murid leungit?',
            a: 'Henteu. Tap disimpen dina parangkat tuluy dikirim deui jeung waktu aslina sanggeus jaringan balik. Anggeus kaca kiosk tetep muka.',
          },
          {
            q: 'Parangkat heubeul teu bisa dipupus. Kumaha?',
            a: 'Parangkat nu kungsi nyatet tap teu bisa dipupus sangkan jejak tetep lengkep. Pilih Nonaktipkeun, sarta parangkat moal dipaké deui.',
          },
        ],
      },
    },
  },
  {
    slug: 'manual-attendance',
    icon: 'clipboard',
    tone: 'sky',
    group: 'attendance',
    module: 'attendance',
    text: {
      id: {
        title: 'Absen datang & pulang manual',
        summary:
          'Catat murid datang dan pulang lewat satu ketukan saat kiosk RFID tidak bisa dipakai, misalnya listrik padam atau kartu hilang.',
        forWho:
          'Wali kelas, guru piket, dan pengurus absensi (Admin sekolah, Operator). Guru lain tidak melihat kelasnya.',
        sections: [
          {
            heading: 'Kapan memakai absen manual, kapan kartu RFID',
            body: 'Kartu RFID di kiosk tetap cara utama karena cepat dan dicatat murid sendiri. Pakai absen manual hanya sebagai cadangan: listrik atau jaringan di gerbang padam, kiosk rusak, murid lupa atau kehilangan kartu, atau Anda perlu melengkapi catatan hari sebelumnya. Catatan manual masuk ke absensi harian yang sama dengan tap kartu, ikut terhitung di laporan, dan memberi tahu wali seperti tap biasa.',
            href: '/attendance/manual',
          },
          {
            heading: 'Siapa yang boleh mencatat',
            body: 'Wali kelas hanya bisa mencatat kelas yang ia walikan pada tahun ajaran aktif. Guru yang bertugas piket hari ini bisa mencatat semua kelas. Pengurus absensi (yang boleh mengatur absensi) bisa mencatat semua kelas kapan saja. Guru lain akan melihat pemberitahuan bahwa belum ada kelas yang bisa dicatat; hubungi pengurus absensi bila Anda perlu akses.',
          },
          {
            heading: 'Mencatat datang atau pulang',
            body: 'Pilih kelas dan tanggal (bawaan hari ini), lalu pilih Datang atau Pulang. Satu ketukan pada tombol murid langsung mencatatnya pada jam sekarang. Sebuah pesan muncul sebentar dengan tombol Batalkan bila Anda salah mengetuk. Status Terlambat dihitung otomatis oleh sistem dari batas jam terlambat di Pengaturan absensi, dan hasilnya tampil pada lencana murid.',
            steps: [
              'Buka menu Absen datang & pulang.',
              'Pilih kelas. Angka di samping nama kelas menunjukkan berapa yang sudah datang, sudah pulang, dan belum datang.',
              'Pilih Datang atau Pulang.',
              'Ketuk tombol di baris murid. Murid yang sudah tercatat menampilkan jamnya; ketuk untuk mengoreksinya.',
            ],
            tip: 'Murid yang izin, sakit, atau alpa tidak ikut tercatat saat Anda menandai massal. Ubah statusnya lewat koreksi bila ternyata hadir.',
          },
          {
            heading: 'Mencatat untuk jam yang sudah lewat',
            body: 'Isi kolom Jam dengan format 07:15 untuk mencatat jam tertentu. Dikosongkan berarti sekarang. Untuk tanggal yang sudah lewat jam wajib diisi. Jam tidak boleh di masa depan, dan tanggal yang belum tiba tidak bisa dicatat.',
          },
          {
            heading: 'Menandai banyak murid sekaligus',
            body: 'Tandai semua hadir (belum datang) mencatat semua murid kelas yang belum punya catatan datang dan tidak berstatus izin, sakit, atau alpa. Pada mode Pulang, tombolnya menandai semua yang sudah datang tetapi belum pulang. Untuk sebagian murid saja, pakai Pilih beberapa, centang muridnya, lalu ketuk Catat. Hasil tiap murid dirangkum: sudah tercatat (tidak ditimpa), dilewati karena izin/sakit/alpa, pulang tanpa catatan datang, atau jam yang tidak masuk akal.',
          },
          {
            heading: 'Koreksi dan pembatalan',
            body: 'Ketuk ikon pensil pada baris murid untuk menghapus jam datang atau pulang, mengubah jamnya, atau menetapkan status Izin, Sakit, atau Alpa beserta catatannya. Koreksi tidak mengirim pemberitahuan ke wali. Bila kedua jam dikosongkan, catatan hari itu dihapus.',
          },
          {
            heading: 'Hari libur',
            body: 'Pada tanggal libur atau jeda sekolah, halaman memberi tahu dan tombol pencatatan terkunci. Pilih Tetap catat bila memang ada murid yang masuk.',
          },
          {
            heading: 'Memindai QR di kartu murid (cadangan kiosk)',
            body: 'Selain daftar kelas, halaman ini punya tab Pindai QR: guru mengarahkan kamera ponsel ke QR di kartu murid, dan datang atau pulang langsung tercatat. Ini hanya cadangan saat kiosk RFID tidak bisa dipakai (listrik padam, pembaca rusak); kiosk RFID tetap cara utama. QR di kartu adalah QR identitas murid: satu kode acak unik per murid (bukan NIS), dicetak otomatis di kartu murid bawaan dan dipakai semua fitur; kode hanya menunjuk murid, sedangkan menu ini yang menentukan tindakannya (mencatat datang atau pulang). Pemindai butuh login dan izin absensi, jadi QR saja tidak memberi akses apa pun. Aturan akses, perhitungan terlambat, penjaga hari libur, dan pemberitahuan ke wali sama persis dengan pencatatan manual; catatannya bertanda sumber QR dan nama pencatat.',
            steps: [
              'Buka Absen datang & pulang lalu pilih tab Pindai QR.',
              'Pilih Datang atau Pulang dengan tombol besar. Pilihan diingat di perangkat itu.',
              'Ketuk Nyalakan kamera dan izinkan akses kamera bila diminta.',
              'Arahkan kamera ke QR kartu. Hasilnya tampil besar (nama, kelas, jam, dan Terlambat bila ya) disertai bunyi bip dan getar; kamera tetap menyala untuk kartu berikutnya.',
              'Bila kamera bermasalah, pindai QR dengan aplikasi kamera bawaan ponsel lalu tempel teksnya (diawali ES1.) di kolom Tempel kode.',
            ],
            tip: 'QR yang sama tidak diproses ulang dalam 4 detik, dan QR lain yang bukan kartu murid (misalnya kode toko) diabaikan. Daftar 20 pindaian terakhir tampil di bawah hasil. Kolom Ketik, tempel, atau pindai kode otomatis aktif: pemindai kode batang USB (yang bekerja seperti papan ketik) cukup diarahkan ke kartu dan kode diproses saat menerima Enter. Kode batang lewat kamera hanya didukung di Chrome atau Edge; QR terbaca di semua peramban.',
            warning:
              'Kamera di peramban hanya bekerja lewat HTTPS. Bila Edusync dibuka lewat alamat http:// biasa, kamera ditolak peramban dan hanya kolom Tempel kode yang bisa dipakai. Bila izin kamera ditolak, izinkan lagi di pengaturan situs pada peramban.',
            href: '/attendance/manual',
          },
          {
            heading: 'Bila jaringan putus',
            body: 'Jika permintaan gagal karena tidak ada jaringan, catatan disimpan di perangkat ini beserta jam aslinya dan muncul spanduk Belum terkirim. Catatan dikirim otomatis saat jaringan kembali; Anda juga bisa menekan Kirim sekarang. Jam yang tercatat tetap jam saat Anda mengetuk, bukan jam saat terkirim.',
            warning:
              'Catatan yang belum terkirim hanya ada di perangkat itu. Jangan menghapus data situs peramban atau berganti perangkat sebelum spanduk hilang. Catatan yang ditolak server saat dikirim ulang akan dibuang dan Anda diberi tahu.',
          },
          {
            heading: 'Pindai QR saat jaringan putus, dan kartu hilang',
            body: 'Pindaian yang gagal terkirim karena jaringan disimpan di perangkat dengan jam pindai aslinya dan muncul pada spanduk Belum terkirim; dikirim otomatis saat jaringan kembali dan tidak pernah tercatat dua kali. Pindaian yang lebih dari 48 jam tidak bisa dikirim dan dibuang. Bila kartu hilang atau QR-nya bocor, admin membuka Murid lalu kartu murid itu dan memilih Buat ulang QR identitas: QR lama langsung tidak berlaku di semua fitur sekaligus (bukan hanya absensi) dan kartu baru perlu dicetak ulang.',
          },
        ],
        faq: [
          {
            q: 'Saya wali kelas tetapi kelas saya tidak muncul. Kenapa?',
            a: 'Kelas hanya muncul bila Anda terdaftar sebagai wali kelas pada tahun ajaran aktif. Minta admin menetapkan Anda di halaman Kelas.',
          },
          {
            q: 'Murid sudah tap kartu tetapi saya mengetuk lagi. Apakah dobel?',
            a: 'Tidak. Catatan datang atau pulang yang sudah ada tidak ditimpa dan Anda diberi tahu bahwa murid itu sudah tercatat. Untuk mengganti jamnya, pakai koreksi.',
          },
          {
            q: 'Muncul pesan pulang tanpa catatan datang. Apa artinya?',
            a: 'Murid dicatat pulang padahal belum tercatat datang. Catatannya tetap tersimpan; lengkapi jam datangnya lewat koreksi bila perlu.',
          },
        ],
      },
      en: {
        title: 'Manual arrival & departure',
        summary:
          'Record students arriving and leaving with one tap when the RFID kiosk cannot be used, for example during a power cut or a lost card.',
        forWho:
          'Homeroom teachers, duty teachers, and attendance managers (School admin, Operator). Other teachers do not see the class.',
        sections: [
          {
            heading: 'When to use manual attendance and when the RFID card',
            body: 'The RFID card at the kiosk stays the main way because it is fast and students record themselves. Use manual attendance only as a backup: power or network at the gate is down, the kiosk is broken, a student forgot or lost the card, or you need to complete the record of an earlier day. Manual records go into the same daily attendance as card taps, count in the reports, and notify guardians like a normal tap.',
            href: '/attendance/manual',
          },
          {
            heading: 'Who can record',
            body: 'A homeroom teacher can only record the class they are homeroom teacher of in the active academic year. A teacher on duty today can record every class. Attendance managers (who may configure attendance) can record every class at any time. Other teachers see a notice that there is no class they can record yet; ask an attendance manager if you need access.',
          },
          {
            heading: 'Recording arrival or departure',
            body: 'Pick the class and date (today by default), then choose Arrival or Departure. One tap on the student button records them at the current time. A message appears briefly with an Undo button in case you tapped by mistake. The Late status is computed automatically from the late cutoff in Attendance settings, and the result shows on the student badge.',
            steps: [
              'Open the Manual arrival & departure menu.',
              'Pick the class. The numbers beside the class name show how many arrived, left, and have not arrived.',
              'Choose Arrival or Departure.',
              'Tap the button on the student row. A student already recorded shows the time; tap it to correct it.',
            ],
            tip: 'Students who are excused, sick, or absent are not recorded when you mark in bulk. Change their status with a correction if they turn out to be present.',
          },
          {
            heading: 'Recording a time that has passed',
            body: 'Fill the Time field like 07:15 to record a specific time. Empty means now. For a past date the time is required. A time cannot be in the future, and a date that has not arrived cannot be recorded.',
          },
          {
            heading: 'Marking many students at once',
            body: 'Mark all present (not yet arrived) records every student in the class with no arrival record who is not excused, sick, or absent. In Departure mode the button marks everyone who arrived but has not left. For only some students, use Select several, tick them, then tap Record. The result per student is summarized: already recorded (not overwritten), skipped because excused/sick/absent, left without an arrival record, or a time that makes no sense.',
          },
          {
            heading: 'Corrections and undo',
            body: 'Tap the pencil icon on a student row to clear the arrival or departure time, change a time, or set the status Excused, Sick, or Absent with a note. Corrections do not notify guardians. If both times are cleared, that day record is removed.',
          },
          {
            heading: 'Holidays',
            body: 'On a holiday or school break the page tells you and the record buttons are locked. Choose Record anyway if students really did come.',
          },
          {
            heading: 'Scanning the QR on the student card (kiosk backup)',
            body: 'Besides the class list, this page has a Scan QR tab: the teacher points a phone camera at the QR on the student card and the arrival or departure is recorded right away. This is only a backup for when the RFID kiosk cannot be used (power cut, broken reader); the RFID kiosk remains the main way. The QR on the card is the student identity QR: one random code unique per student (not the NIS), printed automatically on the built-in student card and used by every feature; the code only points to a student, while this menu decides the action (recording an arrival or departure). The scanner needs a login and attendance permission, so the QR alone grants no access. Access rules, late calculation, the holiday guard and guardian notifications are exactly the same as manual recording; the record is marked with the QR source and the recorder name.',
            steps: [
              'Open Manual arrival & departure and choose the Scan QR tab.',
              'Choose Arrival or Departure with the big buttons. The choice is remembered on that device.',
              'Tap Start camera and allow camera access if asked.',
              'Point the camera at the card QR. The result shows large (name, class, time, and Late if so) with a beep and vibration; the camera stays on for the next card.',
              'If the camera does not work, scan the QR with the phone built-in camera app and paste the text (starting with ES1.) into the Paste code field.',
            ],
            tip: 'The same QR is not processed again within 4 seconds, and other QR codes that are not student cards (for example a shop code) are ignored. The last 20 scans are listed under the result. The Type, paste, or scan code field is active automatically: a USB barcode scanner (which acts like a keyboard) only needs to be pointed at the card and the code is processed when it receives Enter. Barcodes through the camera are only supported in Chrome or Edge; QR is read in every browser.',
            warning:
              'The browser camera only works over HTTPS. If Edusync is opened over a plain http:// address the browser refuses the camera and only the Paste code field can be used. If camera permission is denied, allow it again in the site settings of the browser.',
            href: '/attendance/manual',
          },
          {
            heading: 'When the network is down',
            body: 'If a request fails because there is no network, the record is kept on this device with its original time and a Not sent yet banner appears. Records are sent automatically when the network is back; you can also press Send now. The recorded time stays the time you tapped, not the time it was sent.',
            warning:
              'Records that are not sent yet exist only on that device. Do not clear the browser site data or switch devices until the banner is gone. Records the server rejects when they are resent are dropped and you are told.',
          },
          {
            heading: 'Scanning when the network is down, and lost cards',
            body: 'A scan that fails to send because of the network is kept on the device with its original scan time and appears in the Not sent yet banner; it is sent automatically when the network is back and is never recorded twice. A scan older than 48 hours cannot be sent and is dropped. If a card is lost or its QR leaked, an admin opens Students, then that student card, and chooses Regenerate identity QR: the old QR stops working in all features at once (not only attendance) and a new card must be printed.',
          },
        ],
        faq: [
          {
            q: 'I am a homeroom teacher but my class does not appear. Why?',
            a: 'A class appears only if you are registered as its homeroom teacher in the active academic year. Ask an admin to set you on the Classes page.',
          },
          {
            q: 'The student already tapped a card and I tapped again. Is it doubled?',
            a: 'No. An existing arrival or departure record is not overwritten and you are told the student was already recorded. To change the time, use a correction.',
          },
          {
            q: 'A message says left without an arrival record. What does it mean?',
            a: 'The student was recorded as leaving without an arrival record. The record is still saved; complete the arrival time with a correction if needed.',
          },
        ],
      },
      su: {
        title: 'Absén datang & mulih manual',
        summary:
          'Catet murid datang jeung mulih ku hiji ketukan lamun kiosk RFID teu bisa dipaké, upamana listrik pareum atawa kartu leungit.',
        forWho:
          'Wali kelas, guru piket, jeung pangurus absénsi (Admin sakola, Operator). Guru séjén teu ningali kelasna.',
        sections: [
          {
            heading: 'Iraha maké absén manual, iraha maké kartu RFID',
            body: 'Kartu RFID di kiosk tetep jadi cara utama sabab gancang jeung murid nyatet sorangan. Pake absén manual ngan salaku cadangan: listrik atawa jaringan di gerbang pareum, kiosk ruksak, murid poho atawa leungit kartu, atawa Anjeun kudu ngalengkepan catetan poé saméméhna. Catetan manual asup kana absénsi harian nu sarua jeung tap kartu, kaitung dina laporan, sarta mere béwara ka wali siga tap biasa.',
            href: '/attendance/manual',
          },
          {
            heading: 'Saha nu meunang nyatet',
            body: 'Wali kelas ngan bisa nyatet kelas nu diwalikeun dina taun ajaran aktip. Guru nu piket poé ieu bisa nyatet sakabéh kelas. Pangurus absénsi (nu meunang ngatur absénsi) bisa nyatet sakabéh kelas iraha waé. Guru séjén bakal ningali béwara yén acan aya kelas nu bisa dicatet; hubungi pangurus absénsi lamun peryogi aksés.',
          },
          {
            heading: 'Nyatet datang atawa mulih',
            body: 'Pilih kelas jeung tanggal (poé ieu sacara baku), tuluy pilih Datang atawa Mulih. Hiji ketukan dina tombol murid langsung nyatet manéhna dina jam ayeuna. Hiji pesen némbongan sakedap jeung tombol Batalkeun lamun Anjeun lepat ngetuk. Status Telat diitung otomatis ku sistem tina wates jam telat dina Pangaturan absénsi, sarta hasilna némbongan dina lencana murid.',
            steps: [
              'Buka menu Absén datang & mulih.',
              'Pilih kelas. Angka di gigireun ngaran kelas nuduhkeun sabaraha nu geus datang, geus mulih, jeung acan datang.',
              'Pilih Datang atawa Mulih.',
              'Ketuk tombol dina baris murid. Murid nu geus kacatet nuduhkeun jamna; ketuk pikeun ngoréksina.',
            ],
            tip: 'Murid nu izin, gering, atawa alpa teu milu kacatet waktu Anjeun nandaan sakaligus. Robah statusna ngaliwatan koréksi lamun ternyata hadir.',
          },
          {
            heading: 'Nyatet pikeun jam nu geus kaliwat',
            body: 'Eusian kolom Jam siga 07:15 pikeun nyatet jam nu tangtu. Kosong hartina ayeuna. Pikeun tanggal nu geus kaliwat jam wajib dieusian. Jam teu meunang di mangsa nu bakal datang, sarta tanggal nu acan datang teu bisa dicatet.',
          },
          {
            heading: 'Nandaan loba murid sakaligus',
            body: 'Tandaan sadayana hadir (acan datang) nyatet sakabéh murid sakelas nu acan boga catetan datang jeung teu ditandaan izin, gering, atawa alpa. Dina mode Mulih, tombolna nandaan sakabéh nu geus datang tapi acan mulih. Pikeun sawaréh murid wungkul, pake Pilih sababaraha, centang muridna, tuluy ketuk Catet. Hasil unggal murid diringkeskeun: geus kacatet (teu ditimpa), dilewat sabab izin/gering/alpa, mulih tanpa catetan datang, atawa jam nu teu lumrah.',
          },
          {
            heading: 'Koréksi jeung pambatalan',
            body: 'Ketuk ikon pénsil dina baris murid pikeun mupus jam datang atawa mulih, ngarobah jamna, atawa netepkeun status Izin, Gering, atawa Alpa jeung catetanana. Koréksi teu ngirim béwara ka wali. Lamun dua jam dikosongkeun, catetan poé éta dipupus.',
          },
          {
            heading: 'Poé libur',
            body: 'Dina tanggal libur atawa jeda sakola, kaca méré nyaho jeung tombol nyatet dikonci. Pilih Tetep catet lamun memang aya murid nu asup.',
          },
          {
            heading: 'Mindai QR dina kartu murid (cadangan kiosk)',
            body: 'Salian ti daptar kelas, kaca ieu boga tab Pindai QR: guru ngarahkeun kaméra ponsel kana QR dina kartu murid, tuluy datang atawa mulih langsung kacatet. Ieu ngan cadangan lamun kiosk RFID teu bisa dipaké (listrik pareum, pembaca rusak); kiosk RFID tetep cara utama. QR dina kartu nyaéta QR identitas murid: hiji kode acak unik per murid (lain NIS), dicitak otomatis dina kartu murid bawaan jeung dipaké sakabéh fitur; kode ngan nunjuk ka murid, sedengkeun ménu ieu anu nangtukeun tindakanana (nyatet datang atawa mulih). Pamindai peryogi login jeung idin absén, jadi QR waé teu méré aksés naon waé. Aturan aksés, itungan telat, panjaga poé libur, jeung béwara ka wali sarua jeung nyatet manual; catetanana ditandaan sumber QR jeung ngaran nu nyatet.',
            steps: [
              'Buka Absén datang & mulih tuluy pilih tab Pindai QR.',
              'Pilih Datang atawa Mulih nganggo tombol badag. Pilihanana diinget dina parangkat éta.',
              'Teke Hurungkeun kaméra tuluy idinan aksés kaméra lamun dipénta.',
              'Arahkeun kaméra kana QR kartu. Hasilna muncul badag (ngaran, kelas, jam, jeung Telat lamun enya) kalayan bip jeung geter; kaméra tetep hurung pikeun kartu saterusna.',
              'Lamun kaméra bermasalah, pindai QR nganggo aplikasi kaméra bawaan ponsel tuluy témpélkeun téksna (dimimitian ku ES1.) dina kolom Témpélkeun kode.',
            ],
            tip: 'QR nu sarua teu diprosés deui dina 4 detik, jeung QR séjén nu lain kartu murid (contona kode toko) diabaikeun. Daptar 20 pindaian panungtungan aya handapeun hasil. Kolom Ketik, témpélkeun, atawa pindai kode otomatis aktip: pamindai kode batang USB (anu jalanna kawas kibor) cukup diarahkeun ka kartu jeung kode diprosés lamun narima Enter. Kode batang ngaliwatan kaméra ngan dirojong dina Chrome atawa Edge; QR kabaca dina sakabéh panyungsi.',
            warning:
              'Kaméra dina panyungsi ngan jalan ngaliwatan HTTPS. Lamun Edusync dibuka nganggo alamat http:// biasa, kaméra ditolak panyungsi jeung ngan kolom Témpélkeun kode nu bisa dipaké. Lamun idin kaméra ditolak, idinan deui dina setélan situs panyungsi.',
            href: '/attendance/manual',
          },
          {
            heading: 'Lamun jaringan potong',
            body: 'Lamun pamenta gagal sabab euweuh jaringan, catetan disimpen dina parangkat ieu jeung jam aslina sarta spanduk Acan kakirim némbongan. Catetan dikirim otomatis sanggeus jaringan balik; Anjeun ogé bisa mencét Kirim ayeuna. Jam nu kacatet tetep jam waktu Anjeun ngetuk, lain jam waktu dikirim.',
            warning:
              'Catetan nu acan kakirim ngan aya dina parangkat éta. Entong mupus data situs panyungsi atawa ganti parangkat saméméh spanduk leungit. Catetan nu ditolak server waktu dikirim deui bakal dibuang jeung Anjeun dibéré nyaho.',
          },
          {
            heading: 'Mindai nalika jaringan potong, jeung kartu leungit',
            body: 'Pindaian nu gagal dikirim sabab jaringan disimpen dina parangkat jeung jam pindai aslina tuluy muncul dina spanduk Can dikirim; dikirim otomatis lamun jaringan balik jeung teu pernah kacatet dua kali. Pindaian leuwih ti 48 jam teu bisa dikirim tuluy dibuang. Lamun kartu leungit atawa QR-na bocor, admin muka Murid tuluy kartu murid éta jeung milih Jieun deui QR identitas: QR heubeul langsung teu kapaké di sakabéh fitur sakaligus (lain ngan absén) jeung kartu anyar kudu dicitak deui.',
          },
        ],
        faq: [
          {
            q: 'Kuring wali kelas tapi kelas kuring teu némbongan. Naha?',
            a: 'Kelas ngan némbongan lamun Anjeun kadaptar jadi wali kelasna dina taun ajaran aktip. Menta admin netepkeun Anjeun dina kaca Kelas.',
          },
          {
            q: 'Murid geus tap kartu tapi kuring ngetuk deui. Naha dobel?',
            a: 'Henteu. Catetan datang atawa mulih nu geus aya teu ditimpa jeung Anjeun dibéré nyaho yén muridna geus kacatet. Pikeun ngarobah jamna, pake koréksi.',
          },
          {
            q: 'Aya pesen mulih tanpa catetan datang. Naon hartina?',
            a: 'Murid kacatet mulih padahal acan kacatet datang. Catetanana tetep disimpen; lengkepan jam datangna ngaliwatan koréksi lamun peryogi.',
          },
        ],
      },
    },
  },
  {
    slug: 'schedule',
    icon: 'calendar',
    tone: 'sky',
    group: 'attendance',
    module: 'schedule',
    text: {
      id: {
        title: 'Menyusun jadwal pelajaran',
        summary: 'Atur jam pelajaran, isi jadwal tiap kelas, dan lihat jadwal per kelas atau per guru.',
        forWho:
          'Staf Kurikulum, Operator, dan Admin sekolah yang menyusun jadwal; peran lain hanya bisa melihat.',
        sections: [
          {
            heading: 'Mengatur jam pelajaran',
            body: 'Jam pelajaran adalah nomor dan rentang waktu tiap pelajaran. Bila belum ada, buat otomatis (1 sampai 14 jam, 10 sampai 120 menit per jam, istirahat boleh ditambahkan). Isian awalnya diambil dari Pengaturan sekolah.',
            steps: [
              'Buka menu Jadwal pelajaran, lalu Jam pelajaran.',
              'Isi Mulai, Jumlah jam, Menit per jam, dan Istirahat setelah jam ke- bila ada.',
              'Klik Buat otomatis.',
              'Untuk menambah satu jam saja, isi Nomor, Mulai, dan Selesai lalu klik Tambah jam.',
            ],
            warning:
              'Buat otomatis ditolak bila jam pelajaran sudah ada. Jam yang sudah dipakai di jadwal tidak bisa dihapus.',
            href: '/schedule',
          },
          {
            heading: 'Mengisi jadwal sebuah kelas',
            body: 'Setiap kotak jadwal berisi mata pelajaran beserta gurunya. Gurunya otomatis guru pengampu mata pelajaran itu di kelas tersebut, jadi tetapkan dulu guru pengampu di halaman Kelas.',
            steps: [
              'Pilih tampilan Per kelas, lalu pilih kelasnya.',
              'Klik kotak pada hari dan jam yang dikehendaki (Isi pelajaran).',
              'Pilih mata pelajaran. Yang muncul hanya yang sudah punya guru pengampu di kelas itu.',
              'Klik Simpan.',
            ],
            warning:
              'Seorang guru tidak bisa mengajar di dua kelas pada hari dan jam yang sama. Jadwal yang bentrok ditolak.',
          },
          {
            heading: 'Mengganti atau mengosongkan isi jadwal',
            body: 'Isi kotak jadwal bisa diganti kapan saja. Absensi per jam memakai jadwal ini, jadi pastikan sudah benar sebelum dipakai.',
            steps: [
              'Di tampilan Per kelas, klik kotak yang ingin diubah.',
              'Pilih mata pelajaran lain lalu klik Simpan, atau klik Kosongkan untuk menghapus isi kotak.',
              'Periksa kembali kotak itu di tampilan yang diperbarui.',
            ],
            tip: 'Bila guru berganti, cukup ganti guru pengampu di halaman Kelas, lalu cek jadwalnya.',
          },
          {
            heading: 'Melihat jadwal per guru',
            body: 'Tampilan Per guru menunjukkan jadwal mengajar satu guru di semua kelas. Hari yang tampil mengikuti Pengaturan sekolah. Gunakan tampilan ini untuk memeriksa apakah seorang guru terlalu padat atau bentrok.',
          },
        ],
        faq: [
          {
            q: 'Kenapa mata pelajaran tidak muncul saat saya mengisi jadwal?',
            a: 'Mata pelajaran baru muncul bila sudah ada guru pengampu di kelas itu. Buka halaman Kelas, pilih Guru pengampu pada kelasnya, dan tetapkan guru untuk mata pelajaran tersebut.',
          },
          {
            q: 'Jadwal saya ditolak karena bentrok. Apa artinya?',
            a: 'Guru yang sama sudah mengajar di kelas lain pada hari dan jam yang sama. Pilih jam lain, atau cek jadwal Per guru untuk melihat jam yang masih kosong.',
          },
          {
            q: 'Jam pelajaran tidak bisa dihapus. Kenapa?',
            a: 'Jam itu masih dipakai di jadwal sebuah kelas. Kosongkan dulu kotak yang memakainya, lalu hapus jamnya.',
          },
          {
            q: 'Tombol Buat otomatis ditolak. Bagaimana?',
            a: 'Itu terjadi bila jam pelajaran sudah ada. Ubah atau tambah jam secara manual, bukan dengan Buat otomatis.',
          },
        ],
      },
      en: {
        title: 'Building the timetable',
        summary:
          'Set up lesson periods, fill in each class timetable, and view the timetable by class or by teacher.',
        forWho:
          'Curriculum staff, Operators, and School admins who build the timetable; other roles can only view.',
        sections: [
          {
            heading: 'Setting up lesson periods',
            body: 'Lesson periods are the number and time range of each lesson. If none exist yet, generate them (1 to 14 periods, 10 to 120 minutes each, a break can be added). The starting values come from School settings.',
            steps: [
              'Open the Timetable menu, then Lesson periods.',
              'Fill in Start, Number of periods, Minutes per period, and Break after period if any.',
              'Click Generate.',
              'To add just one period, fill in Number, Start, and End, then click Add period.',
            ],
            warning:
              'Generate is refused when lesson periods already exist. A period already used in the timetable cannot be deleted.',
            href: '/schedule',
          },
          {
            heading: 'Filling in a class timetable',
            body: 'Each timetable box holds a subject and its teacher. The teacher is automatically the one assigned to that subject in that class, so assign them on the Classes page first.',
            steps: [
              'Choose the By class view, then pick the class.',
              'Click the box for the day and period you want (Add lesson).',
              'Pick the subject. Only subjects that already have an assigned teacher in that class appear.',
              'Click Save.',
            ],
            warning:
              'A teacher cannot teach two classes at the same day and period. A clashing entry is rejected.',
          },
          {
            heading: 'Changing or clearing a timetable box',
            body: 'The content of a box can be changed at any time. Lesson attendance uses this timetable, so make sure it is correct before it is used.',
            steps: [
              'In the By class view, click the box you want to change.',
              'Pick another subject and click Save, or click Clear to empty the box.',
              'Check the box again in the refreshed view.',
            ],
            tip: 'If a teacher changes, just change the assigned teacher on the Classes page, then check the timetable.',
          },
          {
            heading: 'Viewing the timetable by teacher',
            body: 'The By teacher view shows the teaching timetable of one teacher across all classes. The days shown follow School settings. Use this view to check whether a teacher is overloaded or clashing.',
          },
        ],
        faq: [
          {
            q: 'Why does the subject not appear when I fill in the timetable?',
            a: 'A subject appears only once the class has an assigned teacher for it. Open the Classes page, choose Assigned teachers on the class, and assign a teacher for that subject.',
          },
          {
            q: 'My entry was rejected because of a clash. What does that mean?',
            a: 'The same teacher already teaches another class on the same day and period. Pick another period, or look at the By teacher view to see which periods are free.',
          },
          {
            q: 'A lesson period cannot be deleted. Why?',
            a: 'That period is still used in a class timetable. Clear the boxes that use it first, then delete the period.',
          },
          {
            q: 'The Generate button is refused. What now?',
            a: 'It happens when lesson periods already exist. Edit or add periods by hand instead of using Generate.',
          },
        ],
      },
      su: {
        title: 'Nyusun jadwal pangajaran',
        summary:
          'Atur jam pangajaran, eusian jadwal unggal kelas, jeung tingali jadwal per kelas atawa per guru.',
        forWho:
          'Staf Kurikulum, Operator, jeung Admin sakola nu nyusun jadwal; peran séjén ngan bisa ningali.',
        sections: [
          {
            heading: 'Ngatur jam pangajaran',
            body: 'Jam pangajaran nyaéta nomer jeung rentang waktu unggal pangajaran. Lamun acan aya, jieun otomatis (1 nepi ka 14 jam, 10 nepi ka 120 menit per jam, istirahat meunang ditambahkeun). Eusian awalna dicokot tina Setélan sakola.',
            steps: [
              'Buka menu Jadwal pangajaran, tuluy Jam pangajaran.',
              'Eusian Mimiti, Jumlah jam, Menit per jam, jeung Istirahat sanggeus jam ka- lamun aya.',
              'Klik Jieun otomatis.',
              'Pikeun nambah hiji jam waé, eusian Nomer, Mimiti, jeung Réngsé tuluy klik Tambih jam.',
            ],
            warning:
              'Jieun otomatis ditolak lamun jam pangajaran geus aya. Jam nu geus dipaké dina jadwal teu bisa dipupus.',
            href: '/schedule',
          },
          {
            heading: 'Ngeusian jadwal hiji kelas',
            body: 'Unggal kotak jadwal ngandung mata pelajaran jeung gurunya. Gurunya otomatis guru pangampu mata pelajaran éta di kelas éta, jadi tetepkeun heula guru pangampu dina kaca Kelas.',
            steps: [
              'Pilih témbongan Per kelas, tuluy pilih kelasna.',
              'Klik kotak dina poé jeung jam nu dipikahayang (Eusian pelajaran).',
              'Pilih mata pelajaran. Nu kaluar ngan nu geus boga guru pangampu di kelas éta.',
              'Klik Simpen.',
            ],
            warning:
              'Hiji guru teu bisa ngajar di dua kelas dina poé jeung jam nu sarua. Jadwal nu bentrok ditolak.',
          },
          {
            heading: 'Ngaganti atawa ngosongkeun eusi jadwal',
            body: 'Eusi kotak jadwal bisa diganti iraha waé. Absénsi per jam maké jadwal ieu, jadi pastikeun geus bener saméméh dipaké.',
            steps: [
              'Dina témbongan Per kelas, klik kotak nu rék dirobah.',
              'Pilih mata pelajaran séjén tuluy klik Simpen, atawa klik Kosongkeun pikeun mupus eusi kotak.',
              'Pariksa deui kotak éta dina témbongan nu geus dianyarkeun.',
            ],
            tip: 'Lamun guru ganti, cekap ganti guru pangampu dina kaca Kelas, tuluy pariksa jadwalna.',
          },
          {
            heading: 'Ningali jadwal per guru',
            body: 'Témbongan Per guru nuduhkeun jadwal ngajar hiji guru di sakabéh kelas. Poé nu kaciri nuturkeun Setélan sakola. Anggo témbongan ieu pikeun mariksa naha hiji guru kapadetan atawa bentrok.',
          },
        ],
        faq: [
          {
            q: 'Naha mata pelajaran teu kaluar waktu ngeusian jadwal?',
            a: 'Mata pelajaran kaluar ngan lamun kelasna geus boga guru pangampu pikeun éta. Buka kaca Kelas, pilih Guru pangampu dina kelasna, tuluy tetepkeun guru pikeun mata pelajaran éta.',
          },
          {
            q: 'Eusian kuring ditolak sabab bentrok. Naon hartina?',
            a: 'Guru nu sarua geus ngajar di kelas séjén dina poé jeung jam nu sarua. Pilih jam séjén, atawa tingali témbongan Per guru pikeun nyaho jam nu masih kosong.',
          },
          {
            q: 'Jam pangajaran teu bisa dipupus. Naha?',
            a: 'Jam éta masih dipaké dina jadwal hiji kelas. Kosongkeun heula kotak nu maké, tuluy pupus jamna.',
          },
          {
            q: 'Tombol Jieun otomatis ditolak. Kumaha?',
            a: 'Éta kajadian lamun jam pangajaran geus aya. Robah atawa tambahan jam sacara manual, lain ku Jieun otomatis.',
          },
        ],
      },
    },
  },
  {
    slug: 'members-roles',
    icon: 'shield',
    tone: 'rose',
    group: 'access',
    text: {
      id: {
        title: 'Mengelola anggota, peran, dan kata sandi',
        summary:
          'Undang anggota lewat email, atur peran siapa boleh apa, dan bantu pengguna yang lupa kata sandi.',
        forWho:
          'Admin sekolah, yang mengatur siapa saja yang boleh memakai aplikasi dan apa yang boleh dilakukannya.',
        sections: [
          {
            heading: 'Mengundang orang baru lewat email',
            body: 'Undangan berupa tautan yang dikirim ke email dan berlaku 7 hari. Orang yang belum punya akun membuatnya saat menerima undangan, dan harus memakai email yang sama dengan yang diundang.',
            steps: [
              'Buka menu Anggota di kelompok Pengguna dan akses, lalu klik Undang anggota.',
              'Isi email dan pilih minimal satu peran.',
              'Klik Kirim undangan.',
              'Pantau di Undangan menunggu. Gunakan Kirim ulang bila belum diterima, atau Cabut bila salah kirim.',
            ],
            tip: 'Bila undangan tidak sampai, minta penerima memeriksa folder spam, lalu coba Kirim ulang.',
            href: '/members',
          },
          {
            heading: 'Mengganti peran atau menonaktifkan anggota',
            body: 'Izin seseorang adalah gabungan semua peran yang ia pegang di unit sekolah ini. Daftar anggota bisa dicari menurut nama atau email, dan disaring menurut status atau peran.',
            steps: [
              'Di menu Anggota, klik menu baris anggota lalu pilih Ubah peran.',
              'Pilih peran yang sesuai, lalu klik Simpan.',
              'Untuk mencabut semua izin sementara, pilih Nonaktifkan. Pilih Aktifkan untuk mengembalikannya.',
            ],
            warning:
              'Unit sekolah harus selalu punya minimal satu admin aktif, dan Anda tidak bisa menonaktifkan diri sendiri.',
          },
          {
            heading: 'Membuat peran khusus',
            body: 'Peran adalah kumpulan izin, dan perubahan langsung berlaku untuk semua pemegangnya. Peran bawaan (Admin sekolah, Kepala sekolah, Kurikulum, Bendahara, Operator, Guru) ada di setiap unit sekolah. Peran khusus dibuat per unit sekolah dan tidak terbawa ke unit lain.',
            steps: [
              'Buka menu Peran.',
              'Klik Buat peran kustom, lalu isi nama peran.',
              'Centang izin per bagian (Lihat, Kelola, dan seterusnya). Minimal satu izin.',
              'Klik Buat peran, lalu berikan peran itu ke anggota lewat menu Anggota.',
            ],
            warning:
              'Peran yang Anda berikan atau buat tidak boleh punya izin lebih banyak daripada izin Anda sendiri. Peran bawaan tidak bisa dihapus (peran Admin sekolah juga tidak bisa diubah), dan peran khusus hanya bisa dihapus bila tidak dipegang siapa pun.',
            href: '/roles',
          },
          {
            heading: 'Memulihkan kata sandi yang lupa',
            body: 'Pengguna yang lupa kata sandi bisa memulihkannya sendiri dengan kode 6 digit yang dikirim ke email atau WhatsApp. Kode berlaku 10 menit, hanya sekali pakai, dan hangus setelah 5 kali salah. Pengguna bisa mengisi email atau NIK (lihat artikel Masuk dan pemulihan akun).',
            steps: [
              'Di halaman masuk, klik tautan Lupa kata sandi.',
              'Isi email, lalu klik kirim kode.',
              'Isi kode 6 digit dari email, lalu isi kata sandi baru (minimal 12 karakter) dua kali.',
              'Bila kode belum datang atau sudah hangus, klik kirim ulang (bisa dipakai setelah 60 detik).',
              'Setelah berhasil, semua sesi lama otomatis keluar. Masuk lagi dengan kata sandi baru.',
            ],
            tip: 'Demi keamanan, aplikasi selalu menjawab berhasil walau email tidak terdaftar. Bila kode tidak datang, periksa penulisan email dan folder spam.',
            href: '/forgot-password',
          },
          {
            heading: 'Membantu pengguna yang tidak bisa menerima email atau kode WhatsApp',
            body: 'Wali, guru, atau murid yang tidak bisa menerima email maupun kode WhatsApp bisa melapor lewat halaman Bantuan kata sandi di alamat sekolah (/bantuan-sandi). Laporan masuk ke menu Permintaan reset sandi. Admin sekolah dan operator memeriksa identitas pelapor, lalu membuat tautan reset sekali pakai yang bisa disalin, dikirim ke email akun, atau dikirim lewat WhatsApp.',
            steps: [
              'Buka menu Permintaan reset sandi dan pilih laporan yang berstatus Baru.',
              'Verifikasi pelapor: telepon balik ke nomor kontak yang tertera (bukan nomor lain), lalu tanyakan nama anak, kelas, atau data lain yang hanya diketahui pemilik akun.',
              'Bandingkan isian pelapor dengan akun yang cocok otomatis. Bila tidak ada yang cocok, cari akunnya sendiri di daftar anggota.',
              'Klik Buat tautan reset. Tautan hanya tampil sekali dan berlaku 24 jam.',
              'Salin tautan, atau klik Kirim ke email, atau Buka WhatsApp untuk mengirimnya ke pemilik akun.',
              'Setelah pemilik membuat kata sandi baru, laporan otomatis berstatus Selesai dan semua sesi lamanya keluar.',
            ],
            warning:
              'Jangan membagikan tautan reset di grup atau tempat umum, dan jangan mereset akun tanpa memverifikasi pelapor. Akun admin sekolah dan operator, staf platform, pemilik lembaga, serta akun yang juga terdaftar di sekolah lain tidak dapat direset lewat jalur ini. Pembuatan tautan baru mencabut tautan lama untuk akun yang sama.',
            tip: 'Tautan bisa juga dibuat langsung dari menu aksi baris di halaman Anggota tanpa menunggu laporan.',
            href: '/password-help',
          },
        ],
        faq: [
          {
            q: 'Orang yang saya undang bilang tautannya tidak bisa dipakai. Kenapa?',
            a: 'Tautan berlaku 7 hari dan harus dibuka dengan email yang sama dengan yang diundang. Cabut undangan lama di Undangan menunggu, lalu kirim undangan baru ke email yang benar.',
          },
          {
            q: 'Saya tidak bisa menonaktifkan atau mengubah peran seorang admin. Kenapa?',
            a: 'Unit sekolah harus selalu punya minimal satu admin aktif. Jadikan orang lain admin lebih dulu, baru ubah atau nonaktifkan yang tadi. Anda juga tidak bisa menonaktifkan diri sendiri.',
          },
          {
            q: 'Peran tidak bisa dihapus. Apa yang harus saya lakukan?',
            a: 'Peran bawaan memang tidak bisa dihapus. Peran khusus hanya bisa dihapus bila tidak dipegang siapa pun. Ganti dulu peran anggota yang masih memakainya lewat menu Anggota.',
          },
          {
            q: 'Kode untuk mengganti kata sandi sudah hangus atau salah tiga kali. Bagaimana?',
            a: 'Minta kode baru dengan klik kirim ulang (tersedia setelah 60 detik). Kode lama tidak bisa dipakai lagi. Gunakan kode terbaru yang masuk ke email, paling lambat 10 menit sejak dikirim.',
          },
        ],
      },
      en: {
        title: 'Managing members, roles, and passwords',
        summary:
          'Invite members by email, set who may do what with roles, and help users who forgot their password.',
        forWho: 'School admins, who decide who may use the app and what they may do.',
        sections: [
          {
            heading: 'Inviting a new person by email',
            body: 'An invitation is a link sent by email that is valid for 7 days. Someone without an account creates one when accepting the invitation, and must use the same email that was invited.',
            steps: [
              'Open the Members menu in the Users and access group, then click Invite a member.',
              'Enter the email and pick at least one role.',
              'Click Send invitation.',
              'Follow it under Pending invitations. Use Resend if it has not been accepted, or Revoke if it was sent by mistake.',
            ],
            tip: 'If the invitation does not arrive, ask the recipient to check the spam folder, then try Resend.',
            href: '/members',
          },
          {
            heading: 'Changing a role or deactivating a member',
            body: 'A person permissions are the combination of all the roles they hold in this school unit. The member list can be searched by name or email, and filtered by status or role.',
            steps: [
              'In the Members menu, click the member row menu and choose Edit roles.',
              'Pick the right roles, then click Save.',
              'To withdraw all permissions for now, choose Deactivate. Choose Activate to restore them.',
            ],
            warning:
              'A school unit must always keep at least one active admin, and you cannot deactivate yourself.',
          },
          {
            heading: 'Creating a custom role',
            body: 'A role is a set of permissions, and a change applies at once to everyone holding it. The built-in roles (School admin, Principal, Curriculum, Treasurer, Operator, Teacher) exist in every school unit. Custom roles are created per school unit and do not carry over to other units.',
            steps: [
              'Open the Roles menu.',
              'Click Create a custom role, then enter the role name.',
              'Tick permissions per area (View, Manage, and so on). At least one.',
              'Click Create role, then give the role to members through the Members menu.',
            ],
            warning:
              'A role you give or create cannot hold more permissions than you have yourself. Built-in roles cannot be deleted (the School admin role cannot be edited either), and a custom role can only be deleted when nobody holds it.',
            href: '/roles',
          },
          {
            heading: 'Recovering a forgotten password',
            body: 'Users who forgot their password can recover it themselves with a 6-digit code sent by email or WhatsApp. The code is valid for 10 minutes, can be used once, and expires after 5 wrong attempts. Users can enter an email or NIK (see the article Signing in and account recovery).',
            steps: [
              'On the sign-in page, click the Forgot password link.',
              'Enter the email, then click send code.',
              'Enter the 6-digit code from the email, then the new password (at least 12 characters) twice.',
              'If the code has not arrived or has expired, click resend (available after 60 seconds).',
              'Once it succeeds, all old sessions are signed out. Sign in again with the new password.',
            ],
            tip: 'For safety, the app always answers success even if the email is not registered. If no code arrives, check the email spelling and the spam folder.',
            href: '/forgot-password',
          },
          {
            heading: 'Helping a user who cannot receive email or a WhatsApp code',
            body: 'A guardian, teacher, or student who can receive neither email nor a WhatsApp code can report it on the Password help page at the school address (/bantuan-sandi). The report lands in the Password reset requests menu. School admins and operators verify who the person is, then create a one-time reset link that can be copied, emailed to the account, or sent by WhatsApp.',
            steps: [
              'Open the Password reset requests menu and pick a report with the status New.',
              'Verify the reporter: call back the contact number shown (not any other number) and ask for the childs name, class, or other details only the account owner would know.',
              'Compare what the reporter entered with the automatically matched account. If nothing matches, find the account yourself in the member list.',
              'Click Create reset link. The link is shown only once and is valid for 24 hours.',
              'Copy the link, or click Send to email, or Open WhatsApp to deliver it to the account owner.',
              'Once the owner sets a new password, the report becomes Done automatically and all their old sessions are signed out.',
            ],
            warning:
              'Never share a reset link in a group chat or any public place, and never reset an account without verifying the reporter. School admin and operator accounts, platform staff, foundation owners, and accounts that also belong to another school cannot be reset this way. Creating a new link revokes the old one for the same account.',
            tip: 'A link can also be created straight from the row action menu on the Members page, without waiting for a report.',
            href: '/password-help',
          },
        ],
        faq: [
          {
            q: 'The person I invited says the link does not work. Why?',
            a: 'The link is valid for 7 days and must be opened with the same email that was invited. Revoke the old invitation under Pending invitations, then send a new one to the correct email.',
          },
          {
            q: 'I cannot deactivate or change the role of an admin. Why?',
            a: 'A school unit must always keep at least one active admin. Make someone else an admin first, then change or deactivate the earlier one. You also cannot deactivate yourself.',
          },
          {
            q: 'A role cannot be deleted. What should I do?',
            a: 'Built-in roles cannot be deleted. A custom role can only be deleted when nobody holds it. First change the roles of members who still use it through the Members menu.',
          },
          {
            q: 'The code to change the password has expired or was wrong three times. What now?',
            a: 'Request a new code by clicking resend (available after 60 seconds). The old code cannot be used any more. Use the latest code that reached the email, within 10 minutes of being sent.',
          },
        ],
      },
      su: {
        title: 'Ngatur anggota, peran, jeung kecap sandi',
        summary:
          'Uleman anggota ku surélék, atur saha meunang naon ku peran, sarta bantuan pamaké nu poho kecap sandi.',
        forWho:
          'Admin sakola, nu ngatur saha waé nu meunang maké aplikasi jeung naon nu meunang dilakukeunana.',
        sections: [
          {
            heading: 'Ngulemanan jalma anyar ku surélék',
            body: 'Uleman mangrupa tumbu nu dikirim ka surélék sarta lumaku 7 poé. Jalma nu acan boga akun nyieun akun waktu narima uleman, sarta kudu maké surélék nu sarua jeung nu diulemanan.',
            steps: [
              'Buka menu Anggota dina kelompok Pamaké jeung aksés, tuluy klik Uleman anggota.',
              'Eusian surélék tuluy pilih sahenteuna hiji peran.',
              'Klik Kirim uleman.',
              'Titénan dina Uleman nu ngantosan. Anggo Kirim deui lamun acan ditarima, atawa Cabut lamun lepat ngirim.',
            ],
            tip: 'Lamun uleman teu nepi, menta panarimana mariksa folder spam, tuluy cobaan Kirim deui.',
            href: '/members',
          },
          {
            heading: 'Ngaganti peran atawa nonaktipkeun anggota',
            body: 'Idin hiji jalma nyaéta gabungan sakabéh peran nu dicepeng di unit sakola ieu. Daptar anggota bisa diteangan ku ngaran atawa surélék, sarta disaring nurutkeun status atawa peran.',
            steps: [
              'Dina menu Anggota, klik menu baris anggota tuluy pilih Robah peran.',
              'Pilih peran nu luyu, tuluy klik Simpen.',
              'Pikeun nyabut sakabéh idin samentara, pilih Nonaktipkeun. Pilih Aktifkeun pikeun mulangkeunana.',
            ],
            warning:
              'Unit sakola kudu salawasna boga sahenteuna hiji admin aktip, sarta Anjeun teu bisa nonaktipkeun diri sorangan.',
          },
          {
            heading: 'Nyieun peran husus',
            body: 'Peran nyaéta kumpulan idin, sarta parobahan langsung lumaku pikeun sakabéh nu nyepengna. Peran dasar (Admin sakola, Kapala sakola, Kurikulum, Bendahara, Operator, Guru) aya di unggal unit sakola. Peran husus dijieun per unit sakola sarta teu kabawa ka unit séjén.',
            steps: [
              'Buka menu Peran.',
              'Klik Jieun peran kustom, tuluy eusian ngaran peran.',
              'Centang idin per bagian (Tingali, Atur, jeung sajabana). Sahenteuna hiji.',
              'Klik Jieun peran, tuluy pasihkeun peran éta ka anggota lewat menu Anggota.',
            ],
            warning:
              'Peran nu dipasihkeun atawa dijieun teu meunang boga idin leuwih loba tibatan idin Anjeun sorangan. Peran dasar teu bisa dipupus (peran Admin sakola ogé teu bisa dirobah), sarta peran husus ngan bisa dipupus lamun teu aya nu nyepengna.',
            href: '/roles',
          },
          {
            heading: 'Mulihkeun kecap sandi nu poho',
            body: 'Pamaké nu poho kecap sandi bisa mulihkeunana sorangan ku kode 6 angka nu dikirim ka surélék atawa WhatsApp. Kode lumaku 10 menit, ngan bisa dipaké sakali, sarta hangus sanggeus 5 kali lepat. Pamaké bisa ngeusian surélék atawa NIK (tingali artikel Asup jeung mulihkeun akun).',
            steps: [
              'Dina kaca lebet, klik tumbu Poho kecap sandi.',
              'Eusian surélék, tuluy klik kirim kode.',
              'Eusian kode 6 angka tina surélék, tuluy kecap sandi anyar (sahenteuna 12 karakter) dua kali.',
              'Lamun kode acan datang atawa geus hangus, klik kirim deui (sayogi sanggeus 60 detik).',
              'Sanggeus hasil, sakabéh sési heubeul otomatis kaluar. Lebet deui maké kecap sandi anyar.',
            ],
            tip: 'Pikeun kaamanan, aplikasi salawasna ngajawab hasil sanajan surélék teu kadaptar. Lamun kode teu datang, pariksa panulisan surélék jeung folder spam.',
            href: '/forgot-password',
          },
          {
            heading: 'Mantuan pamaké nu teu bisa narima surélék atawa kode WhatsApp',
            body: 'Wali, guru, atawa murid nu teu bisa narima surélék boh kode WhatsApp bisa ngalapor lewat kaca Bantuan kecap sandi di alamat sakola (/bantuan-sandi). Laporanana asup kana menu Pamundut reset kecap sandi. Admin sakola jeung operator mariksa saha nu ngalapor, tuluy nyieun tumbu reset sakali-pamakéan nu bisa disalin, dikirim ka surélék akun, atawa dikirim lewat WhatsApp.',
            steps: [
              'Buka menu Pamundut reset kecap sandi tuluy pilih laporan nu statusna Anyar.',
              'Pariksa nu ngalapor: telepon balik ka nomer kontak nu aya (lain nomer sejen), tuluy tanyakeun ngaran anak, kelas, atawa data sejen nu ngan dipikanyaho nu boga akun.',
              'Bandingkeun eusian nu ngalapor jeung akun nu cocok sacara otomatis. Lamun euweuh nu cocok, golétan akunna sorangan dina daptar anggota.',
              'Klik Jieun tumbu reset. Tumbu ngan mucunghul sakali sarta lumaku 24 jam.',
              'Salin tumbu, atawa klik Kirim ka surélék, atawa Buka WhatsApp pikeun ngirimkeunana ka nu boga akun.',
              'Sanggeus nu boga nyieun kecap sandi anyar, laporan otomatis jadi Rengse sarta sakabéh sési heubeulna kaluar.',
            ],
            warning:
              'Ulah ngabagikeun tumbu reset di grup atawa tempat umum, sarta ulah ngareset akun tanpa mariksa nu ngalapor. Akun admin sakola jeung operator, staf platform, nu boga lembaga, sarta akun nu kadaptar ogé di sakola séjén teu bisa direset lewat jalur ieu. Nyieun tumbu anyar bakal nyabut tumbu heubeul pikeun akun nu sarua.',
            tip: 'Tumbu bisa ogé dijieun langsung tina menu aksi baris di kaca Anggota tanpa ngadagoan laporan.',
            href: '/password-help',
          },
        ],
        faq: [
          {
            q: 'Jalma nu kuring uleman nyebutkeun tumbuna teu bisa dipaké. Naha?',
            a: 'Tumbu lumaku 7 poé sarta kudu dibuka ku surélék nu sarua jeung nu diulemanan. Cabut uleman heubeul dina Uleman nu ngantosan, tuluy kirim uleman anyar ka surélék nu bener.',
          },
          {
            q: 'Kuring teu bisa nonaktipkeun atawa ngarobah peran hiji admin. Naha?',
            a: 'Unit sakola kudu salawasna boga sahenteuna hiji admin aktip. Jadikeun jalma séjén admin heula, nembé robah atawa nonaktipkeun nu tadi. Anjeun ogé teu bisa nonaktipkeun diri sorangan.',
          },
          {
            q: 'Peran teu bisa dipupus. Naon nu kudu dilakukeun?',
            a: 'Peran dasar mémang teu bisa dipupus. Peran husus ngan bisa dipupus lamun teu aya nu nyepengna. Robah heula peran anggota nu masih maké éta lewat menu Anggota.',
          },
          {
            q: 'Kode pikeun ngaganti kecap sandi geus hangus atawa lepat tilu kali. Kumaha?',
            a: 'Menta kode anyar ku klik kirim deui (sayogi sanggeus 60 detik). Kode heubeul teu bisa dipaké deui. Anggo kode panungtung nu asup ka surélék, pangpangna 10 menit ti saprak dikirim.',
          },
        ],
      },
    },
  },
  {
    slug: 'my-profile',
    icon: 'lock',
    tone: 'slate',
    group: 'access',
    text: {
      id: {
        title: 'Profil saya: nama, kata sandi, dan perangkat',
        summary:
          'Ubah nama, ganti kata sandi, dan keluarkan perangkat yang tidak Anda kenali dari akun Anda.',
        forWho: 'Semua pengguna yang punya akun, apa pun perannya.',
        sections: [
          {
            heading: 'Membuka profil Anda',
            body: 'Profil ada di menu yang muncul saat Anda mengklik nama Anda di pojok kanan atas.',
            steps: ['Klik nama atau foto inisial Anda di pojok kanan atas.', 'Pilih Profil saya.'],
            href: '/profile',
          },
          {
            heading: 'Mengubah nama',
            body: 'Nama tampil di daftar anggota dan di bagian atas halaman. Email dipakai untuk masuk dan tidak bisa diubah di sini.',
            steps: [
              'Di kartu Profil, ubah isian Nama lengkap.',
              'Klik Simpan nama. Tombol baru aktif setelah nama berubah.',
            ],
            tip: 'Nama minimal 2 huruf.',
          },
          {
            heading: 'Mengubah data guru Anda',
            body: 'Bila akun Anda tertaut ke data guru di sekolah ini, di bawah kartu Profil muncul kartu Data guru. Isinya data kepegawaian yang dipakai di rapor, surat, dan dokumen sekolah, terpisah dari profil login. Kartu ini tidak muncul bagi akun yang tidak tertaut ke data guru.',
            steps: [
              'Di kartu Data guru, perbaiki isian yang perlu: nama (tanpa gelar), gelar depan, gelar belakang, NUPTK, NIK, jenis kelamin, agama, tempat dan tanggal lahir, pendidikan terakhir, telepon, email, atau alamat.',
              'Klik Simpan data guru.',
            ],
            tip: 'NIP dan status hanya ditampilkan. Keduanya diatur admin sekolah.',
            warning:
              'NIK dan telepon di kartu ini juga dipakai untuk masuk dan memulihkan akun. Pastikan nomornya benar, karena kode pemulihan bisa dikirim ke nomor itu.',
          },
          {
            heading: 'Mengganti kata sandi',
            body: 'Anda perlu mengisi kata sandi saat ini sebelum menggantinya. Kata sandi baru minimal 12 karakter.',
            steps: [
              'Di kartu Ganti kata sandi, isi Kata sandi saat ini.',
              'Isi Kata sandi baru, lalu ulangi di Ulangi kata sandi baru.',
              'Klik Simpan kata sandi.',
            ],
            tip: 'Pakai kalimat yang mudah diingat tetapi panjang, misalnya empat kata acak, lebih aman daripada satu kata dengan angka.',
            warning:
              'Setelah kata sandi diganti, semua perangkat lain yang sedang masuk dengan akun Anda otomatis keluar. Perangkat yang sedang Anda pakai tetap masuk.',
          },
          {
            heading: 'Mengeluarkan perangkat yang tidak dikenal',
            body: 'Kartu Perangkat yang sedang masuk menampilkan setiap perangkat yang masih masuk dengan akun Anda, lengkap dengan peramban, sistem, waktu masuk, dan alamat jaringannya.',
            steps: [
              'Lihat daftar perangkat. Perangkat yang sedang Anda pakai ditandai Perangkat ini.',
              'Klik Keluarkan pada perangkat yang tidak Anda kenali.',
              'Untuk mengeluarkan semuanya sekaligus, klik Keluarkan semua perangkat lain.',
            ],
            warning: 'Bila ada perangkat yang tidak Anda kenali, keluarkan lalu segera ganti kata sandi.',
          },
        ],
        faq: [
          {
            q: 'Bagaimana mengganti email saya?',
            a: 'Email tidak bisa diubah sendiri dari halaman profil. Hubungi admin untuk meminta penggantian. Email di kartu Data guru adalah email data kepegawaian, bukan email untuk masuk.',
          },
          {
            q: 'Saya lupa kata sandi saat ini, bagaimana mengganti?',
            a: 'Keluar dulu, lalu di halaman masuk klik Lupa kata sandi. Kode 6 digit dikirim ke email Anda dan berlaku 10 menit; dengan kode itu Anda bisa membuat kata sandi baru.',
          },
          {
            q: 'Kenapa saya tiba-tiba keluar dari perangkat lain?',
            a: 'Itu terjadi setelah kata sandi diganti, atau bila Anda atau admin mengeluarkan perangkat itu dari daftar perangkat. Masuk lagi dengan kata sandi yang baru.',
          },
          {
            q: 'Muncul perangkat tak dikenal di daftar, apakah akun saya diretas?',
            a: 'Belum tentu: perangkat lama atau peramban yang pernah Anda pakai juga tampil. Bila ragu, keluarkan semua perangkat lain lalu ganti kata sandi.',
          },
        ],
      },
      en: {
        title: 'My profile: name, password, and devices',
        summary: 'Change your name, update your password, and sign out devices you do not recognise.',
        forWho: 'Everyone with an account, whatever their role.',
        sections: [
          {
            heading: 'Opening your profile',
            body: 'Your profile is in the menu that opens when you click your name at the top right.',
            steps: ['Click your name or initials at the top right.', 'Choose My profile.'],
            href: '/profile',
          },
          {
            heading: 'Changing your name',
            body: 'Your name appears in the member list and at the top of the page. Your email is used to sign in and cannot be changed here.',
            steps: [
              'In the Profile card, edit the Full name field.',
              'Click Save name. The button only turns on once the name has changed.',
            ],
            tip: 'A name needs at least 2 letters.',
          },
          {
            heading: 'Updating your teacher data',
            body: 'If your account is linked to a teacher record at this school, a Teacher data card appears below the Profile card. It holds the staff data used on report cards, letters, and school documents, separate from your sign-in profile. The card does not appear for accounts that are not linked to a teacher record.',
            steps: [
              'In the Teacher data card, correct what is needed: name (without titles), title prefix, title suffix, NUPTK, NIK, gender, religion, place and date of birth, highest education, phone, email, or address.',
              'Click Save teacher data.',
            ],
            tip: 'NIP and status are shown only. The school admin sets them.',
            warning:
              'The NIK and phone on this card are also used to sign in and to recover your account. Make sure the number is right, because recovery codes can be sent to it.',
          },
          {
            heading: 'Changing your password',
            body: 'You must enter your current password before changing it. The new password needs at least 12 characters.',
            steps: [
              'In the Change password card, fill in Current password.',
              'Fill in New password, then repeat it in Repeat new password.',
              'Click Save password.',
            ],
            tip: 'A long phrase that is easy to remember, such as four random words, is safer than one word with numbers.',
            warning:
              'Once the password is changed, every other device signed in to your account is signed out automatically. The device you are using stays signed in.',
          },
          {
            heading: 'Signing out a device you do not recognise',
            body: 'The Signed-in devices card lists every device still signed in to your account, with its browser, system, sign-in time, and network address.',
            steps: [
              'Look through the list. The device you are using is marked This device.',
              'Click Sign out on any device you do not recognise.',
              'To sign out all of them at once, click Sign out all other devices.',
            ],
            warning:
              'If you see a device you do not recognise, sign it out and change your password right away.',
          },
        ],
        faq: [
          {
            q: 'How do I change my email?',
            a: 'You cannot change your email yourself from the profile page. Ask an administrator to change it. The email on the Teacher data card is the staff record email, not the sign-in email.',
          },
          {
            q: 'I forgot my current password. How do I change it?',
            a: 'Sign out, then click Forgot password on the sign-in page. A 6-digit code is sent to your email and is valid for 10 minutes; with it you can create a new password.',
          },
          {
            q: 'Why was I suddenly signed out on another device?',
            a: 'That happens after the password is changed, or when you or an administrator signed that device out of the list. Sign in again with the new password.',
          },
          {
            q: 'An unknown device is in the list. Has my account been hacked?',
            a: 'Not necessarily: old devices or browsers you used before also appear. If in doubt, sign out all other devices and change your password.',
          },
        ],
      },
      su: {
        title: 'Profil kuring: ngaran, kecap akses, jeung parangkat',
        summary:
          'Robah ngaran, ganti kecap akses, jeung kaluarkeun parangkat nu teu anjeun kenal tina akun anjeun.',
        forWho: 'Sakabéh pamaké nu boga akun, naon waé perananna.',
        sections: [
          {
            heading: 'Muka profil anjeun',
            body: 'Profil aya dina ménu nu muncul waktu anjeun ngaklik ngaran anjeun di juru katuhu luhur.',
            steps: ['Klik ngaran atawa inisial anjeun di juru katuhu luhur.', 'Pilih Profil kuring.'],
            href: '/profile',
          },
          {
            heading: 'Ngarobah ngaran',
            body: 'Ngaran kaciri dina daptar anggota jeung di luhureun kaca. Surélék dipaké pikeun asup jeung teu bisa dirobah di dieu.',
            steps: [
              'Dina kartu Profil, robah eusian Ngaran lengkep.',
              'Klik Simpen ngaran. Tombolna anyar aktip sanggeus ngaran robah.',
            ],
            tip: 'Ngaran sahenteuna 2 hurup.',
          },
          {
            heading: 'Ngarobah data guru anjeun',
            body: 'Upami akun anjeun nyambung ka data guru di sakola ieu, di handapeun kartu Profil mucunghul kartu Data guru. Eusina data kapagawéan nu dipaké dina rapor, surat, jeung dokumén sakola, misah ti profil login. Kartu ieu teu mucunghul pikeun akun nu teu nyambung ka data guru.',
            steps: [
              'Dina kartu Data guru, benerkeun eusian nu perlu: ngaran (tanpa gelar), gelar payun, gelar tukang, NUPTK, NIK, jenis kelamin, agama, tempat jeung tanggal lahir, pendidikan pamungkas, telepon, surélék, atawa alamat.',
              'Klik Simpen data guru.',
            ],
            tip: 'NIP jeung status ngan ditémbongkeun. Duanana diatur ku admin sakola.',
            warning:
              'NIK jeung telepon dina kartu ieu ogé dipaké pikeun asup jeung mulangkeun akun. Pastikeun nomerna bener, sabab kode pamulihan bisa dikirim ka nomer éta.',
          },
          {
            heading: 'Ngaganti kecap akses',
            body: 'Anjeun kudu ngeusian kecap akses ayeuna samemeh ngagantina. Kecap akses anyar sahenteuna 12 karakter.',
            steps: [
              'Dina kartu Ganti kecap akses, eusian Kecap akses ayeuna.',
              'Eusian Kecap akses anyar, tuluy ulang dina Ulang kecap akses anyar.',
              'Klik Simpen kecap akses.',
            ],
            tip: 'Kalimah panjang nu gampang diinget, upamana opat kecap acak, leuwih aman tibatan hiji kecap jeung angka.',
            warning:
              'Sanggeus kecap akses diganti, sakabéh parangkat séjén nu keur asup maké akun anjeun otomatis kaluar. Parangkat nu keur dipaké tetep asup.',
          },
          {
            heading: 'Ngaluarkeun parangkat nu teu dikenal',
            body: 'Kartu Parangkat nu keur asup nuduhkeun unggal parangkat nu masih asup maké akun anjeun, lengkep jeung panyungsi, sistem, waktu asup, jeung alamat jaringanna.',
            steps: [
              'Tenjo daptar parangkat. Parangkat nu keur dipaké dicirian Parangkat ieu.',
              'Klik Kaluarkeun dina parangkat nu teu anjeun kenal.',
              'Pikeun ngaluarkeun kabéhna sakaligus, klik Kaluarkeun sakabéh parangkat séjén.',
            ],
            warning: 'Lamun aya parangkat nu teu anjeun kenal, kaluarkeun tuluy geuwat ganti kecap akses.',
          },
        ],
        faq: [
          {
            q: 'Kumaha ngaganti surélék kuring?',
            a: 'Surélék teu bisa dirobah sorangan tina kaca profil. Hubungi admin pikeun menta diganti. Surélék dina kartu Data guru téh surélék data kapagawéan, lain surélék pikeun asup.',
          },
          {
            q: 'Poho kecap akses ayeuna, kumaha ngagantina?',
            a: 'Kaluar heula, tuluy dina kaca asup klik Poho kecap sandi. Kode 6 angka dikirim ka surélék anjeun sarta lumaku 10 menit; maké kode éta anjeun bisa nyieun kecap akses anyar.',
          },
          {
            q: 'Naha kuring ujug-ujug kaluar tina parangkat séjén?',
            a: 'Éta kajadian sanggeus kecap akses diganti, atawa lamun anjeun atawa admin ngaluarkeun parangkat éta tina daptar. Asup deui maké kecap akses anyar.',
          },
          {
            q: 'Aya parangkat teu dikenal dina daptar, naha akun kuring dibobol?',
            a: 'Teu salawasna: parangkat atawa panyungsi lawas nu kungsi dipaké ogé kaciri. Lamun ragu, kaluarkeun sakabéh parangkat séjén tuluy ganti kecap akses.',
          },
        ],
      },
    },
  },
  {
    slug: 'sign-in-recovery',
    icon: 'lock',
    tone: 'slate',
    group: 'access',
    text: {
      id: {
        title: 'Masuk dan pemulihan akun',
        summary:
          'Masuk dengan email atau NIK, dan pulihkan akun lewat email atau WhatsApp bila lupa kata sandi.',
        forWho: 'Semua pengguna: staf, guru, wali murid, dan murid.',
        sections: [
          {
            heading: 'Masuk dengan email atau NIK',
            body: 'Halaman masuk hanya punya satu isian: Email atau NIK. Isi salah satunya, lalu kata sandi. Bila ada yang salah, pesan yang tampil selalu sama (Identitas atau kata sandi salah) supaya orang lain tidak bisa menebak akun.',
            steps: [
              'Buka halaman masuk.',
              'Isi email atau NIK (16 digit) pada isian pertama.',
              'Isi kata sandi, lalu klik Masuk.',
            ],
            tip: 'NIK murid, guru, dan wali bisa dipakai bila akunnya sudah terhubung (murid dan wali lewat tautan portal, guru lewat akun login guru) dan NIK itu cocok dengan tepat satu akun. Bila NIK yang sama cocok dengan lebih dari satu akun, masuk dengan NIK tidak berfungsi; masuklah dengan email.',
          },
          {
            heading: 'Akun di lebih dari satu sekolah: pilih tujuan setelah masuk',
            body: 'Bila akun Anda terhubung ke lebih dari satu tempat (misalnya wali murid dengan anak di dua sekolah, guru di dua sekolah, admin beberapa unit, atau staf platform yang juga anggota sekolah), setelah masuk Anda melihat layar Pilih tujuan. Pilih salah satu: konsol platform, portal pemilik lembaga, atau sekolah. Tujuan yang terakhir dibuka tampil paling atas dengan label Terakhir dibuka. Bila hanya ada satu tujuan, Anda langsung dibawa ke sana tanpa layar pilihan.',
            tip: 'Untuk pindah tujuan kapan saja, pakai menu nama sekolah di bagian atas sidebar (Pindah ke). Pilihan terakhir diingat di peramban ini; di perangkat lain layar pilihan tampil seperti biasa.',
          },
          {
            heading: 'Lupa kata sandi: pilih email atau WhatsApp',
            body: 'Anda bisa memulihkan akun sendiri. Setelah mengisi email atau NIK, sistem menampilkan pilihan pengiriman kode 6 digit. Email ditampilkan sebagian (misalnya ri***@gmail.com). WhatsApp hanya tampil bila ada nomor HP, yaitu HP akun atau, bila akun belum punya, HP guru, wali, atau murid yang terhubung (urutan: akun, guru, wali, murid), dengan petunjuk 4 angka pertama dan 3 angka terakhir (misalnya 6281****789).',
            steps: [
              'Di halaman masuk, klik Lupa kata sandi?.',
              'Isi email atau NIK, lalu klik Lanjut.',
              'Pilih Email atau WhatsApp. Kode 6 digit dikirim ke sana dan berlaku 10 menit.',
              'Masukkan kode, lalu klik Verifikasi kode.',
              'Isi kata sandi baru dua kali, lalu klik Atur ulang kata sandi.',
            ],
            warning:
              'Kode salah 5 kali akan hangus, dan kode baru baru bisa diminta setelah 60 detik. Setelah kata sandi diganti, semua perangkat yang sedang masuk dikeluarkan.',
          },
          {
            heading: 'Bila pilihan pengiriman tidak muncul',
            body: 'Layar akan berkata bahwa pilihan tampil jika data ditemukan. Penyebabnya bisa isian yang salah ketik, NIK yang belum terhubung ke akun, atau NIK yang cocok dengan lebih dari satu akun. Coba dengan email. Bila tetap tidak berhasil, hubungi admin sekolah.',
            tip: 'Admin sekolah perlu mengisi NIK, nomor HP, dan email murid, guru, atau wali dengan benar; data itu dipakai untuk masuk dan pemulihan akun. Saringan Belum punya NIK di daftar Murid, Guru, dan Data wali membantu melengkapinya. Halaman Data wali memperlihatkan wali mana yang NIK, HP, atau emailnya masih kosong sehingga belum bisa masuk atau memulihkan akun.',
          },
        ],
        faq: [
          {
            q: 'Kode tidak sampai ke email.',
            a: 'Periksa folder spam dan pastikan email benar. Tunggu hitungan mundur selesai, lalu klik Kirim ulang kode. Anda juga bisa memilih WhatsApp bila tersedia.',
          },
          {
            q: 'Mengapa WhatsApp tidak tampil sebagai pilihan?',
            a: 'Pilihan itu hanya tampil bila ada nomor HP (milik akun, atau milik guru, wali, atau murid yang terhubung) dan layanan WhatsApp sedang aktif. Isi nomor HP di Profil saya atau minta admin sekolah melengkapi data Anda, lalu coba lagi.',
          },
          {
            q: 'Apakah NIK saya aman dipakai untuk masuk?',
            a: 'NIK hanya dipakai untuk mengenali akun dan tidak pernah ditampilkan kembali di layar maupun disimpan di catatan sistem. Tetap jaga kata sandi Anda.',
          },
        ],
      },
      en: {
        title: 'Signing in and account recovery',
        summary:
          'Sign in with an email or national ID (NIK), and recover the account by email or WhatsApp if you forget the password.',
        forWho: 'All users: staff, teachers, guardians, and students.',
        sections: [
          {
            heading: 'Sign in with an email or NIK',
            body: 'The sign-in page has a single field: Email or national ID (NIK). Fill in one of them, then the password. If anything is wrong the message is always the same (Incorrect identity or password) so nobody can guess which accounts exist.',
            steps: [
              'Open the sign-in page.',
              'Enter an email or NIK (16 digits) in the first field.',
              'Enter the password, then click Sign in.',
            ],
            tip: 'The NIK of a student, teacher, or guardian works once the account is linked (students and guardians through the portal link, teachers through the teacher login account) and the NIK matches exactly one account. If the same NIK matches more than one account, signing in with the NIK does not work; use the email instead.',
          },
          {
            heading: 'An account in more than one school: choose where to go after signing in',
            body: 'If your account is linked to more than one place (for example a guardian with children in two schools, a teacher in two schools, an admin of several units, or platform staff who also belong to a school), you see a Choose where to go screen after signing in. Pick one: the platform console, the foundation owner portal, or a school. The destination you opened last is listed first with a Last opened label. If there is only one destination you are taken straight there, with no chooser.',
            tip: 'To switch at any time, use the school name menu at the top of the sidebar (Switch to). The last choice is remembered in this browser; on another device the chooser appears as usual.',
          },
          {
            heading: 'Forgot your password: choose email or WhatsApp',
            body: 'You can recover the account yourself. After you enter an email or NIK, the system shows where the 6-digit code can be sent. The email is partly hidden (for example ri***@gmail.com). WhatsApp appears only when a phone number exists: the account phone or, if the account has none, the phone of the linked teacher, guardian, or student (in that order: account, teacher, guardian, student), with a clue of the first 4 and last 3 digits (for example 6281****789).',
            steps: [
              'On the sign-in page, click Forgot password?.',
              'Enter an email or NIK, then click Continue.',
              'Choose Email or WhatsApp. The 6-digit code is sent there and is valid for 10 minutes.',
              'Enter the code, then click Verify code.',
              'Enter the new password twice, then click Reset password.',
            ],
            warning:
              'A code that is entered wrongly 5 times expires, and a new code can be requested only after 60 seconds. After the password changes, every signed-in device is signed out.',
          },
          {
            heading: 'When no delivery options appear',
            body: 'The screen says the options appear if the details match an account. This can happen because of a typo, a NIK that is not linked to an account, or a NIK that matches more than one account. Try the email. If it still fails, contact the school admin.',
            tip: 'School admins should fill in the NIK, phone number, and email of students, teachers, or guardians correctly; they are used for signing in and for account recovery. The No NIK yet filter on the Students, Teachers, and Guardians lists helps complete them. The Guardians page shows which guardians still have no NIK, phone, or email, so they cannot sign in or recover the account yet.',
          },
        ],
        faq: [
          {
            q: 'The code did not reach my email.',
            a: 'Check the spam folder and make sure the email is right. Wait for the countdown, then click Resend code. You can also pick WhatsApp when it is available.',
          },
          {
            q: 'Why is WhatsApp not offered?',
            a: 'It appears only when a phone number exists (on the account, or on the linked teacher, guardian, or student) and the WhatsApp service is on. Add your phone number in My profile or ask the school admin to complete your details, then try again.',
          },
          {
            q: 'Is it safe to use my NIK to sign in?',
            a: 'The NIK is only used to recognise the account. It is never shown back on screen or written to the system logs. Still keep your password private.',
          },
        ],
      },
      su: {
        title: 'Asup jeung mulihkeun akun',
        summary:
          'Asup maké surélék atawa NIK, tuluy mulihkeun akun ngaliwatan surélék atawa WhatsApp lamun poho kecap sandi.',
        forWho: 'Sakabéh pamaké: staf, guru, wali murid, jeung siswa.',
        sections: [
          {
            heading: 'Asup maké surélék atawa NIK',
            body: 'Kaca asup ngan boga hiji eusian: Surélék atawa NIK. Eusian salah sahijina, tuluy kecap sandi. Lamun aya nu lepat, pesen nu mucunghul sok sarua (Identitas atawa kecap akses lepat) supaya batur teu bisa nebak akun.',
            steps: [
              'Buka kaca asup.',
              'Eusian surélék atawa NIK (16 angka) dina eusian kahiji.',
              'Eusian kecap sandi, tuluy klik Lebet.',
            ],
            tip: 'NIK murid, guru, jeung wali bisa dipaké lamun akunna geus nyambung (murid jeung wali lewat tumbu portal, guru lewat akun asup guru) sarta NIK éta cocog jeung persis hiji akun. Lamun NIK nu sarua cocog jeung leuwih ti hiji akun, asup maké NIK teu tiasa jalan; asup maké surélék.',
          },
          {
            heading: 'Akun di leuwih ti hiji sakola: pilih tujuan sanggeus lebet',
            body: 'Upami akun anjeun nyambung ka leuwih ti hiji tempat (upamana wali murid nu murid di dua sakola, guru di dua sakola, admin sababaraha unit, atawa staf platform nu ogé anggota sakola), sanggeus lebet anjeun nempo layar Pilih tujuan. Pilih salah sahiji: konsol platform, portal nu gaduh lembaga, atawa sakola. Tujuan nu pamungkas dibuka aya di luhur kalayan labél Pamungkas dibuka. Upami ngan aya hiji tujuan, anjeun langsung dibawa ka dinya tanpa layar pilihan.',
            tip: 'Pikeun pindah iraha waé, paké ménu ngaran sakola di luhur sidebar (Pindah ka). Pilihan pamungkas diinget dina panyungsi ieu; dina parangkat séjén layar pilihan tampil siga biasa.',
          },
          {
            heading: 'Poho kecap sandi: pilih surélék atawa WhatsApp',
            body: 'Anjeun bisa mulihkeun akun sorangan. Sanggeus ngeusian surélék atawa NIK, sistem mintonkeun kamana kode 6 angka bisa dikirim. Surélék dipintonkeun sabagian (upamana ri***@gmail.com). WhatsApp ngan mucunghul lamun aya nomer HP, nyaéta HP akun atawa, lamun akun acan boga, HP guru, wali, atawa murid nu nyambung (urutan: akun, guru, wali, murid), jeung pituduh 4 angka mimiti jeung 3 angka tungtung (upamana 6281****789).',
            steps: [
              'Dina kaca asup, klik Poho kecap sandi?.',
              'Eusian surélék atawa NIK, tuluy klik Teraskeun.',
              'Pilih Surélék atawa WhatsApp. Kode 6 angka dikirim ka dinya sarta lumaku 10 menit.',
              'Asupkeun kode, tuluy klik Pariksa kode.',
              'Eusian kecap sandi anyar dua kali, tuluy klik Reset kecap sandi.',
            ],
            warning:
              'Kode nu salah 5 kali bakal hangus, sarta kode anyar ngan bisa dipénta sanggeus 60 detik. Sanggeus kecap sandi diganti, sakabéh parangkat nu keur asup dikaluarkeun.',
          },
          {
            heading: 'Lamun pilihan pangiriman teu mucunghul',
            body: 'Layar bakal nyebutkeun yén pilihan mucunghul lamun data kapanggih. Panyababna bisa salah ngetik, NIK nu acan nyambung ka akun, atawa NIK nu cocog jeung leuwih ti hiji akun. Cobaan maké surélék. Lamun tetep gagal, hubungi admin sakola.',
            tip: 'Admin sakola kudu ngeusian NIK, nomer HP, jeung surélék murid, guru, atawa wali bener-bener; data éta dipaké pikeun asup jeung mulihkeun akun. Saringan Acan boga NIK dina daptar Murid, Guru, jeung Data wali mantuan ngalengkepanana. Kaca Data wali nuduhkeun wali mana nu NIK, HP, atawa surélékna masih kosong, jadi acan bisa asup atawa mulihkeun akun.',
          },
        ],
        faq: [
          {
            q: 'Kode teu nepi ka surélék.',
            a: 'Pariksa polder spam jeung pastikeun surélék bener. Antosan itungan mundur réngsé, tuluy klik Kirim deui kode. Anjeun ogé bisa milih WhatsApp lamun sayogi.',
          },
          {
            q: 'Naha WhatsApp teu mucunghul salaku pilihan?',
            a: 'Éta ngan mucunghul lamun aya nomer HP (dina akun, atawa dina guru, wali, atawa murid nu nyambung) jeung layanan WhatsApp keur aktif. Eusian nomer HP dina Profil kuring atawa menta admin sakola ngalengkepan data Anjeun, tuluy cobaan deui.',
          },
          {
            q: 'Naha aman maké NIK kuring pikeun asup?',
            a: 'NIK ngan dipaké pikeun ngenalan akun sarta teu pernah ditémbongkeun deui dina layar atawa ditulis dina catetan sistem. Tetep jaga kecap sandi anjeun.',
          },
        ],
      },
    },
  },
];
