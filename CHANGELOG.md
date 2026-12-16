# Riwayat versi

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan penomoran [SemVer](https://semver.org/lang/id/):
`MAJOR.MINOR.PATCH`. Naik PATCH untuk perbaikan, MINOR untuk fitur baru yang tetap kompatibel, MAJOR untuk perubahan yang
memutus kompatibilitas. Produksi hanya berubah saat tag `vX.Y.Z` dikirim; tulis bagian versinya di sini lebih dulu.

Cara merilis: tulis bagian baru di bawah "Belum dirilis" lalu ganti judulnya menjadi `## [x.y.z] - tanggal`, kemudian
`pnpm release x.y.z` dan `git push edusync HEAD:main vx.y.z`.

## [0.45.1] - 2026-12-16

### Diperbaiki

- Pelengkap rapor: label "Nama Peserta Didik" dan "NISN / NIS" di sampul rata tengah, sejajar dengan isinya.

## [0.45.0] - 2026-12-16

### Ditambahkan

- Pelengkap rapor (PDF) di dialog Unduh rapor: sampul dengan logo kop sekolah, identitas sekolah, identitas peserta didik,
  serta keterangan pindah keluar dan masuk yang terisi dari data mutasi; lima halaman per murid.
- Data murid: status dalam keluarga, anak ke-, sekolah asal, diterima di kelas, dan tanggal diterima, lewat form, impor,
  dan ekspor Excel. Pendaftar SPMB yang didaftarkan sebagai murid membawa sekolah asalnya.
- Panel platform: jadikan format dokumen sebuah sekolah (tata letak rapor, rapor sementara, dan gaya kop, tanpa nama,
  logo, atau alamat) sebagai template bawaan untuk sekolah yang mendaftar sesudahnya.

## [0.44.0] - 2026-12-16

### Diubah

- Tempat memasukkan mapel ke kelas diperjelas: tombol di Kelas, Guru pengampu menjadi "Tambah mapel ke kelas ini",
  tombol di Struktur mapel menjadi "Isi JP mapel lain", dan bantuan Struktur mapel menyebut bahwa halaman itu hanya
  mengatur JP.

## [0.43.0] - 2026-12-16

### Diubah

- Halaman Kelas, Guru pengampu: satu baris per mapel (mapel struktur kurikulum tingkat/jurusan kelas, urut seperti
  rapor) dengan pilihan guru langsung yang tersimpan seketika, ringkasan mapel yang sudah berpengampu, guru pendamping
  sebagai label yang bisa dilepas, isi semua mapel kosong dengan satu guru (semua jenjang), dan tambah mapel di luar
  struktur kurikulum.

## [0.42.0] - 2026-12-16

### Diubah

- Rapor, leger, rekap nilai, dan kesiapan rapor mengurutkan mapel menurut kolom Urutan di bank data mapel (lalu nama),
  sehingga urutannya bisa disamakan dengan e-Rapor. Sebelumnya urut nama.

## [0.41.0] - 2026-12-16

### Ditambahkan

- Dialog Unduh rapor: pilih tanggal cetak untuk Rapor dan Rapor sekolah, sama seperti rapor sementara. Tanggal ini
  tampil di baris tempat-tanggal tanda tangan; bawaannya hari ini.

## [0.40.1] - 2026-12-15

### Diubah

- Halaman rapor: rapor sementara menjadi pilihan di dialog Unduh (sekelas dan per siswa), bersama Rapor, Rapor sekolah,
  dan Leger; tombol dan menu rapor sementara yang terpisah dihapus.

## [0.40.0] - 2026-12-15

### Ditambahkan

- Guru: gelar depan dan gelar belakang (form guru, profil guru, impor). Nama bergelar dipakai di semua tampilan dan
  dokumen: rapor, leger, jadwal, ujian, pesan, dan pemilih guru.
- Rapor: jumlah sakit, izin, dan tanpa keterangan bisa diisi tangan per siswa di dialog Catatan rapor
  (`PUT /v1/report-cards/attendance`), menggantikan hitungan absensi harian di rapor dan leger.

### Diubah

- Halaman rapor: satu tombol Unduh dengan pilihan Rapor, Rapor sekolah (dulu "rapor pilih mapel"), dan Leger; boleh
  memilih beberapa sekaligus, juga per siswa.
- Rapor dan leger mencantumkan mapel yang diampu di kelas walau belum dinilai (nilai kosong), supaya kelihatan mana
  yang belum diisi. Finalisasi memperingatkan nilai belum lengkap untuk mapel itu.

## [0.39.0] - 2026-12-15

### Ditambahkan

- `GET /v1/academic-years/{id}/mapping` (izin `class:read`): tingkat dan jurusan tiap kelas, pasangan kelas–mapel yang
  diampu, dan struktur kurikulum satu tahun ajaran.

### Diubah

- Pilihan tingkat, jurusan, kelas, dan mapel saling menyaring: struktur mapel (jurusan per tingkat; mapel lain dilipat),
  KKTP, aturan pilihan mapel, nilai (mapel per kelas, juga untuk admin), perangkat ajar, ujian (kelas per mapel), bank
  soal dan impornya (tingkat per mapel), serta penugasan kelas (mapel struktur kurikulum di atas, yang sudah diampu
  disembunyikan). Hasil saringan kosong kembali ke daftar penuh; nilai tersimpan tetap terlihat.

## [0.38.0] - 2026-12-15

### Dihapus

- Alat "Gabungkan mapel" (v0.37.0) beserta `POST /v1/subjects/merge/preview` dan `POST /v1/subjects/merge`. Memindahkan data
  antarmapel tidak menjangkau ujian, bank soal, alokasi JP, dan kirim nilai ujian (yang mengembalikan penilaian ke mapel
  ujian). Untuk mapel kelompok e-Rapor pakai label gabungan rapor di struktur kurikulum (v0.10.0): mapel, perangkat ajar,
  penilaian, ujian, dan jadwal tetap per mapel, sedangkan rapor, leger, transkrip, dan portal menampilkannya sebagai satu baris.

## [0.37.1] - 2026-12-15

### Diperbaiki

- Gabungkan mapel: nama ATP tidak lagi diberi akhiran nama mapel asal bila namanya sudah memuat nama mapel itu
  (sebelumnya muncul akhiran ganda, mis. "ATP Sistem Komputer Kelas X – Sistem Komputer").

## [0.37.0] - 2026-12-15

### Ditambahkan

- Mata pelajaran: alat "Gabungkan mapel" untuk mapel kelompok e-Rapor SMK (mis. Dasar-Dasar TJKT, Konsentrasi Keahlian).
  Mapel sebaran per kelas terpilih digabung ke satu mapel dengan pola pengampu bersama: guru mapel asal menjadi pengampu
  bersama (bagian = nama mapel asal), penilaian beserta skor pindah dengan `partLabel` = nama mapel asal, jadwal, capaian TP,
  remedial/pengayaan, dan deskripsi rapor ikut pindah; CP/TP, ATP, KKTP, dan modul ajar mapel asal pada fase/tingkat kelas
  itu pindah ke mapel tujuan. Ujian, bank soal, dan alokasi JP tidak diubah. Ditolak bila ada rapor final, penilaian
  terkunci, deskripsi rapor bentrok, atau mapel asal masih dipakai kelas lain di fase yang sama. Endpoint baru
  `POST /v1/subjects/merge/preview` dan `POST /v1/subjects/merge` (izin `subject:manage` dan `class:manage`).

## [0.36.1] - 2026-12-15

### Diperbaiki

- Templat WhatsApp sekolah yang masih bertekskan bawaan lama kini benar-benar diperbarui ke bentuk kartu. Migrasi SQL 0147
  tidak menyentuh baris apa pun karena tabel `msg_template` ber-RLS; pembaruan dipindah ke langkah koneksi platform di
  `migrate.ts` (`upgradeLegacyTemplates`, idempoten).

## [0.36.0] - 2026-12-15

### Diubah

- Email: semua email Edusync memakai tampilan HTML bermerek (kepala hijau toska, judul, catatan kaki). Kode sekali
  pakai tampil besar dalam kotak, tautan menjadi tombol; versi teks polos tetap ikut dikirim.
- WhatsApp: templat bawaan notifikasi otomatis dan pesan langsung berbentuk kartu (judul tebal, rincian per baris,
  penutup). Migrasi 0147 memperbarui templat sekolah yang masih sama persis dengan teks bawaan lama.

## [0.35.0] - 2026-12-14

### Ditambahkan

- Pengaturan rapor: tab "Rapor sekolah" untuk memilih mapel rapor sekolah sekali untuk semua guru. Jendela "Unduh rapor
  pilih mapel" langsung tercentang sesuai pengaturan dan masih bisa diubah per unduhan. Endpoint baru
  `GET/PUT /v1/report-cards/settings/school-report`; kolom `report_setting.school_report_subjects` (migrasi 0146).

### Diubah

- Pilihan mapel unduhan rapor sekolah tidak lagi disimpan di browser; sumbernya pengaturan sekolah.

## [0.34.0] - 2026-12-14

### Ditambahkan

- Rapor: menu kelas "Unduh rapor pilih mapel (PDF)" untuk mencetak rapor sekolah sekelas berisi kelompok mapel dan mapel
  yang dipilih saja (misalnya mapel yang tidak masuk e-Rapor). Pilihan disimpan per sekolah di browser, dan peringkat
  tidak dicetak karena dihitung dari semua mapel.

## [0.33.0] - 2026-12-14

### Ditambahkan

- Absensi per jam pelajaran: status baru Hadir terlambat (`late`) selain hadir, izin, sakit, dan alpa. Laporan absensi
  serta ekspor Excel/PDF menghitung jam terlambat terpisah (`lessons.late`), dan terlambat tidak dihitung bolos.

## [0.32.0] - 2026-12-12

### Ditambahkan

- Paginasi di daftar dan tabel: 25 baris per halaman dengan pilihan 10/25/50/100, tampil bila data lebih dari 10 baris.
  Komponen daftar bersama membagi halaman sendiri, dan tabel lain seperti penilaian, rekap absensi, ekstrakurikuler,
  laporan keuangan, kartu rapor, ujian, kelas, mapel, pengumuman, dan UKK ikut dibagi. Ringkasan dan "pilih semua"
  tetap menghitung seluruh data. Lembar input nilai dan absensi, grid matriks (legger, rekap, jadwal), serta daftar
  yang sudah dipaginasi server tidak berubah.

## [0.31.1] - 2026-12-12

### Diperbaiki

- Penilaian: setelah nilai disimpan, Legger dan Rapor ikut dimuat ulang, sehingga kembali ke halaman itu (misalnya lewat
  tombol Back di HP) langsung menampilkan nilai terbaru tanpa perlu refresh.

## [0.31.0] - 2026-12-12

### Ditambahkan

- Aturan KKTP: saat menambah KKTP untuk lebih dari satu mapel atau kelas (tingkat), isiannya disimpan sebagai satu aturan
  bernama yang tampil satu baris di daftar dan cukup diubah atau dihapus sekali untuk semua mapel dan kelasnya; mapel
  dan kelas punya pilihan pilih semua. Endpoint baru `GET/POST /v1/achievement-criteria/rules` dan
  `PUT/DELETE /v1/achievement-criteria/rules/{id}`; baris KKTP membawa `ruleId` dan `ruleName`, dan mengubah atau
  menghapus satu baris milik aturan ditolak 409 `criteria_in_rule`. Migrasi 0145 menggabungkan salinan KKTP angka yang
  sama persis di banyak mapel menjadi satu aturan; KKM efektif tidak berubah.
- Penilaian ekstrakurikuler: grid bisa disaring per kelas; `GET /v1/extracurriculars/{id}/assessments` kini membawa
  `className`.

## [0.30.1] - 2026-12-12

### Ditambahkan

- Ekstrakurikuler: dialog **Tambah anggota** punya centang **Pilih semua yang tampil** (melewati murid yang sudah
  anggota), dan tabel anggota bisa disaring per kelas.

## [0.30.0] - 2026-12-12

### Ditambahkan

- Perangkat ajar bisa dicetak sebagai PDF berkop sekolah dengan kolom tanda tangan kepala sekolah dan guru: tombol
  **Cetak ATP, Prota, Promes (PDF)** di ATP (satu berkas berisi ATP, Program Tahunan, dan Program Semester per bulan dan
  minggu, dihitung dari minggu dan JP di ATP) serta **Cetak PDF** di menu tiap modul ajar. Dibuat di browser; tidak ada
  endpoint baru.

## [0.29.1] - 2026-12-12

### Diubah

- Ekspor untuk e-Rapor (Ketercapaian TP): baris murid diurutkan menurut nama (A–Z) agar mudah disalin ke templat
  e-Rapor, dan baris uraian TP (baris 4) disembunyikan supaya kepala tabel tidak terlalu tinggi; kode TP tetap di baris 3
  dan murid tetap mulai di baris 5.

## [0.29.0] - 2026-12-12

### Ditambahkan

- Penilaian, tab Ketercapaian TP: tombol **Buka proteksi templat e-Rapor**. Guru memilih templat impor nilai dari
  e-Rapor yang terkunci, lalu Edusync mengunduh salinan yang proteksi sheet-nya dibuka agar nilai bisa ditempel sekaligus.
  Berkas diproses di browser, tidak diunggah; isi, format, dan dropdown templat tidak diubah.

## [0.28.0] - 2026-12-12

### Ditambahkan

- Perangkat ajar: **elemen CP** (opsional, mis. "Bilangan" atau "Proses bisnis"). Isian Elemen di form CP menyarankan
  elemen yang sudah dipakai mapel itu; kartu CP menampilkan lencana elemen, dan CP diurutkan per elemen di dalam fase.
  Mengubah elemen tidak membuat versi baru CP. Endpoint CP kini menerima dan mengirim `element`. Migrasi
  `0144_outcome_element` menambah kolom `learning_outcome.element`.

## [0.27.1] - 2026-12-11

### Ditambahkan

- Kop: pilihan "Nama sekolah huruf kapital" agar hanya nama sekolah yang kapital, sementara alamat dan kontak tetap huruf
  biasa (`uppercaseName`, opsional; kop yang sudah tersimpan tidak berubah).

## [0.27.0] - 2026-12-11

### Ditambahkan

- **Kop sekolah** diatur sekali di Pengaturan sekolah, tab Kop (baris di atas nama sekolah, isi dari identitas atau baris
  sendiri, posisi logo, logo kedua, kapital, garis bawah), dengan pratinjau. Endpoint baru `PUT /v1/school/kop`; identitas
  sekolah kini memuat `kop`. Migrasi `0143_school_kop` menambah kolom `school_identity.kop`.
- Rapor, rapor sementara, lembar ujian, dan templat SKL bisa memilih kop sekolah atau kop sendiri; surat dan kwitansi
  memakai kop sekolah.

### Diubah

- Pengaturan rapor kini bertab: Umum, Deskripsi, Rapor, Rapor sementara, dan SMK. Designer menyatu dengan pengaturan isi:
  templat rapor sementara (kolom nilai, judul, tempat) dan pilihan kokurikuler/tanggapan orang tua diatur di tab yang sama
  dengan tata letak dan pratinjaunya. `/report-cards/designer` diarahkan ke tab tersebut.
- Rapor dan lembar ujian yang kopnya belum pernah diatur mengikuti kop sekolah; yang sudah diatur tetap memakai kop sendiri.

### Diperbaiki

- Tanda tangan tunggal di PDF SKL tidak lagi menyempit menjadi satu kata per baris.

## [0.26.0] - 2026-12-11

### Ditambahkan

- **Designer rapor** lebih fleksibel, untuk rapor hasil belajar dan rapor sementara: jenis huruf (Helvetica, Times, Courier),
  warna latar dan teks judul tabel, judul dan kop huruf kapital, posisi logo sekolah (kiri, kanan, atas) dan logo kedua
  (mis. logo yayasan), baris identitas murid (urutan, sembunyikan, judul, satu atau dua kolom), serta sampai 5 tabel isian
  tetap buatan sekolah (mis. keterangan predikat) yang bisa diletakkan di antara bagian lain.

### Diubah

- `PUT /v1/report-cards/settings` menerima body sampai 2 MB (logo kedua disimpan di tata letak).

## [0.25.0] - 2026-12-11

### Ditambahkan

- **Designer rapor** (Pengaturan rapor > Designer rapor) dengan pratinjau PDF langsung, untuk rapor hasil belajar dan
  rapor sementara: kertas (A4/F4/Letter), margin, ukuran huruf, kop (logo, baris yayasan, isi dari identitas sekolah atau
  baris sendiri, garis bawah), urutan/judul/sembunyi tiap bagian, kolom tabel nilai beserta lebarnya, serta urutan dan
  judul penanda tangan. Unduhan staf dan portal orang tua memakai tata letak yang sama. `reportLayout` di pengaturan
  rapor, `interimTemplate.layout`, dan `print` pada dokumen rapor portal. Migrasi 0142.

### Diubah

- Penanda tangan rapor sementara diatur di designer (templat lama tetap terbaca).
- Tabel rapor tidak lagi memenggal kata di tengah.

## [0.24.1] - 2026-12-11

### Ditambahkan

- Rapor sementara bisa diunduh per murid dari menu baris di halaman Rapor.

## [0.24.0] - 2026-12-11

### Ditambahkan

- **Kunci nilai** per penilaian (menu baris: Kunci nilai). Selama terkunci, simpan skor, ubah/hapus penilaian, dan kirim
  ulang hasil ujian ditolak 409 `assessment_locked`; lembar nilai hanya-baca. **Buka kunci** wajib password akun
  (`POST /v1/assessments/:id/unlock`, salah: 400 `invalid_password`). Migrasi 0140.
- **Rapor sementara**: templat per sekolah di Pengaturan rapor (1-6 kolom komponen penilaian berurutan dengan judul
  kolom sendiri, tiga baris judul, judul kelompok mapel, tanda tangan wali kelas/kepala sekolah/orang tua, tempat).
  Tombol **Rapor sementara** di halaman Rapor mencetak PDF satu kelas, satu halaman per murid; mapel dikelompokkan
  menurut kelompok mapel sistem. Endpoint `GET /v1/report-cards/interim`; templat lewat `interimTemplate` di pengaturan
  rapor. Migrasi 0141.

### Diubah

- Form mata pelajaran: centang **Muatan lokal** disembunyikan; penandanya mengikuti **Jenis mapel**.

## [0.23.0] - 2026-12-11

### Diubah

- Pemilih TP di formulir penilaian hanya menampilkan TP dari ATP terbit untuk tingkat kelas, tahun ajaran, dan semester
  terpilih (item ATP tanpa semester ikut); centang **Tampilkan semua TP** untuk sisanya. Tanpa ATP, daftar tetap utuh.

## [0.22.0] - 2026-12-11

### Ditambahkan

- Ambang nilai penuh aturan e-Rapor bisa diatur sekolah di Pengaturan penilaian (kartu **Aturan impor e-Rapor**, bawaan
  100, rentang 1-100). Endpoint baru `PUT /v1/grading/erapor-rule`; tidak terkunci rapor final dan tidak ikut salinan beku.
  Migrasi 0139.

### Diperbaiki

- Radio keputusan TP pertama di Ketercapaian TP tampil kosong di layar lebar.

## [0.21.0] - 2026-12-11

### Ditambahkan

- **Ekspor untuk e-Rapor** di tab Ketercapaian TP: berkas Excel berisi NISN, nama, nilai rapor (dibulatkan), dan T/R tiap TP
  apa adanya, untuk disalin ke templat impor nilai e-Rapor. Respons ketercapaian TP kini membawa `nisn`.
- Tanda aturan e-Rapor per murid di Ketercapaian TP: nilai rapor di bawah 100 wajib punya minimal satu TP Belum tercapai,
  nilai 100 tidak boleh punya.

### Diubah

- Keputusan guru di Ketercapaian TP diisi langsung di sel (pilihan radio tersimpan saat dipilih, catatan tersimpan saat
  kolomnya ditinggalkan), tanpa jendela popup.

## [0.20.0] - 2026-12-11

### Ditambahkan

- **Predikat ikut KKTP**: tiap KKTP mapel boleh punya batas predikat A/B/C sendiri, dan Pengaturan penilaian punya pilihan
  **Batas predikat** (pakai batas sekolah, atau predikat ikut KKTP). Berlaku di rekap, rapor draf, dan portal; ikut
  salinan beku semester. Mapel gabungan rapor tetap memakai batas sekolah.
- **KKTP untuk banyak mapel sekaligus**: saat menambah kriteria, beberapa mapel bisa dicentang sekaligus, dengan pilihan
  mengganti KKTP yang sudah ada. Endpoint baru `POST /v1/achievement-criteria/bulk`.

## [0.19.1] - 2026-12-10

### Diperbaiki

- Menandai murid **Tidak hadir** di lembar nilai ujian tidak lagi menghapus jawabannya. Nilainya menjadi 0 dan tidak
  dikirim ke buku nilai selama tanda itu aktif; bila tanda dilepas, jawaban CBT dan skornya kembali seperti semula.

## [0.19.0] - 2026-12-09

### Ditambahkan

- Tombol **Ekspor TP e-Rapor** di editor ATP (Perangkat ajar): mengunduh TP satu ATP sebagai Excel berformat impor TP
  e-Rapor (No, Tingkat, Fase, Semester, Tujuan pembelajaran). Tingkat ditulis angka, semester 1/2, dan ada peringatan
  bila TP lebih dari 100 karakter. Dokumentasi Perangkat ajar diperbarui.

## [0.18.2] - 2026-12-09

### Diubah

- Menu **Perangkat ajar saya** berganti nama menjadi **Perangkat ajar**.
- Dokumentasi diperbarui (Indonesia, Inggris, Sunda): kartu Data guru di Profil, daftar cek kesiapan rapor, alasan
  WhatsApp terputus, dan email undangan yang terisi otomatis.

## [0.18.1] - 2026-12-09

### Diubah

- **Email undangan terisi otomatis** dari data orangnya: undangan akun guru (menu Guru → Akun login → Undang lewat
  email) dan undangan portal wali/siswa (Akun portal dan Data wali). Tetap bisa diubah sebelum dikirim.

## [0.18.0] - 2026-12-09

### Ditambahkan

- **Guru mengubah data gurunya sendiri** dari halaman Profil (kartu "Data guru", tampil bila akun tertaut ke data guru).
  NIP dan status tetap diatur admin. Rute baru `GET /v1/me/teacher` dan `PUT /v1/me/teacher`; perubahan dicatat sebagai
  `teacher.self_update`.
- **Alasan WhatsApp terputus** (dikeluarkan dari ponsel, sesi dipakai di tempat lain, atau galat koneksi) beserta waktunya
  ditampilkan di menu Notifikasi WhatsApp sampai akun tertaut lagi, dan ditulis ke log worker.

## [0.17.1] - 2026-12-08

### Diubah

- **Tampilan Penilaian di ponsel** dirapikan: tab satu baris yang bisa digeser, ringkasan statistik satu baris, judul
  penilaian dua baris, kolom catatan di lembar nilai dilipat sampai dibuka, Rekap menjadi satu baris per murid yang bisa
  diketuk untuk rincian komponen, Ketercapaian TP menampilkan satu TP sekaligus (dipilih lewat tombol TP) dengan satu baris
  per murid, dan daftar Remedial dilipat per murid.

## [0.17.0] - 2026-12-08

### Ditambahkan

- **Daftar cek kesiapan rapor** di halaman Rapor per kelas: mapel tanpa pengampu, pengampu yang belum punya akun, mapel
  tanpa penilaian sumatif (tidak akan muncul di rapor), dan ujian yang sudah dikerjakan tetapi hasilnya belum dikirim ke
  nilai. Rute baru `GET /v1/report-cards/readiness` (izin `report_card:read` + hak lihat kelas; modul `grades`).

## [0.16.0] - 2026-12-05

### Ditambahkan

- **Sakelar modul sekolah**: tab Modul di Pengaturan Sekolah untuk mematikan atau menyalakan modul berbayar milik
  sekolah. Modul yang dimatikan hilang dari menu, portal wali/siswa, rute API, dan halaman publik tanpa menghapus data
  atau mengubah langganan. Rute baru `GET /v1/school/modules` dan `PUT /v1/school/modules/{key}` (izin `school:manage`);
  migrasi 0137 menambah tabel `school_module_off`.
- **Absensi datang & pulang**: opsi "Semua kelas" untuk pengurus absensi dan petugas piket, serta tampilan ponsel baru
  (kartu per siswa, tombol besar, status jelas, pencarian menempel di atas).
- **Tab** untuk template notifikasi WhatsApp (satu tab per jenis pesan), Pengaturan Keuangan, Pengaturan Nilai, dan
  Pengaturan Sekolah agar tidak perlu menggulir panjang.
- **Konfirmasi hapus paket** di katalog platform.

### Diubah

- Portal wali/siswa menyembunyikan tab dan ringkasan Tahfidz bila modul Tahfidz tidak aktif.

## [0.15.0] - 2026-12-05

### Ditambahkan

- **Tautkan WhatsApp dengan kode**: selain memindai QR, admin dapat mengisi nomor WhatsApp sekolah lalu mengetik kode
  tautan 8 karakter di ponsel (Perangkat tertaut > Tautkan dengan nomor telepon saja). Kode diperbarui otomatis bila
  kedaluwarsa. `POST /v1/messaging/account/connect` menerima `phone` opsional; akun mengembalikan `pairingPhone` dan
  `pairingCode`.

## [0.14.1] - 2026-12-05

### Diperbaiki

- **Hubungkan WhatsApp** tidak lagi tertahan di "Menyambung" tanpa QR: worker memakai versi WhatsApp Web terbaru karena
  versi bawaan Baileys ditolak WhatsApp (405 Connection Failure).

## [0.14.0] - 2026-12-05

### Ditambahkan

- **Masa ujian**: acara kalender bertipe Ujian dapat mengatur jadwal pelajaran selama masa ujian (tetap, hanya jam yang
  bentrok dengan ujian, atau ganti seluruhnya), cakupan per tingkat, jenis ujian, serta jam terlambat dan pulang gerbang
  khusus. Jam pelajaran yang digantikan disembunyikan dari absensi per jam, jurnal, pemantauan, dan rekap; halaman absensi
  per jam menampilkan jadwal ujian hari itu.
- **Pengawas ujian**: penugasan pengawas per ruang (atau per kelas) per sesi dengan cek bentrok, halaman Tugas mengawas
  untuk guru, dan kehadiran ruang oleh pengawas. Endpoint baru `/v1/exam/periods`, `/v1/exam/proctors`.

### Diubah

- **Waktu ujian CBT dihitung sejak siswa mulai**: durasi penuh berlaku dari saat siswa menekan Mulai; jadwal ujian hanya
  membatasi kapan ujian boleh dimulai.

## [0.13.0] - 2026-12-02

### Diubah

- **Notifikasi WhatsApp masuk paket Dasar dan Akademik** (dan Lengkap) tanpa mengubah harga paket.
- **Isi situs Edusync disesuaikan dengan fitur yang ada**: klaim yang keliru dihapus, halaman modul memuat fitur
  sebenarnya serta paket yang mencakupnya; beranda menonjolkan notifikasi WhatsApp dan fitur unggulan (denah kelas,
  misi dan lencana, kartu dan kios gerbang, situs sekolah, SPMB, multi-sekolah).

## [0.12.0] - 2026-12-02

### Ditambahkan

- **Situs Edusync multi-halaman**: Beranda dengan cuplikan aplikasi, Fitur beserta halaman per modul, Harga dengan
  kalkulator (harga dari katalog asli, pilihan terbawa ke pendaftaran), Tentang, Kontak, dan Bantuan; sitemap dan
  robots.txt.
- **Situs sekolah multi-halaman**: Beranda, Profil, Berita, Agenda, Galeri, SPMB, dan Kontak dengan menu yang hanya
  menampilkan halaman berisi.
- **Isian baru di Pengaturan situs**: foto sampul, sambutan kepala sekolah (nama, foto, teks), tampil/sembunyi angka
  murid-guru-kelas, dan galeri foto (maks. 60). Endpoint baru `/v1/site/cover`, `/v1/site/principal-photo`,
  `/v1/site/photos`.

### Diubah

- Tautan lama `/announcements` di situs sekolah dialihkan ke `/berita`.

## [0.11.0] - 2026-12-01

### Ditambahkan

- **Paket langganan**: Dasar (Absensi + Portal wali dan murid) Rp249.000, Akademik (+ Nilai dan rapor, Ujian) Rp399.000,
  dan Lengkap (semua modul) Rp699.000 per bulan, dengan tanda "Hemat Rp…" di pendaftaran dan ganti paket. Staf dapat
  mengubah harga paket di konsol.
- **Notifikasi WhatsApp** dijual sebagai modul (Rp50.000 per bulan).
- **Denah kelas hidup** menggantikan peta sekolah di beranda: tiap kelas tampil sebagai ruangan yang kursinya terisi saat
  murid datang, lampu menyala saat ada pelajaran, tanda "!" bila absen jam belum diisi, dan papan juara tepat waktu.
  Endpoint baru `GET /v1/live/classes`.
- **Misi hari ini** di beranda sekolah (semua murid tercatat datang, 90% tepat waktu, absen kelas terisi) dengan bintang
  dan konfeti; tampilan standar beranda berupa ubin warna-warni.
- **Lencana di portal** murid dan wali (hadir beruntun, tepat waktu, setoran beruntun, juz tuntas, nilai bintang).
- **Izin peran saling melengkapi**: mencentang satu izin otomatis menambah izin yang dibutuhkannya (misalnya Input nilai
  menambah Lihat kelas, murid, mapel, dan nilai); mencabut izin dasar meminta konfirmasi; izin modul yang belum dilanggan
  ditandai. API melengkapi syarat izin saat menyimpan peran, dan peran lama dilengkapi saat izin dimuat.

### Diubah

- **Jadwal pelajaran dan Pengumuman menjadi bagian modul inti** (selalu aktif, tidak dijual terpisah).
- **Harga modul baru**: Absensi, Nilai dan rapor, dan Keuangan sekolah Rp100.000; Ujian dan bank soal, SPMB, serta PKL dan
  prakerin Rp75.000; Situs sekolah, Administrasi, Tahfidz dan ibadah, Portal wali dan murid Rp50.000; Ekstrakurikuler
  Rp40.000.
- **Tingkat jumlah murid menjadi pengali harga**: 301-800 murid ×1,6 dan 801-1.500 murid ×2,5 (sebelumnya tambahan
  tetap). Perpanjangan berikutnya memakai harga dan pengali baru.

### Dihapus

- Paket lama (starter, standard, pro) dinonaktifkan; peta sekolah ilustrasi lama dihapus.

## [0.10.4] - 2026-12-01

### Diubah

- **Menu samping disusun menurut pekerjaan**: grup Akademik (16 menu) dan Data induk dipecah menjadi Absensi,
  Pembelajaran, Nilai dan rapor, Ujian dan bank soal, Kesiswaan, dan Data sekolah (di bawah, jarang dibuka). Akun portal
  pindah ke Pengguna dan akses, Ekspor data ke Data sekolah, Kenaikan kelas dan Kelulusan ke Nilai dan rapor. Menu
  Laporan (tiket ke tim platform) berganti nama menjadi **Bantuan**. Alamat halaman tidak berubah.
- **Nama grup menu sama dengan nama modul langganan** (Absensi, Nilai dan rapor, Keuangan sekolah, SPMB, Administrasi,
  dan seterusnya); katalog memakai "murid" dan modul situs bernama Situs sekolah.
- **Legger** kini punya menu sendiri di Nilai dan rapor.

### Diperbaiki

- Tab Modul ajar dan Penilaian proses di Perangkat ajar disembunyikan bila modul Nilai dan rapor tidak aktif (sebelumnya
  tampil tetapi gagal dimuat).
- Modul Ujian dan bank soal kini tampil dengan namanya di halaman akun yayasan dan konsol platform (bukan kunci `exams`).

### Dihapus

- Modul **SPP dan tagihan** dan **Penilaian non-akademik** dihapus dari katalog bawaan: keduanya tidak mengaktifkan fitur
  apa pun (SPP dan tagihan sudah ada di Keuangan sekolah).

## [0.10.3] - 2026-11-30

### Diubah

- **Input nilai ramah HP dan tanpa geser ke samping**: Ringkasan selalu jadi tampilan awal. Di laptop: daftar siswa di kiri,
  isian per siswa di kanan; di HP: kartu siswa, ketuk untuk isian layar penuh. Isian per siswa memakai tombol pilihan
  A-E (tanpa mengetik), kunci dan benar/salah langsung terlihat, skor uraian dengan tombol − / +, serta Sebelumnya /
  Berikutnya. **Lembar** bukan lagi tampilan awal dan dibagi per 10 soal sehingga tidak perlu digeser jauh; di HP diganti
  petunjuk ke isian per siswa atau Pindai lembar jawaban. Tab **Koreksi uraian** menampilkan jumlah jawaban yang belum dinilai.
- **Simpan otomatis**: perubahan nilai tersimpan sendiri (sekitar 0,8 detik setelah berhenti mengisi, dan saat pindah siswa
  atau tampilan) dengan status Menyimpan / Tersimpan / Gagal (tombol Coba lagi). Tombol Simpan dan Batalkan dihapus; tinggal
  **Kirim ke buku nilai**, aktif bila semua perubahan sudah tersimpan.

## [0.10.2] - 2026-11-30

### Diperbaiki

- Build web 0.10.1 gagal karena tanda kutip rusak di teks panduan bahasa Inggris (halaman Dokumentasi, Ujian). Rilis ini
  membawa seluruh isi 0.10.1 ke produksi.

## [0.10.1] - 2026-11-30

### Diubah

- **Input nilai ujian dirombak**: tampilan **Ringkasan** (per siswa: status, skor PG, skor uraian dengan "x belum dinilai",
  jumlah poin, nilai 0-100, keluar tab; klik nama untuk detail kunci, jawaban, benar/salah, dan menilai esai), **Koreksi
  uraian** (satu soal esai, jawaban semua siswa berurutan, Enter pindah siswa), dan **Lembar** (kunci di kepala kolom, kolom
  nama dan total tetap, pilihan ganda hasil CBT hanya baca). Alur jelas: **1. Simpan** lalu **2. Kirim ke buku nilai**, dengan
  alasan bila tombol kirim nonaktif. "Keluar tab" diberi penjelasan.
- **Acak soal CBT per kelompok**: pilihan ganda selalu tampil di atas dan uraian di bawah; bila acak aktif, soal diacak hanya
  di dalam kelompoknya. Navigasi soal di halaman ujian siswa dikelompokkan "Pilihan ganda" dan "Uraian". Lembar cetak dan
  halaman penilaian tetap memakai urutan buatan guru.
- **Akun portal**: setelah tautan undangan dibuat, pilihan murid dikosongkan agar bisa langsung mengundang murid berikutnya;
  tombol **Ganti murid** lebih jelas.

### Diperbaiki

- Pesan "Ada perubahan yang belum disimpan" muncul padahal tidak ada perubahan: status berubah kini dihitung dari selisih
  nyata terhadap data server, dan hanya sel yang berubah yang dikirim. Mencentang Tidak hadir tidak lagi mengosongkan sel.
- Peran **Murid** dan **Wali** tidak lagi bisa diberikan dari menu Anggota (undangan, tambah anggota, ubah peran) karena
  akunnya tidak tertaut ke data murid/wali. API menolak dengan 400 `portal_role_not_allowed`; gunakan **Akun portal**.
  Mencabut peran itu dari anggota lama tetap boleh.

## [0.10.0] - 2026-11-30

### Ditambahkan

- **Mapel gabungan rapor** (`reportGroup`, opsional, maks. 80 karakter): pada struktur kurikulum (alokasi JP) beberapa mapel di
  tahun, tingkat, dan program yang sama dapat diberi label sama (mis. "Dasar-Dasar Teknik Jaringan Komputer dan
  Telekomunikasi"). Di rapor, leger, transkrip, rekap kelas, dan portal mapel itu tampil sebagai SATU baris bernama label:
  nilai akhir dan KKM = rata-rata berbobot JP mingguan (rata-rata biasa bila ada anggota tanpa JP), predikat dihitung ulang.
  Mapel, guru, penilaian, nilai, dan jadwal tetap terpisah. Kosong = baris sendiri seperti sebelumnya. Diterima oleh
  `PUT /v1/academic-years/{id}/curriculum/allocations` (dihilangkan = nilai tersimpan) dan dikembalikan oleh GET-nya. Migrasi
  0131 aditif (kolom `curriculum_subject_allocation.report_group` dengan CHECK panjang). Deskripsi capaian TP tiap anggota
  disatukan ("Anggota: narasi"). Batasan: nilai ujian sekolah untuk kelulusan (`school_exam_score`) tetap per mapel asli.

## [0.9.1] - 2026-11-30

### Ditambahkan

- **Nama di jadwal ujian** (`scheduleLabel`, opsional, maks. 120 karakter): ujian kini punya isian "Nama di jadwal" yang tampil
  di jadwal dan daftar mapel pada kartu peserta ujian menggantikan nama mapel. Berguna bila satu mapel diuji per bagian (mis.
  DDPK dengan 4 ujian: Sistem Komputer, Komputer & Jaringan Dasar, dst.) agar kartu tidak mengulang nama mapel yang sama.
  Kosong = nama mapel seperti sebelumnya. Diterima oleh `POST/PUT /v1/exams` dan dikembalikan di respons ujian; nilai dan
  rapor tetap per mapel. Migrasi 0130 aditif (kolom `exam.schedule_label` dengan CHECK panjang).

## [0.9.0] - 2026-11-29

### Ditambahkan

- **Pengampu bersama (team teaching)**: satu mapel di satu rombel kini dapat diampu 2-4 guru (mis. DDPK kelas X yang dipecah
  menjadi Sistem Komputer, Komputer & Jaringan Dasar, Dasar Desain Grafis, Pemrograman Dasar). Admin menambah/melepas pengampu
  bersama di Kelas > Penugasan (guru + nama bagian) lewat `PUT/DELETE/GET /v1/classes/{id}/assignments/{subjectId}/co-teachers[/{teacherId}]`;
  `GET /v1/classes/{id}/assignments` kini memuat `coTeachers`. Pengampu bersama boleh membuat/mengubah penilaian dan mengisi
  nilai mapel itu di rombel itu (juga ujian/bank soal mapel itu, perencanaan pembelajaran, dan daftar "mapel saya"), tetapi
  bukan di rombel atau mapel lain. Nilai akhir tetap SATU per mapel, dihitung dengan rumus yang sama atas semua penilaian dari
  semua guru. Hak yang tetap khusus guru utama dan pengelola: finalisasi rapor, konfigurasi/bobot nilai, deskripsi capaian rapor,
  dan jadwal. Guru utama tidak bisa dilepas selama masih ada pengampu bersama (409 `has_co_teachers`). Penilaian punya isian
  "Bagian" opsional (`partLabel`) yang tampil di daftar penilaian. Migrasi 0128 aditif (tabel `teaching_assignment_co_teacher`
  dengan RLS, kolom `assessment.part_label`); tanpa pengampu bersama perilaku persis seperti sebelumnya.
- **Urutan kelas nomor peserta dapat diatur** per jenis ujian: untuk urutan se-sekolah, pengguna menyusun tingkat (mis. IX, VIII,
  VII) di Cetak kartu > Nomor peserta, dengan tombol naik/turun dan pintasan Naik/Turun. Tingkat yang tak tercantum di belakang
  menurut tingkat naik; di dalam tingkat tetap nama kelas, nama murid, id. Tersimpan per tingkat (bukan per kelas) sehingga berlaku
  tiap tahun ajaran. `PUT /v1/exams/participant-numbers/format` menerima `levelOrder` (opsional, null = bawaan; duplikat: 400
  `invalid_level_order`); baru `GET /v1/exams/participant-numbers/format` mengembalikan `levelOrder` efektif dan `levels` tahun
  ajaran aktif. Nomor yang sudah terbit tetap permanen; urutan baru berlaku untuk nomor baru atau setelah Atur ulang nomor.
  Migrasi 0129 aditif (`exam_type.participant_no_level_order`).
- **Kartu peserta ujian untuk semua kelas sekaligus**: pilihan "Semua kelas" di panel cetak (perlu satu jenis ujian).
  `GET /v1/cards/exam-participants` menerima `semesterId` + `examTypeId` tanpa `classId`; kelas diurutkan menurut urutan nomor
  peserta. Respons kini memuat `total` dan menerima `offset`; batas 300 kartu per berkas PDF tetap (aman bagi PDF di peramban),
  jumlah lebih dicetak bertahap lewat pilihan "Bagian".

### Diperbaiki

- **Urutan nomor peserta se-sekolah**: kelas tidak lagi diurutkan sebagai teks (dulu "IX" mendahului "VII" dan "VIII"), tetapi
  menurut tingkat atau urutan yang diatur sekolah. Nomor yang sudah terbit tidak berubah sampai diatur ulang.

## [0.8.1] - 2026-11-29

### Ditambahkan

- **Kupon langganan platform**: admin platform membuat kupon diskon (persen dengan batas maksimal, atau nominal tetap) di menu
  baru Kupon konsol platform: berlaku untuk pendaftaran baru, perpanjangan, atau keduanya; periode, kuota total, kuota per
  pemilik/lembaga, dan batas tingkat murid; aktif/nonaktif; daftar penebusan; setiap perubahan tercatat di audit. Sekolah
  memasukkan "Kode kupon" saat mendaftar (pratinjau lewat `POST /v1/coupons/validate`, dibatasi 10 percobaan/menit, semua sebab
  gagal berpesan sama) dan saat Perpanjang sekarang (`POST /v1/account/foundations/{id}/renewal` menerima `couponCode`).
  Diskon dihitung ulang di server (pembulatan ke bawah ke Rupiah bulat, tidak pernah negatif) dan tampil sebagai baris negatif
  tagihan; kuota ditebus atomik saat tagihan dibuat dan dikembalikan bila tagihan batal/kedaluwarsa. Kupon 100% membuat tagihan
  Rp 0: pendaftaran langsung aktif / langganan langsung diperpanjang tanpa pembayaran. Perubahan kontrak:
  `POST /v1/registrations` kini mengembalikan `paymentUrl` nullable dan `activated`; renewal mengembalikan `paymentUrl`
  nullable dan `paid`. Migrasi 0127 aditif (tabel `coupon`, `coupon_redemption`, khusus peran platform).
- **Tanda tangan kepala sekolah di kartu**: elemen baru "Tanda tangan kepsek" untuk kartu siswa dan kartu peserta ujian (dapat
  ditaruh dan diubah ukurannya di editor, pilihan muat/penuh). Gambarnya diambil dari tanda tangan penandatangan aktif yang
  ditandai kepala sekolah (menu Surat, Penandatangan) dan dicetak di PDF; pratinjau editor memakai gambar contoh. Tanpa
  tanda tangan tidak ada yang tercetak (tanpa galat). API data kartu (`GET /v1/cards/students`, `GET /v1/cards/exam-participants`)
  menambah field `principalSignature` SEKALI per respons (bukan per baris), hanya untuk sekolah sendiri. Templat lama tetap
  sah; tanpa migrasi database.
- **Panduan penyejajaran di editor kartu**: saat menyeret atau mengubah ukuran elemen (satu atau kelompok), garis tipis muncul
  bila tepi/tengah elemen sejajar dengan tepi/tengah elemen lain atau kanvas, dan elemen menempel dalam jarak 1 mm. Sakelar
  "Tempel ke elemen lain" (aktif bawaan, diingat di peramban); tahan Alt untuk menonaktifkan sementara.
- **Pilih banyak elemen di editor templat kartu**: Shift/Ctrl+klik pada elemen (atau pada daftar lapisan) menambah/mengurangi pilihan,
  seret kotak pilihan di area kosong kanvas memilih semua elemen yang bersinggungan (Shift/Ctrl menambah ke pilihan yang ada),
  Ctrl+A memilih semua, Esc atau klik kosong membatalkan. Menyeret salah satu elemen terpilih menggeser semuanya sebagai satu
  kelompok (tetap menempel ke grid dan dijepit agar kelompok tidak keluar kanvas); tombol panah juga menggeser semuanya.
  Delete, gandakan, dan ke depan/belakang berlaku untuk semua terpilih. Panel properti menampilkan "N elemen dipilih" dengan aksi
  massal dan perataan (kiri, tengah, kanan, atas, tengah, bawah). Pegangan ukuran hanya muncul saat tepat satu elemen terpilih.
  Satu geseran atau aksi massal = satu langkah urungkan. Hanya perubahan tampilan editor; format templat dan API tidak berubah.

### Diperbaiki

- **Nama kepala sekolah di kartu ujian kosong**: data kartu hanya membaca nama dari Pengaturan Rapor. Kini mengikuti sumber
  terpusat seperti rapor dan SKL: penandatangan aktif bertanda kepala sekolah, dengan cadangan Pengaturan Rapor.

## [0.8.0] - 2026-11-21

### Ditambahkan

- **SKL dan sertifikat PKL bertemplat dinamis**: sekolah dapat menyesuaikan judul, kalimat pembuka, kalimat utama (dengan variabel
  `{{nama_murid}}`, `{{nisn}}`, `{{kelas}}`, `{{tahun_ajaran}}`, `{{nomor_skl}}`, `{{status_lulus}}`, `{{nilai_rata}}`, `{{mitra}}`,
  `{{periode}}`, `{{nilai_akhir}}`, `{{predikat}}`, `{{kepala_sekolah}}`, `{{nip_kepala_sekolah}}`, `{{tempat}}`, `{{tanggal}}`, dll.),
  bagian yang dicetak (kop, nomor, tabel identitas, kriteria; nama sekolah, kelas, nilai akhir, ringkasan aspek), dan susunan
  kolom tanda tangan (sampai 4 slot: jabatan, nama dari variabel atau kosong, baris catatan, tempat-tanggal) yang hanya
  menyediakan ruang kosong untuk tanda tangan basah. Kepala sekolah tetap dari penandatangan aktif (`resolvePrincipal`).
  Tabel baru `document_template` (migrasi 0126, aditif, RLS) satu baris per (sekolah, jenis); tanpa baris = templat bawaan yang
  mencetak dokumen persis seperti sebelumnya, jadi tidak ada data awal dan tidak ada perubahan bagi sekolah yang tidak
  menyesuaikan. API `GET/PUT/DELETE /v1/document-templates/skl` (izin `graduation:read`/`graduation:manage`, modul `grades`) dan
  `/v1/document-templates/pkl_certificate` (izin `pkl:read`/`pkl:manage`, modul `internship`); variabel atau bagian tak dikenal
  ditolak 400, perubahan masuk log audit. Editornya ada di tab Kebijakan Kelulusan dan Pengaturan PKL, lengkap dengan "Kembalikan
  bawaan" dan pratinjau contoh. SKL kini berupa PDF yang digenerate (sebelumnya cetak HTML), seperti sertifikat PKL.

## [0.7.0] - 2026-11-21

### Diubah

- Next.js dinaikkan dari 16.4.3 ke 16.4.6 (rilis perbaikan).

- **Kartu peserta ujian hanya lewat templat dinamis**: tombol "Tanda peserta A4 bawaan" dan templat A4 bawaannya dihapus
  (tidak sesuai kaidah templat dinamis; ukuran kartu bebas, mis. A7 tegak). Ruang ujian (kolom data `room`) dan Tabel jadwal
  tetap menjadi item dinamis di editor templat kartu ujian dan mengikuti ukuran kotaknya. Templat tersimpan tidak berubah;
  tidak ada migrasi.

### Ditambahkan

- **Nomor peserta ujian permanen dan formatnya dapat diatur sekolah**: nomor kini disimpan per murid per semester dan jenis ujian
  (tabel `exam_participant_number`, migrasi 0125, aditif) sehingga tidak bergeser saat murid pindah kelas atau murid baru masuk;
  murid baru mendapat urutan terbesar + 1. Ditetapkan otomatis dan idempoten saat `GET /v1/cards/exam-participants`
  (konkurensi dijaga kunci unik dan coba ulang). Format per jenis ujian lewat `PUT /v1/exams/participant-numbers/format` (izin
  `exam:manage`): token `{jenis}`, `{yy}`, `{yyyy}`, `{kelas}`, `{urut}`, `{urut:N}`; wajib memuat `{urut}`, maks. 40 karakter
  (galat 400 `invalid_format`), lingkup urutan per kelas atau se-sekolah, dan angka mulai. Bawaan `{jenis}-{yy}-{urut:3}` (mis.
  ASTS-26-007). `POST /v1/exams/participant-numbers/reset` mengatur ulang (hapus lalu tetapkan ulang, opsional per kelas, tercatat
  di audit), `GET /v1/exams/participant-numbers/summary` memberi jumlah nomor. Panel Nomor peserta di Kartu > Cetak (kartu ujian) memuat
  editor format dengan contoh, keterangan token, peringatan bahwa nomor lama tidak berubah, dan tombol Atur ulang nomor. Mengubah
  format tidak mengubah nomor yang sudah ada. Tanpa jenis ujian terdaftar nomor tetap dihitung dari posisi di kelas dan tidak disimpan.
  Tanpa format tersimpan dipakai urutan se-sekolah (bukan per kelas) agar nomor unik per semester dan jenis ujian.

- **Penilaian proses pembelajaran (opsional, tahap 3.6.3, C12)**: tab Penilaian proses di Perangkat ajar saya untuk mencatat tinjauan
  proses pembelajaran per guru per semester dari empat sudut: refleksi guru (`self`), sejawat, kepala sekolah, dan murid (agregat
  anonim: jumlah responden dan rata-rata butir, tanpa identitas murid, diinput staf). Rubrik tetap (perencanaan, pelaksanaan,
  penilaian, tindak lanjut; skala 1 sampai 4 dan catatan), tidak dapat dikustom. Kecakupan = total tinjauan per guru per semester
  minimal `reviewMinPerSemester` (bawaan 1, atur 1-4); hanya melaporkan, tanpa skor gabungan atau peringkat, tanpa notifikasi, tidak
  memengaruhi nilai, rapor, atau alur lain. Mati bawaan: sakelar penilaian proses di `learning_plan_setting` (kotak ketiga di tab
  Perencanaan, izin `curriculum:manage`); selama mati semua endpoint baru menjawab 403 `feature_disabled`. Izin baru
  `teaching_review:manage` (admin sekolah, kepala sekolah, kurikulum; disinkronkan ke sekolah lama saat migrasi): mengelola semua
  jenis tinjauan. Guru hanya mengelola refleksi dirinya dan melihat tinjauan lain tentang dirinya bila `sharedWithTeacher` (bawaan
  `false`). Endpoint baru `GET/POST /v1/learning-reviews`, `PUT/DELETE /v1/learning-reviews/{id}`, `GET /v1/learning-reviews/coverage`
  (modul `grades`). Tabel `learning_process_review` (RLS, FK komposit); migrasi 0124 (aditif). Sekolah tanpa sakelar tidak berubah.

- **Jurnal mengajar (opsional, tahap 3.6.2)**: lembar Absensi per jam (satu jam dan pertemuan gabungan) memiliki bagian lipat Jurnal untuk
  mencatat materi (wajib untuk menyimpan), catatan atau kendala, perencanaan terkait, dan maksimal 10 TP. Mati bawaan: dinyalakan
  per sekolah lewat sakelar jurnal yang sudah ada di `learning_plan_setting` (kotak baru di tab Perencanaan, izin `curriculum:manage`).
  Endpoint baru `GET/PUT/DELETE /v1/lesson-journals` (modul `attendance`, izin sama dengan absensi jam itu: guru jadwal, guru piket,
  atau `attendance:configure`; guru pengganti dicatat) menjawab 403 `feature_disabled` selama sakelar mati. Tidak wajib, tanpa
  pengingat, tidak diblokir rapor final, tidak terlihat portal murid/wali; pertemuan gabungan menulis jurnal yang sama ke tiap sel.
  `GET /v1/lesson-attendance` dan sekolah tanpa sakelar tidak berubah. Tabel `lesson_journal` dan `lesson_journal_objective` (RLS,
  FK komposit); migrasi 0123 (aditif, juga menambah `UNIQUE (school_id, id)` pada `schedule_entry`).
- **Perencanaan pembelajaran (opsional, tahap 3.6.1)**: tab Perencanaan di Perangkat ajar saya untuk menyusun tujuan, langkah, dan
  asesmen per mata pelajaran dan tahun ajaran (boleh khusus satu semester atau tingkat), dengan tautan https ke berkas
  pendukung dan maksimal 20 TP terkait. Mati bawaan: admin sekolah atau kurikulum menyalakannya per sekolah lewat sakelar baru
  (`GET/PUT /v1/learning-plan/settings`, izin `curriculum:manage`; baris tidak ada = semua mati). Endpoint baru
  `/v1/learning-plans` (modul `grades`; baca `subject:read`, tulis `teaching_plan:write` dan pengampu mapel) menjawab 403
  `feature_disabled` selama sakelar mati. Sekolah yang tidak menyalakannya tidak berubah; tidak memengaruhi nilai, rapor, atau
  kenaikan, dan tidak disalin saat rollover. Tabel `learning_plan_setting` (sudah memuat sakelar jurnal dan penilaian proses untuk
  tahap 3.6.2 dan 3.6.3), `learning_plan`, dan `learning_plan_objective`; migrasi 0122 (aditif).
- **Ruang ujian (opsional)**: sekolah dapat mendaftar ruang (nama, kapasitas), menempatkan siswa per semester dan jenis ujian
  (pindah manual atau penempatan otomatis menurut kapasitas, dengan semua-atau-tidak-sama-sekali bila kapasitas kurang), dan
  mengosongkannya. Sekolah yang tidak memakai ruang tidak terpengaruh. Kolom `room` pada data kartu peserta ujian kini diisi dari
  penempatan ini (kosong bila belum ditempatkan). Migrasi 0120. Dikelola di menu Ujian, Ruang ujian (`/exams/rooms`).
- **Tabel jadwal di kartu peserta ujian (opsional)**: blok baru di editor kartu yang menampilkan jadwal ujian kelas siswa.
  Dinamis: kolom bisa dipilih dan diurutkan (No, Hari dan Tanggal, Hari, Tanggal, Waktu, Mata Pelajaran), judul kolom bisa
  diganti, sel hari yang sama bisa digabung atau tidak, baris judul bisa disembunyikan, dan ukuran huruf mengecil otomatis agar
  semua baris muat. Pratinjau editor dan PDF memakai perhitungan yang sama.
- **Kolom kartu ujian baru**: alamat sekolah, nama kepala sekolah, dan "kota, tanggal cetak" untuk blok tanda tangan.
- **Tanda peserta ujian A4** sebagai titik awal opsional ("tambah dari bawaan"): kop sekolah, identitas, kotak ruang, tabel
  jadwal, dan tanda tangan kepala sekolah dengan QR nomor peserta. Kartu ujian 100 x 60 mm tetap menjadi bawaan. Kartu
  yang tidak muat di lembar dicetak satu per halaman seukuran kartu (A4 tegak untuk 210 x 297 mm).
- **Penilaian serentak untuk beberapa rombel (opsional, tahap 3B.5.1-3B.5.2)**: guru mapel pilihan dapat membuat penilaian yang sama
  untuk rombel lain sekaligus (`alsoClassIds` pada `POST /v1/assessments`, maksimal 12 rombel). Semua rombel dibuat dalam satu
  transaksi (semua atau tidak sama sekali); tiap rombel mendapat penilaian biasa dengan penanda `twin_key` sama, sehingga skor,
  KKM, rekap, rapor, dan snapshot tetap per rombel dan tidak berubah. Izin pengampu, penjaga `report_final`, dan roster pengambil
  diperiksa per rombel (rombel tanpa pengambil ditolak `twin_class_no_takers`). `PUT /v1/assessments/:id` menerima `applyToTwins`
  untuk menyebarkan judul, tanggal, skor maksimum, komponen, tanda, dan TP ke semua kembar; bila ada yang diblokir seluruhnya
  ditolak 409 `twin_blocked` (dengan daftar rombel penghalang). Menghapus tidak menyebar. Daftar penilaian membawa `twinKey` dan
  `twinCount` hanya pada penilaian berkembar. Di layar Penilaian: pilihan rombel (chip) pada formulir, lencana "Kembar N rombel",
  dan kotak "Terapkan ke semua kembar" saat mengubah. Sekolah dan penilaian tanpa kembar berperilaku persis seperti sebelumnya.
  Migrasi 0121 (kolom `assessment.twin_key` nullable). Input skor gabungan satu lembar (3B.5.3) ditunda.

### Diubah

- **Istilah "siswa" menjadi "murid"** pada semua teks berbahasa Indonesia yang dilihat pengguna (antarmuka, panduan,
  pesan galat dan deskripsi API, PDF dan cetak, templat surat dan WhatsApp bawaan, templat Excel), sesuai istilah
  regulasi. Hanya tampilan: nama kolom, rute, dan kode tidak berubah. Berkas impor Excel lama dengan kolom "Nama Siswa"
  atau "Nomor Induk Siswa" tetap diterima. Templat dan kartu yang sudah tersimpan di sekolah tidak berubah; hanya
  bawaan baru yang memakai istilah baru. Bahasa Inggris dan Sunda tidak diubah.

### Diperbaiki

- Halaman Templat surat menampilkan galat `INVALID_MESSAGE: MALFORMED_ARGUMENT`: teks bantuan memuat `{{nama}}` yang bukan sintaks pesan ICU. Kini dikutip (`'{{nama}}'`) di tiga bahasa, dan tes baru memastikan semua pesan terjemahan dapat diurai.

## [0.6.6] - 2026-11-16

### Diperbaiki

- **Layar kosong (hijau) sampai halaman dimuat ulang** saat membuka dasbor sekolah setelah masuk, atau tautan undangan. Penjaga
  "Sekolah tidak ditemukan" (0.6.4) melepas seluruh halaman selama memeriksa sekolah lalu memasangnya ulang, sehingga halaman
  yang memakai token satu-kali (perpindahan sekolah, penerimaan undangan) kehilangan keadaannya. Kini halaman tetap tampil selama
  pengecekan dan hanya diganti bila sekolahnya memang tidak ada.

### Ditambahkan

- **Pratinjau pesan WhatsApp mengikuti tampilan WhatsApp**: baris berawalan `> ` tampil sebagai kutipan, `- ` atau `* ` sebagai daftar
  berpoin, dan `1. ` sebagai daftar bernomor, di samping format tebal, miring, coret, dan kode. Teks yang dikirim tidak berubah.

## [0.6.5] - 2026-11-16

### Ditambahkan

- Bank kurikulum referensi dilengkapi (migrasi 0119, hanya menambah baris; baris lama tidak diubah): Kurikulum 2013 untuk
  SD/MI, SMA/MA, dan SMK/MAK; Kurikulum madrasah (KMA) untuk SMK/MAK (lima mapel PAI/Arab, rumpun `pai_arabic` ikut
  tertaut lewat adopsi seperti kurikulum madrasah lain); Kurikulum Merdeka untuk SD/MI. Hanya kode dan nama mapel, tanpa
  JP. Ini contoh struktur umum, sesuaikan dengan kebijakan sekolah; bukan klaim isi resmi regulasi.

## [0.6.4] - 2026-11-15

### Diperbaiki

- Alamat sekolah (`<slug>.<domain>`) yang sekolahnya sudah dihapus atau tidak pernah ada kini menampilkan halaman
  "Sekolah tidak ditemukan" dengan tombol ke situs utama, bukan lagi halaman login. Jawabannya sama untuk "dihapus" dan
  "tidak pernah ada". Sekolah yang ada (termasuk yang ditangguhkan), domain sendiri sekolah, alamat utama, dan konsol
  platform tidak berubah. API: `GET /v1/public/school-exists?slug=` (publik, dibatasi 120 per menit per IP, hanya
  mengembalikan `exists`).

## [0.6.3] - 2026-11-15

### Diubah

- Satu sumber data kepala sekolah untuk dokumen. Menu Surat > Penandatangan kini punya penanda **Kepala Sekolah**
  (paling banyak satu penandatangan aktif per sekolah; menandai yang baru melepas tanda yang lama setelah konfirmasi).
  Nama dan NIP-nya dipakai di rapor, SKL kelulusan, dan sertifikat PKL. Sekolah yang tidak menandai siapa pun tidak
  berubah: isian kepala sekolah di Pengaturan rapor tetap menjadi cadangan (dan tetap tersimpan bila penanda dipasang).
  Pengaturan rapor menampilkan kepala sekolah dari Penandatangan sebagai keterangan baca saja dengan tautan ke menu itu.
  Rapor yang sudah final tidak berubah (snapshot tetap membekukan nilai yang berlaku saat finalisasi). Migrasi 0118
  aditif (kolom `signer_credential.is_principal` dan indeks unik parsial). API: penandatangan memuat `isPrincipal`
  (`POST/PUT /v1/letters/signers`), pengaturan rapor memuat `signerPrincipal` (baca saja), dan lembar nilai PKL memuat
  `principal`.


### Diperbaiki

- Rapor dan leger: wali kelas tidak lagi langsung melihat galat "Anda tidak punya izin" karena kelas pertama pada daftar
  bukan kelasnya. Pengguna tanpa akses luas hanya melihat kelas yang ia walikan (terpilih otomatis), dan bila belum
  menjadi wali kelas muncul keterangan untuk menghubungi admin. Admin, kepala sekolah, dan kurikulum tetap melihat semua
  kelas. Daftar kelas (`GET /v1/classes`) memuat penanda baru `homeroomIsMe`.

- Halaman peran dan izin: semua modul dan aksi (Lihat semua, Jalankan, Atur ulang, Tanggapi, Kirim, Siarkan, dst.) kini berlabel rapi berhuruf awal kapital di id/en/su, tidak lagi tampil sebagai kode mentah. Tes baru menjaga setiap modul dan aksi punya label.
- Menu samping di ponsel: tombol tutup (X) pindah ke baris judul sendiri dengan target sentuh 44 px, tidak lagi menimpa pemilih sekolah.

## [0.6.2] - 2026-11-15

### Diperbaiki

- **Tulisan melingkar pada segel verifikasi surat** terpotong di tengah ulangan sehingga terbaca ganda ("SMK SMK Miftahul Huda").
  Kini nama sekolah diulang utuh dan mengisi lingkaran persis; nama panjang dipotong dengan "…".

## [0.6.1] - 2026-11-15

### Diubah

- **Penyedia pesan WhatsApp di produksi tidak lagi dikunci file `.env`.** `MESSAGING_PROVIDER` kini hanya berlaku di pengembangan dan uji;
  di produksi diabaikan dan penyedia ditentukan pengaturan di konsol platform (bawaan `whatsapp`). Sebelumnya, nilai `log` di `.env`
  server membuat pesan hanya dicatat dan tidak pernah dikirim, dan pilihan di platform tidak berlaku.

## [0.6.0] - 2026-11-15

Pengiriman WhatsApp pindah dari whatsapp-web.js (Chromium) ke Baileys (WebSocket, tanpa browser). Antarmuka, antrean kirim,
jeda acak, status/QR di halaman Notifikasi WhatsApp, dan pengaturan platform tidak berubah.

### Ditambahkan

- **Pesan langsung WhatsApp ke wali atau staf terpilih** (tahap A rancangan siaran, `docs/rancangan-siaran-whatsapp.md`): tab baru Notifikasi WhatsApp > Pesan langsung untuk memanggil orang tua murid tertentu atau mengabari beberapa wali/staf. Penerima dipilih per murid, rombel, wali, atau staf (seluruh sekolah/semua staf dan > 30 penerima butuh izin siaran); nomor dinormalisasi dan digabung per nomor (wali dua anak = satu pesan, `{{student}}` menjadi "A dan B"). Templat pesan langsung bawaan (Pemanggilan orang tua dst.) dan templat milik sekolah, pengganti `{{guardian}}`, `{{student}}`, `{{class}}`, `{{school}}`, `{{date}}`, `{{teacher}}`, pratinjau gelembung WhatsApp (header/footer sekolah ikut), pratinjau jumlah penerima beserta yang tidak dikirim, sisa batas harian, dan konfirmasi dengan `expectedTotal` (mengetik jumlah bila > 30). Riwayat batch dengan bilah status, rincian per penerima, **Batalkan yang antre** dan **Kirim ulang yang gagal**. Isi yang memuat deret 16 digit (mirip NIK) ditolak. Semua lewat antrean, pengirim, jeda acak, dan jendela kirim yang sama dengan pesan otomatis.
  - Dispatcher mengklaim menurut `priority, created_at, id`: pesan peristiwa otomatis dan pesan uji (0) didahulukan atas pesan langsung (1) dan siaran (2). Perilaku pesan otomatis tidak berubah.
  - **Batas harian** `msg_setting.daily_limit` (bawaan 200, 0..2000; kolom Pengaturan > "Batas pesan langsung per hari") menghitung pesan langsung/siaran yang dibuat sejak 00.00 waktu sekolah, kecuali yang dibatalkan; dibatasi `dailyLimitMax` platform (bawaan 500, di `platform_setting.messaging`, tanpa migrasi). Nomor yang belum punya kiriman sukses lebih tua dari 7 hari dibatasi 50 per hari. 100 slot antrean tetap dicadangkan untuk pesan peristiwa.
  - Migrasi 0115 (aditif; RLS, GRANT, dan FK komposit): tabel `msg_batch` dan `msg_direct_template`; `msg_message` + `batch_id`, `teacher_id`, `priority`; `msg_setting` + `daily_limit`.
  - Izin baru `message:send` (admin sekolah, kepala sekolah, operator) dan `message:broadcast` (admin sekolah, operator); sekolah lama mendapatkannya lewat sinkron izin peran bawaan saat migrasi. Guru belum mendapat izin baru.
  - API baru (semua modul `messaging`, terdokumentasi di OpenAPI): `GET /v1/messaging/recipients/search`, `POST /v1/messaging/recipients/preview`, `POST/GET /v1/messaging/batches`, `GET /v1/messaging/batches/{id}`, `POST …/cancel`, `POST …/retry-failed`, dan `GET/POST/PUT/DELETE /v1/messaging/direct-templates`. `GET/PUT /v1/messaging/settings` menambah `dailyLimit` (opsional pada PUT; dihilangkan = tidak diubah) dan `PUT /v1/platform/messaging` menambah `dailyLimitMax` (opsional). Galat baru: `count_changed`, `daily_limit`, `queue_full`, `messaging_disabled`, `sensitive_content`, `no_recipients`, `duplicate_batch`, `batch_cancelled`, `invalid_daily_limit`.
  - Panduan "Notifikasi WhatsApp" di Dokumentasi diperluas (id, en, su).

- **Lampiran dokumen/gambar pada pesan langsung WhatsApp** (tahap B rancangan siaran): di tab Pesan langsung, tombol Pilih berkas melampirkan satu PDF, JPG, atau PNG (maksimal 2 MB) yang dikirim ke tiap penerima dengan isi pesan sebagai keterangan (caption); header/footer sekolah ikut di caption. Jenis diperiksa dari isi berkas (magic bytes), bukan hanya dari nama atau `mime`; pratinjau gelembung menampilkan gambar atau kartu PDF, dan batas ukuran/jenis diperiksa di klien dan server. Pesan tanpa lampiran berperilaku persis sama.
  - Isi berkas disimpan di database (`msg_attachment`, bytea, RLS dipaksa) dan **dihapus 7 hari setelah batch selesai** (24 jam bila tak dipakai batch mana pun) oleh penjadwal worker tiap jam; nama, ukuran, jenis, dan hash tetap untuk riwayat. Pesan yang masih antre saat isinya sudah dihapus menjadi `failed` dengan detail `attachment_expired` dan tidak diulang. Worker membaca berkas lewat peran platform dengan cache memori (LRU, maks 20 MB) agar siaran besar tidak membaca berkas berulang dari database.
  - Baileys: PDF dikirim sebagai dokumen, gambar sebagai image, dengan caption. Teks (header + isi + footer) lebih panjang dari 1.024 karakter dikirim lebih dulu sebagai pesan teks, lalu berkas tanpa caption dalam satu klaim antrean; bila pengiriman berkas gagal setelah teks terkirim, percobaan ulang mengirim teksnya lagi. Kontrak `WaClient.sendMessage`/`MessageSender.send` menerima lampiran opsional; `LogSender` mencatat `[lampiran nama, ukuran]`.
  - Migrasi 0116 (aditif; RLS, GRANT): tabel `msg_attachment`; `msg_batch` + `attachment_id` (FK komposit).
  - API baru (OpenAPI): `POST /v1/messaging/attachments` (izin `message:send`, JSON `{fileName, mime, dataBase64}`, badan maks 3 MB) dan `GET /v1/messaging/attachments/{id}/content` (izin `message:send`; 410 bila isi sudah dihapus); `POST /v1/messaging/batches` menerima `attachmentId` (opsional); rincian dan daftar batch memuat `attachment` (null bila tanpa lampiran). Galat baru: `attachment_type`, `attachment_too_large`, `invalid_base64`, `attachment_invalid`, `attachment_expired`. Audit: `messaging.attachment.upload`; `messaging.batch.create` mencatat `attachment`.
  - Panduan "Notifikasi WhatsApp" di Dokumentasi diperluas (id, en, su).

- **Siaran pengumuman lewat WhatsApp** (tahap C rancangan siaran): di halaman Pengumuman, pengumuman yang sudah terbit punya tombol **Siarkan lewat WhatsApp** (juga ditawarkan sebagai tindakan di pemberitahuan setelah menerbitkan) yang membuka dialog pratinjau: sasaran, pesan dalam gelembung WhatsApp, lampiran opsional (PDF/JPG/PNG dari tahap B), jumlah penerima beserta yang dilewati, sisa batas harian, dan perkiraan lama; lebih dari 30 penerima wajib mengetik jumlahnya. Siaran **terpisah dari penerbitan**: galat WhatsApp tidak pernah menggagalkan `publish`, dan tidak pernah terkirim otomatis. Perilaku pengumuman dan pesan otomatis yang ada tidak berubah.
  - Sasaran mengikuti audiens pengumuman: `portal` ke wali, `staff` ke staf, `all`/`public` ke wali (staf dicentang manual); wali dapat dipersempit per rombel/tingkat lewat API. Murid tidak pernah jadi sasaran. Isi: `*judul*` + isi sebagai teks polos (pengganti `{{...}}` tidak diproses), dipotong 1.000 karakter dengan "Selengkapnya di portal sekolah."; deret 16 digit ditolak.
  - Maksimal satu siaran per pengumuman. Pengumuman ditarik ke draf (tombol, atau PUT berstatus draf) atau dihapus: pesan siaran yang masih antre menjadi `skipped/cancelled`; yang sudah terkirim tidak disentuh.
  - Siaran memakai prioritas antrean 2 dan **jeda minimum 10 detik** antar pesan walau pengaturan sekolah lebih kecil (pesan lain tidak berubah); batas harian, antrean cadangan, jendela kirim, dan kedaluwarsa tetap berlaku.
  - **Opt-out siaran**: tab baru Notifikasi WhatsApp > Opt-out siaran (izin `message:manage`) untuk menandai wali yang menolak siaran, berdasarkan nomor ternormalisasi. Siaran melewati mereka (`excluded.optedOut`); pesan langsung dan pesan otomatis tetap terkirim, pratinjau pesan langsung hanya menampilkan peringatan (`optedOutWarning`).
  - Migrasi 0117 (aditif; RLS, GRANT, FK komposit): `announcement` + UNIQUE `(school_id, id)`; `msg_batch` + `announcement_id` (FK komposit `ON DELETE SET NULL (announcement_id)`, indeks unik parsial satu siaran per pengumuman); tabel `msg_opt_out` (PK `(school_id, phone)`, ditambah kolom `id` agar bisa dialamatkan tanpa nomor utuh).
  - API baru (OpenAPI): `POST /v1/announcements/{id}/broadcast/preview`, `POST /v1/announcements/{id}/broadcast`, `GET /v1/announcements/{id}/broadcast` (status), dan `GET/PUT /v1/messaging/opt-outs`, `DELETE /v1/messaging/opt-outs/{id}`. Siaran butuh `announcement:manage` + `message:broadcast` dan modul `announcements` + `messaging`. `POST /v1/messaging/recipients/preview` menambah `optedOutWarning`. Galat baru: `already_broadcast`, `not_published`, `announcement_expired`, `broadcast_target`. Audit: `announcement.broadcast`, `announcement.broadcast.cancel`, `messaging.opt_out.set`, `messaging.opt_out.remove`.
  - Panduan Pengumuman/WhatsApp di Dokumentasi diperluas (id, en, su).

- **Surat sebagai lampiran WhatsApp** (tahap D rancangan siaran): di rincian surat keluar yang sudah ditandatangani (dan belum dicabut), tombol **Kirim lewat WhatsApp** membuat PDF surat di perangkat, mengunggahnya, lalu membuka tab Pesan langsung dengan PDF terlampir dan, bila surat untuk murid tertentu, murid itu sudah terpilih (pesan ke wali muridnya; bisa diubah). Surat tanpa murid: penerima dipilih manual. Alur penerbitan, penandatanganan, dan pencabutan surat tidak berubah.
  - `POST /v1/letters/{id}/whatsapp-attachment` (izin `letter:read` + `message:send`; modul `administration` + `messaging`; JSON `{fileName, dataBase64}`, maks 2 MB asli): server memverifikasi isi berupa PDF (magic bytes) dan **menolak bila SHA-256 unggahan berbeda dari `signed_document.pdf_sha256`** (409 `hash_mismatch`); hash belum terdaftar didaftarkan dari unggahan itu hanya oleh penandatangan atau pemilik `letter:manage` (409 `hash_not_registered` selain itu). Surat dicabut: 409 `revoked`; belum ditandatangani: 409 `not_signed`; surat sekolah lain: 404 (RLS). Balikan sama dengan `POST /v1/messaging/attachments`, dan lampirannya dipakai lewat `POST /v1/messaging/batches` yang ada. Audit `letter.whatsapp`.
  - Tanpa migrasi: `msg_attachment` tidak diberi `letter_id` (rujukan surat tercatat di audit `letter.whatsapp`; `letter` memang tidak punya UNIQUE `(school_id, id)`).
  - Panduan Notifikasi WhatsApp di Dokumentasi diperluas (id, en, su).

- **Header dan footer pesan WhatsApp**: tiap sekolah dapat mengisi teks pembuka dan penutup (beberapa baris, format `*tebal*` dst., pengganti `{{school}}`, maks 300 karakter) di Notifikasi WhatsApp > Pengaturan, lengkap dengan pratinjau gelembung. Dipasang saat kirim (header + isi + footer): berlaku juga untuk pesan yang masih antre dan pesan uji, sedangkan isi pesan di riwayat tetap asli. Kosong = persis seperti sebelumnya. Kolom baru `header_text`/`footer_text` di `msg_setting` (migrasi 0114, aditif); `PUT /v1/messaging/settings` menerima `headerText`/`footerText` (opsional; dihilangkan = tidak diubah).

### Diubah

- **Templat pesan WhatsApp**: kolom isi lebih tinggi untuk pesan beberapa baris, dan pratinjau tampil sebagai gelembung obrolan WhatsApp dengan format `*tebal*`, `_miring_`, `~coret~`, dan kode. Teks yang dikirim tidak berubah.

- **Pesan uji tetap terkirim walau pengiriman otomatis sekolah dimatikan** (sebelumnya langsung berstatus "dilewati"). Pesan lain tetap dilewati.

- **Pustaka WhatsApp di worker: Baileys** (`@whiskeysockets/baileys`, versi 7.0.0-rc14 dikunci persis). Tanpa Chrome/Chromium dan
  puppeteer: memori per sekolah turun dari sekitar 300 MB menjadi beberapa puluh MB, dan Dockerfile/server tidak perlu memasang
  Chrome. Batas `WA_MAX_CLIENTS` tetap berlaku (bawaan 20). Sambung ulang untuk putus sementara otomatis (jeda bertahap); bila
  dikeluarkan dari ponsel (logout) kredensial dibuang dan status menjadi Terputus; sesi yang diambil perangkat lain tidak
  direbut kembali. Pembatasan laju WhatsApp muncul sebagai galat kirim biasa dan dicoba ulang oleh aturan kirim ulang.
- **Sesi WhatsApp disimpan di database**, tabel baru `wa_auth_state` (migrasi 0113, aditif): satu baris per kunci, nilai
  terenkripsi AES-256-GCM dari `AUTH_SECRET`, RLS dipaksa, dan peran aplikasi (API) tidak punya akses baca sama sekali. Sesi
  bertahan saat worker dimulai ulang, ikut cadangan database, dan tidak lagi bergantung pada folder `.wa-sessions`.
  Kredensial tidak dicatat ke log maupun audit. Mengganti `AUTH_SECRET` membuat sesi tersimpan tak terbaca; sekolah perlu
  menautkan ulang.
- Kartu Status worker di konsol platform tidak lagi menampilkan Chrome: kini menampilkan pustaka (Baileys) dan waktu laporan
  terakhir. Pada API, `runtime.chrome` menjadi opsional dan usang (laporan worker lama masih terbaca).

### Dihapus

- Variabel `WA_CHROME_PATH` dan `WA_SESSION_DIR` (diabaikan bila masih ada di `.env`), dependensi whatsapp-web.js, serta
  pembersih folder sesi lama.

### Perlu tindakan saat memperbarui

- **Semua sekolah yang sudah tertaut WhatsApp harus memindai ulang kode QR satu kali.** Sesi whatsapp-web.js tidak bisa
  dipindahkan ke Baileys. Setelah worker baru berjalan, akun sekolah yang sebelumnya Terhubung kembali ke Menunggu pemindaian;
  pesan tetap antre dan terkirim setelah tertaut ulang (pesan yang melewati masa kedaluwarsa sesuai aturan yang ada tetap
  dibuang). Di ponsel: Perangkat tertaut > Tautkan perangkat. Halaman Notifikasi WhatsApp menampilkan pengingat ini di bawah
  kode QR.
- Folder `.wa-sessions` lama (profil Chrome) boleh dihapus dari server setelah semua sekolah tertaut ulang. Hapus juga
  `WA_CHROME_PATH` dan `WA_SESSION_DIR` dari `.env` bila ada.

## [0.5.0] - 2026-11-15

Revisi kurikulum selesai (Fase 3 sampai 5). Nomor rilis sebelumnya (1.0.0 sampai 1.4.0) diubah menjadi 0.0.0 sampai 0.4.0;
v1.0.0 disimpan untuk rilis stabil berikutnya. Tag lamanya kini bernama `archive/v0.x.y`.

Fase 3 (asesmen dan rapor), tahap 3.3 sampai 3.5: kaitan tujuan pembelajaran (TP), ketercapaian TP per murid, narasi rapor dari
TP, serta remedial dan pengayaan. Nilai akhir, predikat, rekap, dan portal nilai tidak berubah selama sekolah tidak memilih
kebijakan nilai remedial selain "hanya mencatat" (bawaan). Rapor murid yang belum punya status TP sama persis dengan
v0.4.0 (teks per predikat, bentuk data versi 1); hanya murid dan mata pelajaran yang punya ketercapaian TP mendapat narasi baru.

### Ditambahkan

- **Kaitan penilaian ke TP.** Guru dapat mengaitkan sebuah penilaian ke satu atau beberapa TP mata pelajaran yang sama (maksimal
  20 per penilaian; TP harus aktif) saat membuat atau mengubah penilaian, atau lewat pengaturan khusus. Satu skor penilaian
  berlaku untuk semua TP yang dikaitkan; guru yang butuh ketelitian per TP membuat penilaian per TP. Penilaian hasil ujian CBT
  boleh dikaitkan, dan mengirim ulang nilai ujian tidak menghapus kaitannya. Selama rapor kelas final, kaitan tidak dapat diubah.
- **Ketercapaian TP per murid** (matriks murid x TP per kelas, mata pelajaran, dan semester). Dihitung saat dibuka dari skor
  penilaian sumatif yang dikaitkan: persen, status tercapai atau belum, label level, dan asal ambangnya. Penilaian formatif
  tidak dihitung; ringkasannya tampil terpisah sebagai kemajuan. Ambang dicari berjenjang: kriteria ketercapaian per TP
  (angka, interval, rubrik, atau deskriptor; menurut tingkat dan jurusan kelas) lalu KKM mata pelajaran lalu KKM sekolah.
- **Aturan agregasi** bila satu TP dinilai beberapa kali: rata-rata (bawaan), penilaian terbaru, atau nilai tertinggi. Diatur
  per sekolah di pengaturan nilai, ikut disalin ke konfigurasi beku semester (semester yang sudah dibekukan tidak berubah bila
  pengaturan diubah), dan ditolak bila semester aktif sudah punya rapor final, sama seperti mengubah bobot dan KKM.
- **Keputusan guru atas ketercapaian TP** (override) per murid dan TP: status tercapai atau belum, label level, dan alasan
  (maksimal 500 karakter). Keputusan guru menang atas hitungan dan berlaku untuk TP tanpa angka (mis. observasi). Ditolak bila
  rapor murid itu pada semester tersebut sudah final.
- **Versi TP.** Mengubah teks TP yang sudah dipakai penilaian (selain yang sudah dipakai alur tujuan pembelajaran terbit)
  membuat versi baru: penilaian dan alur lama tetap menunjuk versi lama, dan versi lama dinonaktifkan. Menghapus TP yang
  dikaitkan ke penilaian atau sudah punya keputusan guru ditolak (`in_use`).
- Kode galat baru: `objective_subject_mismatch`, `objective_inactive`, `too_many_objectives` (terjemahan id, en, su).
- **Narasi rapor dari TP.** Deskripsi capaian tiap mata pelajaran kini disusun otomatis dari ketercapaian TP murid itu: TP yang
  tercapai disebut sebagai kekuatan (persen tertinggi dulu) dan TP yang belum tercapai sebagai bahan bimbingan (persen terendah
  dulu), paling banyak 2 TP per sisi. Persen yang sama diurutkan menurut alur tujuan pembelajaran (ATP) yang terbit, lalu urutan
  TP. Bila semua TP tercapai, kalimat bimbingan tidak ditulis. Hanya TP yang punya status (dari skor atau keputusan guru) yang
  dihitung; penilaian formatif tidak ikut. Murid tanpa TP berstatus di suatu mata pelajaran tetap mendapat teks per predikat
  seperti sebelumnya.
- **Prioritas teks**: suntingan guru menang atas narasi dari TP, dan narasi dari TP menang atas teks per predikat. Menghapus
  suntingan mengembalikan teks otomatis. Rapor draf selalu memakai data terkini; saat difinalkan, teks yang berlaku dibekukan
  ke rapor (disertai ringkasan TP yang disebut) dan rapor final tidak berubah walau skor berubah kemudian. Buka kembali rapor
  mempertahankan suntingan guru dan menghitung ulang teks otomatis; finalisasi ulang membekukan lagi.
- **Penanda narasi usang.** Setiap suntingan guru mencatat teks otomatis saat itu. Bila skor atau TP berubah sehingga teks
  otomatis berbeda, daftar deskripsi menandai suntingan itu `stale`, dan finalisasi mengembalikan jumlahnya
  (`staleNarratives`) sebagai peringatan tanpa menghentikan finalisasi.
- **Pengaturan narasi sekolah** di pengaturan rapor: jumlah TP per sisi (1-5, bawaan 2) dan templat kalimat kekuatan dan
  bimbingan (harus memuat `{tp}`, maksimal 300 karakter; kosong = templat bawaan). Templat berlaku per sekolah, bukan per
  bahasa tampilan. Di kelas bermode deskriptif (Fase A) narasi dari TP juga memenuhi syarat kelengkapan deskripsi.
- **Remedial dan pengayaan.** Guru mencatat kegiatan pendampingan (remedial atau pengayaan) per kelas, mata pelajaran, dan
  semester: judul, keterangan, tanggal, TP sasaran, dan murid peserta beserta status (direncanakan, berjalan, selesai, batal) dan
  catatan hasil. Pengayaan hanya dicatat dan tidak memengaruhi nilai.
- **Percobaan remedial.** Hasil asesmen ulang dicatat per penilaian dan murid (percobaan ke-1, ke-2, dan seterusnya, maksimal 20)
  dengan nilai, tanggal, catatan, dan pendampingan terkait. Nilai asli di buku nilai tidak pernah ditimpa. Nilai remedial tidak
  boleh melebihi skor maksimum penilaian (`score_out_of_range`). Mengirim ulang nilai ujian CBT hanya mengubah skor asli;
  percobaan remedial tetap, dan audit mencatat jumlah skor yang berubah.
- **Kebijakan nilai remedial** di pengaturan nilai (pemegang izin konfigurasi nilai): hanya mencatat (`record_only`, bawaan:
  nilai akhir tetap dari skor asli), memakai percobaan terakhir (`replace_latest`), nilai tertinggi (`max`), tertinggi dengan
  batas KKM efektif mata pelajaran (`cap_at_criteria`: remedial paling tinggi menaikkan ke KKM, skor asli yang sudah di atas
  KKM tidak diturunkan), atau rata-rata skor asli dan percobaan terakhir (`mean_with_original`). Tidak ada aturan nasional,
  jadi kebijakan diserahkan ke sekolah dan tidak dikunci. Nilai efektif dipakai nilai akhir (rekap, leger, rapor draf, portal)
  dan ketercapaian TP. Kebijakan ikut disalin ke konfigurasi beku semester (semester yang sudah dibekukan tidak berubah bila
  kebijakan diubah; salinan lama dibaca sebagai hanya mencatat) dan ditolak (`report_final`) bila semester aktif sudah punya
  rapor final. Rapor final tetap dari snapshot dan tidak berubah oleh hasil remedial.
- **Daftar murid yang perlu remedial** per kelas, mata pelajaran, dan semester: murid dengan skor asli di bawah KKM efektif pada
  penilaian sumatif, beserta nilai efektif dan apakah masih di bawah KKM.
- Rekap nilai membawa `remedial` (jumlah percobaan dan sumber nilai) per murid hanya bila ada percobaan, dan `remedialPolicy`
  hanya bila kebijakan bukan bawaan; nilai portal membawa penanda yang sama per mata pelajaran. Kode galat baru:
  `score_out_of_range`, `too_many_attempts`, `invalid_dates` (terjemahan id, en, su).
- **Mutasi murid dan riwayat rombel.** Sekolah dapat mencatat murid pindah atau putus sekolah (tanggal efektif, alasan, sekolah
  tujuan beserta NPSN, nomor dan tanggal surat) dan murid pindahan masuk (membuat murid, penempatan kelas, dan sekolah asal).
  Murid yang keluar mempertahankan penempatannya, dan keterangan nilai dari rapor draf semester berjalan dibekukan saat ia keluar.
  Mutasi dapat diubah keterangannya dan mutasi keluar dapat dibatalkan (status kembali aktif). Murid berstatus pindah lama yang
  belum tercatat dapat dilengkapi catatannya. Halaman riwayat akademik murid menampilkan rombel per tahun ajaran beserta
  perpindahannya, keputusan kenaikan, status rapor, dan mutasi.
- **Rapor final murid pindah tidak lagi hilang dari daftar kelas.** Murid yang keluar sesudah suatu semester berakhir tetap tampil
  di daftar rapor kelas semester itu, dan ikut bila rapor kelas dibuka kembali lalu difinalkan ulang. Murid yang pindah rombel
  setelah semester berakhir tetap tercatat di rombel lamanya untuk semester itu. Sekolah tanpa mutasi atau perpindahan rombel
  melihat daftar yang sama persis seperti sebelumnya.
- **Larangan mutasi pada semester genap tingkat akhir.** Pindah sekolah (keluar atau masuk) pada semester terakhir tahun ajaran
  untuk kelas tingkat akhir ditolak (`transfer_final_level_even_semester`). Admin dengan izin kelola sekolah dapat menimpanya
  dengan alasan tertulis yang tercatat pada mutasi dan audit; tanpa izin itu galatnya `exception_requires_school_manage`. Putus
  sekolah tidak terkena larangan.
- Kode galat baru: `transfer_final_level_even_semester`, `exception_requires_school_manage`, `student_not_active`,
  `transfer_not_cancellable`, `student_status_changed`, `transfer_superseded` (terjemahan id, en, su).
- **Pilihan mata pelajaran per murid (data dan aturan).** Sekolah dapat menandai sebuah mapel di sebuah rombel sebagai "berdasarkan
  pilihan" (hanya diikuti murid yang terdaftar), lalu mencatat pilihan tiap murid untuk satu tahun ajaran atau satu semester
  (dengan "ganti pilihan mulai semester X"). Pilihan agama dapat diisi dari agama murid tanpa menebak; murid yang agamanya kosong
  atau tidak punya pasangan mapel dilaporkan terpisah. Aturan pilihan per sekolah (jumlah dipilih, jumlah minimal ditawarkan,
  satu seni, satu agama, batas ganti pilihan) disimpan sebagai data dan bawaannya hanya peringatan; sekolah boleh menyalakan
  penolakan per aturan. Ringkasan rombel menampilkan peringatan dan murid yang belum memilih. Izin baru `subject_choice:manage`
  (admin sekolah, kurikulum, operator; wali kelas boleh mengatur rombelnya sendiri). Tahap ini hanya data dan aturan: nilai,
  rekap, rapor, portal, jadwal, dan absensi belum berubah, dan sekolah tanpa penanda mapel identik dengan sebelumnya. Mengubah
  pilihan yang memengaruhi semester dengan rapor final ditolak (`report_final`). Kode galat baru: `subject_not_selected_mode`,
  `choice_rule_violation`, `scope_overlap`, `choice_locked`.
- **Pilihan mapel memengaruhi nilai, rapor, dan portal.** Untuk mapel yang ditandai "berdasarkan pilihan" di sebuah rombel,
  hanya murid yang mengambilnya (setahun atau pada semester yang dinilai) yang muncul di lembar skor, rekap mapel, matriks kelas,
  ketercapaian TP, remedial, pendampingan, deskripsi capaian, dan hitungan `total`/`filled` penilaian; menyimpan skor, keputusan
  TP, percobaan remedial, deskripsi, atau peserta pendampingan untuk murid yang tidak mengambil mapel itu ditolak
  (`student_not_taking_subject`). Pada matriks kelas, sel mapel yang tidak diambil murid ditandai `notTaken`. Rapor per murid
  hanya memuat mapel yang ia ambil; murid tidak dianggap "belum lengkap" untuk mapel yang tidak ia ambil (finalisasi tidak lagi
  memaksa `force` untuk kelas campuran), dan rata-rata serta peringkat dihitung atas mapel yang diambil masing-masing murid
  (sekolah yang menilai peringkat lintas pilihan tidak adil dapat mematikan tampilan peringkat di pengaturan rapor). Portal wali
  dan murid menampilkan nilai dan skor terbaru hanya untuk mapel yang diambil anak. Dorong nilai ujian ke buku nilai hanya
  memberi skor kepada murid yang mengambil mapel ujian dan melaporkan jumlah yang dilewati (`skippedNotTaking`). Skor lama murid
  yang belum terdaftar tidak dihapus: skor itu hanya tersembunyi dan tampil lagi bila penanda dimatikan atau murid didaftarkan.
  Sekolah tanpa penanda identik dengan sebelumnya; rapor final tetap dari snapshot dan bentuk dokumen rapor tidak berubah.
  Kode galat baru: `student_not_taking_subject`.
- **Legger kelas.** Halaman baru "Legger" (dari tombol di halaman Rapor) menampilkan nilai akhir seluruh murid satu kelas pada
  satu semester dalam satu matriks murid x mapel, lengkap dengan predikat di bawah KKM, rata-rata, peringkat (bila pengaturan rapor
  menampilkannya), sakit, izin, alpa, terlambat, status rapor (draf atau final), dan sumber angka. Rapor final dibaca dari
  snapshot (tidak berubah walau skor diubah kemudian); draf dihitung dari nilai terkini dengan rumus yang sama dengan rapor dan
  rekap. Daftar murid sama dengan daftar rapor (aktif, lulusan, dan murid pindah atau keluar sesudah semester berakhir); sel mapel
  yang tidak diambil murid ditandai `notTaken` dan tidak masuk rata-rata. Kelas bermode rapor deskriptif memuat penanda
  `reportMode` supaya angka tidak dibagikan ke wali. Unduh Excel dan cetak atau simpan PDF dibuat di peramban. Endpoint baru
  `GET /v1/report-cards/ledger` (izin `report_card:read` dan wali kelas itu atau pemegang kelola rapor; modul `grades`; 400
  `invalid_reference`), tanpa migrasi. Layar kirim nilai ujian ke buku nilai kini memberi tahu jumlah murid yang dilewati karena
  tidak mengambil mapel, dan galat `student_not_taking_subject` memiliki pesan terjemahan.
- **Berita acara musyawarah dewan pendidik dan tinggal kelas di tingkat akhir.** Halaman baru "Berita acara" (dari tombol di halaman
  Kenaikan kelas) mencatat hasil rapat dewan pendidik per tahun ajaran: jenis rapat (kenaikan kelas, kelulusan, lainnya), tanggal,
  tempat, kelas opsional, agenda, ringkasan, ketua, sekretaris, dan peserta (guru atau nama bebas, peran, jabatan). Keputusan
  kenaikan murid ditautkan ke berita acara, di wizard Kenaikan kelas (per murid atau per kelas) atau dengan mencentang murid di
  berita acara; menautkan tidak mengubah keputusan, dan tanggal musyawarah murid mengikuti tanggal berita acara. Rekap (jumlah naik,
  tinggal, dan lulus total dan per kelas, serta daftar murid tinggal kelas dengan alasan dan tindak lanjut) dihitung dari keputusan
  tertaut; saat berita acara difinalkan rekap itu dibekukan dan keputusan tertaut terkunci (409 `meeting_final`) sampai berita acara
  dibuka kembali. Berita acara dapat dicetak atau disimpan sebagai PDF dari peramban. Endpoint baru `GET/POST /v1/council-meetings`,
  `GET/PUT/DELETE /v1/council-meetings/{id}`, `POST /v1/council-meetings/{id}/finalize`, `POST .../reopen`,
  `PUT .../decisions`, dan laporan ringkas `GET /v1/academic-years/{id}/promotions/summary` (baca: `report_card:read_all`; tulis:
  `promotion:manage`). `PUT /v1/academic-years/{id}/promotions` menerima `meetingId` per baris (dihilangkan = dipertahankan) dan
  daftar keputusan mengembalikannya hanya bila tertaut. Migrasi 0103 (aditif): tabel `council_meeting` dan
  `council_meeting_attendee` (RLS dan kunci asing komposit) serta kolom `promotion_decision.meeting_id` (boleh kosong).
- **Tinggal kelas di tingkat akhir kini mendapat kelas tujuan.** Salin tahun ajaran menyalin kelas tingkat akhir (nama dan tingkat
  sama, beserta wali kelas dan penugasan guru) hanya bila sudah ada murid yang diputuskan tinggal kelas di kelas itu (parameter
  `copyFinalLevelForRetained`, bawaan true; peringatan `final_level_copied_for_retained`); bila kelas sebaya hasil kenaikan dengan
  nama yang sama sudah ada, murid itu bergabung di sana tanpa salinan. Di langkah Keputusan siswa, murid tingkat akhir yang tinggal
  kelas dapat dipilihkan kelas tujuan eksplisit di tahun tujuan. Tanpa kelas tujuan, murid tetap dilaporkan `no_target_class` seperti
  sebelumnya. Pendaftaran tahun sumber tidak dihapus sehingga riwayat rombel utuh. Tanpa keputusan tinggal kelas di tingkat akhir,
  hasil salin tahun ajaran tidak berubah.
- **Kelulusan.** Halaman baru "Kelulusan" (dari tombol di halaman Kenaikan kelas dan menu samping) untuk sekolah yang ingin menetapkan
  kelulusan secara formal. Per tahun ajaran, sekolah mengatur kriteria: bobot nilai rapor dan bobot tiap ujian sekolah (jumlah bobot
  tidak harus 100; yang dipakai porsinya), rapor yang dipakai (tahun terakhir, semua rapor final, atau tingkat tertentu), pembulatan,
  rata-rata minimal, nilai minimal mapel wajib, daftar mapel wajib, teks kriteria, tanggal pengumuman, dan templat nomor SKL. Tidak ada
  angka bawaan: semuanya pilihan sekolah. Sekolah mencatat ujian sekolah (nama dan bentuk bebas) dan nilainya per murid dan mapel
  (ketik atau tempel dari spreadsheet). Edusync menghitung SARAN nilai kelulusan per mapel dan rata-rata dari nilai rapor (hanya
  dari rapor yang sudah final; tidak pernah dihitung ulang dari data hidup) dan nilai ujian, menandai murid yang rapornya belum final
  atau nilainya belum lengkap, dan menjelaskan kriteria yang belum terpenuhi; sekolah yang menetapkan hasilnya (lulus, tidak lulus,
  atau ditunda) dengan tanggal kelulusan, catatan, dan berita acara opsional. Penetapan membekukan transkrip (nilai rapor per
  semester, nilai ujian, nilai kelulusan per mapel, rata-rata, kriteria yang dipakai), membuat nomor SKL dari templat, dan menulis
  keputusan kenaikan murid (lulus menjadi `graduate`, tidak lulus menjadi `retain`, ditunda tidak ditulis). Rapor yang belum final
  atau nilai yang belum lengkap hanya dapat ditetapkan dengan `force` dan alasan tertulis yang ikut dibekukan. Penetapan dapat dibuka
  kembali (transkrip dibuang dan keputusan kenaikan yang ditulisnya dicabut; nomor SKL tetap) selama keputusan kenaikannya belum
  diterapkan atau berita acara tertaut belum final. Nomor ijazah diketik operator (unik per sekolah; Edusync tidak membuat format dan
  tidak mencetak ijazah) dan boleh dicatat setelah penetapan final. SKL dan transkrip dicetak atau disimpan sebagai PDF dari peramban.
  Status murid `graduated` tetap hanya berubah saat kenaikan kelas diterapkan. Tahun ajaran dengan kriteria kelulusan: keputusan
  `graduate` di wizard kenaikan hanya berlaku bila sudah ditetapkan (409 `graduation_not_determined`; keputusan yang berbeda dari
  penetapan final ditolak 409 `graduation_final`) dan penerapan melewati keputusan lulus yang belum ditetapkan
  (`graduation_not_determined` pada `unplaced`). Sekolah tanpa kriteria kelulusan identik dengan sebelumnya. Penetapan final
  mengunci kriteria, ujian, dan nilai ujian tahun itu (409 `graduation_final`). Endpoint baru: `GET/PUT/DELETE
  /v1/academic-years/{id}/graduation-policy`, `GET/POST /v1/academic-years/{id}/school-exams`, `PUT/DELETE /v1/school-exams/{id}`,
  `GET/PUT /v1/school-exams/{id}/scores`, `GET/PUT /v1/academic-years/{id}/graduations`, `POST .../graduations/finalize`, `POST
  .../graduations/reopen`, dan `PUT .../graduations/diploma-numbers` (izin baru `graduation:read` untuk Admin sekolah, Kurikulum,
  Kepala sekolah, dan Operator; `graduation:manage` untuk Admin sekolah dan Kurikulum; modul `grades`). Daftar keputusan kenaikan
  memuat `graduationPolicy` dan `graduationResult` hanya bila tahun itu punya kriteria. Migrasi 0104 (aditif): tabel
  `graduation_policy`, `school_exam`, `school_exam_score`, dan `graduation_decision` (RLS, kunci asing komposit, CHECK, dan nomor
  unik per sekolah).
- **Jadwal paralel dan kelas gabungan.** Satu slot jadwal kelas (hari + jam) kini boleh berisi beberapa sel pada jalur (`lane` 0 sampai 9)
  berbeda, hanya bila semua mata pelajaran di slot itu bermode pilihan (`selected`) di kelas itu; selain itu ditolak 400
  `parallel_requires_selected` (sel tunggal di jalur 0 tetap boleh berisi mapel apa pun). Beberapa rombel dapat membentuk satu
  pertemuan gabungan lewat `combinedKey` yang sama: sel di kelas berbeda dengan guru, mapel, hari, jam, dan cakupan (setahun atau
  semester) yang sama tidak dihitung bentrok guru (`teacher_busy`); anggota yang tidak cocok ditolak 400 `combined_mismatch`. Tanpa
  `combinedKey`, `teacher_busy` persis seperti sebelumnya, dan seorang guru tetap tidak bisa mengisi dua jalur di slot yang sama.
  `PUT /v1/schedule/cell` menerima `lane` dan `combinedKey` opsional, `DELETE /v1/schedule/cell` menerima `lane` (bawaan 0), dan
  `GET /v1/schedule` memuat `lane` dan `combinedKey` hanya pada sel yang bukan bawaan (sparse). Halaman Jadwal pelajaran menampilkan
  beberapa kartu per slot (label Paralel dan Gabungan), tombol Tambah jalur paralel, dan pilihan Pertemuan gabungan dengan kelas lain
  (id, en, su; bantuan di artikel Pilihan mata pelajaran). Sekolah yang tidak memakai jalur paralel atau kelas gabungan tidak melihat
  perubahan apa pun. Absensi per jam, jadwal hari ini, dan laporan jam belum diisi masih memperlakukan tiap sel sebagai sel biasa
  (roster pengambil dan absensi gabungan menyusul di tahap berikutnya). Migrasi 0105: kolom `lane` dan `combined_key` pada
  `schedule_entry` (berdefault aman, tanpa backfill) dan penggantian indeks unik jadwal: indeks slot kelas kini menyertakan `lane`,
  indeks slot guru dibatasi pada sel tanpa kunci gabungan (indeks baru dibuat sebelum yang lama dihapus; keunikan lama terjaga
  persis karena semua baris lama berjalur 0 dan tanpa kunci).
- **Absensi per jam untuk mapel pilihan dan pertemuan gabungan** (tahap 3B.4). Lembar absensi satu jam (`GET` dan `PUT
  /v1/lesson-attendance`) untuk mapel yang berpenanda pilihan di rombelnya kini hanya memuat murid yang mengambil mapel itu pada
  semester tanggal tersebut; menyimpan untuk murid yang tidak mengambil ditolak 400 `invalid_reference`. Mapel tanpa penanda
  persis seperti sebelumnya. Endpoint baru `GET` dan `PUT /v1/lesson-attendance/combined` (izin `attendance:read` ditambah guru
  jadwal, guru piket, atau `attendance:configure`, sama dengan absensi satu jam): lembar satu pertemuan gabungan menggabungkan murid
  semua sel ber-`combinedKey` sama, dan satu kali simpan menulis baris `lesson_attendance` ke sel rombel masing-masing murid (skema
  tidak berubah; semua atau tidak sama sekali). Rapor final salah satu murid pada semester tanggal itu menolak 409 `report_final`
  (pada absensi satu jam tetap tanpa penjaga ini seperti sebelumnya). `GET /v1/lessons` dan `GET /v1/attendance/report/lessons-unfilled`
  menghitung `total` dari murid pengambil untuk mapel pilihan dan memuat `lane` serta `combinedKey` hanya bila dipakai (sparse); jam
  tanpa satu pun pengambil tidak pernah dianggap belum diisi, juga pada hitungan `lessons.unfilled` di dasbor. Kartu jam di halaman
  Absensi per jam berlabel Gabungan atau Jalur, dengan tombol Isi bersama dan lembar yang dikelompokkan per rombel (id, en, su;
  bantuan di artikel Pilihan mata pelajaran).
- **Pilihan mapel ikut tahun ajaran baru.** `POST /v1/academic-years/:id/rollover` menyalin penanda mapel pilihan rombel ke kelas hasil
  salinan (`copySubjectChoices`, bawaan true; kelas tujuan yang sudah punya penanda tidak diubah; `participationCopied`, hanya
  bila ada). `POST /v1/academic-years/:id/promotions/apply` membawa pilihan mapel setahun murid yang ditempatkan (`promote` dan `retain`)
  ke tahun tujuan bila kelas tujuannya juga menandai mapel itu pilihan (`copySubjectChoices`, bawaan true): hasil memuat
  `choicesCopied` dan `choicesDropped` (mapel yang tak lagi berpenanda di kelas tujuan), keduanya hanya bila murid punya pilihan.
  Pilihan per semester tidak dibawa, pilihan yang sudah ada di tahun tujuan tidak ditimpa, dan penempatan murid tidak memperhitungkan
  pilihan. Sekolah tanpa mapel pilihan mendapat respons yang sama persis seperti sebelumnya. Tanpa migrasi baru.
- **Ekspor akademik generik** (tahap 3C.5): halaman Ekspor data dan `GET /v1/exports/academic` (`academicYearId`, `semesterId`,
  `dataset`, `format=csv|json`) untuk lima dataset: `rombel`, `class_subjects`, `subject_choices`, `final_grades`, `descriptions`. Format
  `edusync-academic-v1` milik Edusync, BUKAN format impor e-Rapor, Dapodik, atau EMIS (tidak ada klaim kompatibilitas); kode identitas
  (NPSN, NISN, NIS, kode mapel sekolah dan acuan) disertakan untuk pemetaan manual. Nilai akhir dan deskripsi hanya dari snapshot
  rapor final (draf tidak pernah ikut); NIK tidak pernah disertakan dan tidak ada opsi untuk menyertakannya. CSV UTF-8 dengan BOM,
  pemisah `;`, sel berawalan rumus diberi apostrof; JSON memuat kamus kolom. Izin baru `data_export:run` (admin sekolah, kurikulum,
  operator; menyebar ke sekolah lama lewat sinkron peran); dataset nilai dan deskripsi memerlukan modul `grades` (400
  `dataset_requires_module`). Setiap ekspor tercatat di jejak audit. Tanpa migrasi baru.
- **Kerangka profil kokurikuler** (fase 4, tahap 4.1; rancangan: `docs/rancangan-fase-4-kokurikuler-madrasah.md`): halaman Pengaturan
  kokurikuler (Nilai dan rapor) untuk mengadopsi kerangka profil dan mengisi rubrik tingkat capaian. Kerangka acuan global
  `GET /v1/reference/profile-frameworks`: `profil_lulusan_2025` (delapan dimensi, Permendikdasmen 13/2025 Pasal 17, sumber resmi; ejaan
  label belum dicocokkan dengan lampiran) dan `panca_cinta_2025` (lima topik, Kepdirjen Pendis 6077/2025, bertanda SUMBER SEKUNDER:
  nama dan urutan dari halaman kanwil, bukan teks resmi; hanya untuk jenjang MI, MTs, MA, MAK). Sekolah mengadopsi lewat
  `POST /v1/cocurricular/profile-items/adopt` (idempoten, tidak menimpa label yang sudah diubah; 400 `framework_not_for_profile`),
  lalu menyimpan daftar butir lewat `GET/PUT /v1/cocurricular/profile-items` (ubah label, nonaktifkan, tambah butir sendiri) dan rubrik
  lewat `GET/PUT /v1/cocurricular/rubric-levels` (maks. 12 tingkat; isian contoh Sangat Baik, Baik, Cukup, Kurang hanya saran di layar,
  bukan data bawaan). Tidak ada baris yang dibuat otomatis saat sekolah dibuat; sekolah yang tidak memakainya identik dengan sebelumnya.
  Izin baru `cocurricular:read` (admin sekolah, kepala sekolah, kurikulum, operator, guru) dan `cocurricular:manage` (admin sekolah,
  kurikulum), menyebar ke sekolah lama lewat sinkron peran; modul `grades`. Migrasi 0106 (empat tabel baru: dua acuan global, dua tabel
  sekolah ber-RLS; tanpa kolom baru pada tabel lama). Kokurikuler bukan mapel dan tidak memengaruhi nilai, peringkat, kenaikan, atau
  kelulusan. Program, penilaian, dan rapor kokurikuler menyusul di tahap 4.2 sampai 4.4.
- **Program kokurikuler** (fase 4, tahap 4.2): halaman Program kokurikuler (Nilai dan rapor) berisi daftar program per tahun ajaran
  (kartu di ponsel, tabel di layar lebar; guru dengan izin baca hanya melihat) dan halaman detail untuk mengelola rombel peserta,
  butir sasaran (dimensi profil lulusan atau topik Panca Cinta milik sekolah), serta koordinator dan fasilitator. Bentuk program:
  kolaboratif, 7 Kebiasaan Anak Indonesia Hebat, atau lainnya; satu semester atau sepanjang tahun; status draf, aktif, atau ditutup.
  Endpoint `GET/POST /v1/cocurricular/programs`, `GET/PUT/DELETE /v1/cocurricular/programs/:id`, `PUT .../classes`, `.../targets`,
  `.../facilitators` (ganti seluruh daftar), dan `GET /v1/cocurricular/periods-summary` (rencana JP program dibandingkan JP kokurikuler
  pada alokasi kurikulum per tingkat; hanya peringatan, tidak pernah menolak). Butir kerangka yang sudah menjadi sasaran program tidak
  bisa dihapus (409 `item_in_use`; nonaktifkan saja). Tanpa izin baru (memakai `cocurricular:read` dan `cocurricular:manage` dari 4.1);
  modul `grades`. Migrasi 0107 (empat tabel tenant baru ber-RLS dengan FK komposit; tanpa kolom baru pada tabel lama, tanpa baris
  otomatis). Penilaian murid, bukti, dan bagian rapor menyusul di tahap 4.3 dan 4.4; kokurikuler tetap bukan mapel dan tidak
  memengaruhi nilai, peringkat, kenaikan, atau kelulusan.
- **Penilaian kokurikuler** (fase 4, tahap 4.3): tab Penilaian dan Bukti pada halaman program kokurikuler. Guru menilai tiap murid pada
  butir sasaran program per semester dan rombel dengan satu tingkat rubrik sekolah dan/atau catatan (maks. 1000 karakter); hanya
  penilaian sumatif yang disimpan. Layar: kartu per murid di ponsel, matriks murid x butir dari lebar `lg`, isi massal per butir, simpan
  eksplisit dengan penanda belum disimpan (batch dibagi otomatis per 500 sel). Endpoint `GET /v1/cocurricular/programs/:id/assessments`
  dan `.../assessment-options`, `PUT .../assessments` (upsert; sel kosong menghapus), serta `GET/POST/DELETE .../evidence` (bukti karya
  hanya TAUTAN https, maks. 500 karakter, per rombel atau program; unggah berkas belum ada). **Hak menilai kontekstual** tanpa izin baru:
  `cocurricular:manage`, koordinator program (semua rombel program), atau fasilitator rombel itu; gerbang rute cukup
  `cocurricular:read`. Guru lain ditolak (403) dan tidak melihat penilaian rombel yang bukan miliknya (kepala sekolah, kurikulum, dan
  operator melihat semua tanpa dapat mengubah). Galat baru: 409 `report_final` (rapor murid itu pada semester itu sudah final; buka
  kembali dulu), 409 `program_closed`, 400 `student_not_in_class`, 400 `too_many_items` (> 500 sel), 400 `invalid_url`. Program yang
  sudah dinilai tidak bisa dihapus, dan rombel atau butir yang sudah dinilai tidak bisa dilepas dari program: 409
  `cocurricular_assessed` (atau `report_final` bila penilaian itu ada pada rapor yang sudah final); tingkat rubrik yang sudah dipakai
  tidak bisa dihapus (409 `item_in_use`; nonaktifkan). Migrasi 0108 (dua tabel tenant baru ber-RLS dengan FK komposit; tanpa kolom baru
  pada tabel lama, tanpa baris otomatis). Kokurikuler tetap bukan mapel dan tidak memengaruhi nilai, peringkat, kenaikan, atau
  kelulusan; bagian rapor kokurikuler menyusul di tahap 4.4.
- **Rapor kokurikuler** (fase 4, tahap 4.4): dokumen rapor memuat bagian terstruktur `cocurricular` (per program: butir, tingkat rubrik,
  catatan) HANYA bila murid punya penilaian pada program yang diatur tampil di rapor. Murid tanpa penilaian: dokumen dan snapshot
  persis seperti sebelumnya (kunci tidak ada, bentuk data versi 1). Bagian ini ikut dibekukan di snapshot beserta nama butir dan
  tingkatnya (mengganti label sesudah final tidak mengubah rapor; buka kembali untuk memperbarui), terbaca di respons staf dan portal
  orang tua, serta digambar di pratinjau dan PDF. Di Catatan rapor ada tombol "Susun dari penilaian kokurikuler" yang menyusun draf
  deskripsi di layar ke kolom Catatan kokurikuler; guru menyunting dan menyimpannya lewat `PUT /v1/report-cards/sections`, server
  tidak pernah mengisi catatan itu otomatis. Kokurikuler yang belum dinilai TIDAK menghalangi finalisasi: daftar rapor
  (`GET /v1/report-cards`) hanya menambah lencana info sparse `cocurricularMissing: true` bagi murid berstatus draf yang rombelnya ikut
  program kokurikuler aktif yang tampil di rapor tetapi belum dinilai pada semester itu. Tanpa migrasi dan tanpa kolom baru. Bantuan
  baru "Kokurikuler di rapor" (id/en/su).
- **Madrasah** (fase 4, tahap 4.5; migrasi 0109): kolom NSM (8 sampai 16 angka, rentang longgar karena format resmi belum diverifikasi) di Pengaturan
  sekolah tab Identitas, hanya untuk jenjang berotoritas Kemenag (MI, MTs, MA, MAK). Disimpan di tabel baru `school_identifier` (bukan kolom
  `school`; tanpa baris otomatis), unik lintas sekolah (409 `nsm_taken`), diubah lewat `GET/PUT /v1/school/identifier` (izin
  `school:manage`; galat `invalid_nsm`, `nsm_not_applicable`). NSM yang terisi masuk dokumen rapor sebagai kunci sparse `schoolNsm` dan
  tampil di kop pratinjau, PDF, dan portal; ikut dibekukan di snapshot. Sekolah tanpa NSM: dokumen persis seperti sebelumnya. Bank
  kurikulum KMA kini memuat lima nama mapel rumpun PAI dan Bahasa Arab (Al-Qur'an Hadis, Akidah Akhlak, Fikih, SKI, Bahasa Arab)
  untuk MI dan MA, selain MTs; tanpa jam pelajaran dan tanpa mapel khusus MA karena KMA 1503/2025 belum terbaca. Adopsi KMA memberi
  salinan lima mapel itu kelompok `pai_arabic`, dan madrasah mengadopsi kurikulum umum dan KMA bersamaan. Judul PDF rapor, label NSM,
  dan bagian Penilaian kokurikuler di PDF kini mengikuti bahasa pengguna (id/en/su). Bantuan baru "Madrasah" (id/en/su).
- **SMK: struktur keahlian** (fase 5, tahap 5.1; migrasi 0110): hierarki Bidang, Program, dan Konsentrasi Keahlian yang diisi sekolah sendiri
  (tanpa seed: daftar resmi berbeda antarsumber dan lampiran 244/M/2024 belum terbaca; kode Dapodik dan rujukan sumber opsional).
  Tabel baru `vocational_field`, `vocational_program`, `vocational_concentration`, `program_concentration` (tautan jurusan unit kelas ke
  konsentrasi, satu konsentrasi boleh dipakai dua jurusan 3 dan 4 tahun; bukan kolom baru di `program`), dan `vocational_setting`
  (satu baris per sekolah, hanya dibuat saat disimpan). Semua tabel ber-RLS dengan FK komposit. Endpoint `/v1/vocational/fields`,
  `/v1/vocational/programs-of-expertise`, `/v1/vocational/concentrations` (daftar, buat, ubah, hapus; 409 `in_use` bila masih punya
  isi atau tautan) dan `PUT /v1/programs/{id}/concentration`, memakai izin `class:read` dan `class:manage`, bergerbang modul
  `internship` dan hanya jenjang kejuruan (404 `not_vocational`). Halaman baru Kelas, tombol Keahlian (/classes/expertise) dengan
  hierarki bertingkat yang dapat dibuka, dan pilihan konsentrasi di dialog Jurusan. Tanpa perubahan pada kelas, nilai, atau rapor.
- **SMK: rapor berkelompok** (fase 5, tahap 5.2; tanpa migrasi): sakelar baru `GET/PUT /v1/vocational/settings/report` (izin
  `report_card:read` dan `report_card:manage`; bawaan mati) di Pengaturan rapor. Bila menyala, dokumen rapor memuat kunci sparse
  `subjects[].group` (kelompok mapel dari `ref_subject_group`: kunci, label Indonesia, dan bagian; dibekukan di snapshot), mapel diurut
  per kelompok (mapel tanpa kelompok di akhir), dan `expertise` (bidang, program, konsentrasi) bila jurusan rombel ditautkan ke
  konsentrasi. Pratinjau, PDF, dan portal menampilkan subjudul kelompok dan identitas keahlian di kop. Sekolah non-SMK dan SMK tanpa
  sakelar: dokumen, snapshot, leger, saran kelulusan, dan ekspor identik dengan sebelumnya. Bantuan baru "SMK: bidang, program,
  konsentrasi keahlian dan rapor berkelompok" (id/en/su).
- **SMK: PKL ditautkan ke rapor** (fase 5, tahap 5.3; migrasi 0111, aditif): periode PKL kini dapat ditautkan ke semester dan mapel PKL
  (`pkl_period.semester_id` dan `subject_id`, berpasangan, FK komposit; mapel harus aktif dan berjenis PKL, semester pada tahun ajaran
  periode) lewat `semesterId` dan `subjectId` opsional di `POST/PUT /v1/pkl/periods` (galat `pkl_link_incomplete` dan
  `invalid_reference`; dihilangkan saat mengubah = tautan tidak berubah, keduanya null = lepas). Bobot penilai sekolah:industri
  (jumlah 100) dan pola nomor sertifikat diatur lewat `GET/PUT /v1/vocational/settings/pkl` (izin `pkl:read` dan `pkl:manage`,
  jenjang kejuruan; `invalid_weights`, `invalid_pattern`); bobot kosong = rumus lama persis (rata-rata penilai yang ada), dengan bobot
  nilai aspek = rata-rata tertimbang penilai yang mengisi (`pklResult(aspects, scores, weights?)`). Nomor sertifikat PKL
  (`pkl_placement.certificate_no`, unik per sekolah): `PUT /v1/pkl/placements/{id}/certificate` dan penomoran massal
  `POST /v1/pkl/periods/{id}/certificates` (pola bawaan `PKL/{seq}/{code}/{year}` hanya usulan; format resmi tidak ada; galat
  `certificate_taken`, `placement_not_completed`); nomor ikut dicetak di sertifikat PDF. Nilai PKL dikunci saat rapor final: mengisi
  nilai lewat staf, guru pembimbing, atau tautan pembimbing industri pada periode tertaut ditolak `409 report_final` (halaman tautan
  menampilkan keterangan terkunci lewat `reportLocked`), begitu pula mengubah nomor sertifikat dan mengganti atau melepas tautan
  semester yang rapornya final. Lembar nilai dan penempatan bertambah kunci `weights`, `certificateNo`, dan `reportLinked`. UI: bagian
  Masuk rapor di formulir periode, kartu Bobot penilai dan Nomor sertifikat di Pengaturan PKL, nomor di panel nilai, dan saran lama
  PKL (792 JP kelas XII program 3 tahun, 1.368 JP kelas XIII program 4 tahun; salinan struktur kurikulum SMK 2022, hanya saran
  berlabel sumber, bukan validasi) di alokasi mapel PKL. Periode tanpa tautan berperilaku persis seperti sebelumnya.
- **SMK: nilai PKL di rapor** (fase 5, tahap 5.4; tanpa migrasi): untuk periode tertaut, nilai akhir PKL menjadi baris mapel PKL di
  `subjects[]` rapor (kunci sparse `source: "internship"`; predikat memakai ambang PKL) dan rincian per penempatan di kunci dokumen
  `internship` (tempat, tanggal, hari hadir menurut jurnal, pembimbing, nilai per aspek, nilai akhir, predikat, nomor sertifikat).
  Hanya murid yang punya penempatan non-batal yang mengambil mapel itu; dua penempatan pada mapel dan semester yang sama dirata-rata.
  Nilai PKL ikut rata-rata, peringkat, dan kelengkapan finalisasi; leger, saran kelulusan, transkrip, dan ekspor nilai akhir ikut
  otomatis lewat snapshot (tanpa jalur baru). Pratinjau, PDF (blok Praktik Kerja Lapangan), dan portal menampilkannya; mode deskriptif
  membuang angka blok PKL di portal. Tanpa periode tertaut dokumen tetap v1 dan identik. Bantuan baru "Nilai PKL di rapor, bobot
  penilai, dan nomor sertifikat" (id/en/su).
- **SMK: UKK, data dan hasil** (fase 5, tahap 5.5; migrasi 0112, aditif; izin baru `ukk:read` dan `ukk:manage`): modul UKK (Uji Kompetensi
  Keahlian) di bawah gerbang modul `internship` dan jenjang kejuruan. Kegiatan per tahun ajaran, semester, dan konsentrasi keahlian
  (`/v1/ukk/events`) dengan tiga pola (`lsp`, `industry`, `independent`), skema/paket soal, level KKNI, LSP, TUK, dan mitra dunia kerja;
  penguji internal (guru) dan eksternal (isian bebas) diganti sekaligus; hasil per murid dengan percobaan (uji ulang sampai 5), nilai
  praktik, teori, dan akhir, kategori yang diturunkan server dari skala dan dibekukan di baris, serta unit kompetensi (paspor keterampilan).
  Penguji internal boleh mengisi hasil kegiatannya tanpa `ukk:manage`. Skala bawaan (Pedoman UKK SMK TA 2025/2026: LSP biner 75; mandiri
  Belum Kompeten < 61, Cukup Kompeten 61-74, Kompeten 75-90, Sangat Kompeten 91-100) hanya usulan berlabel sumber yang dapat ditimpa
  sekolah per pola; skala pola industri tidak disebut eksplisit di sumber, jadi memakai skala LSP dan ditandai "periksa Pedoman". Bobot
  praktik:teori opsional (kosong = nilai akhir diisi langsung). Nomor sertifikat (kompeten) dan surat keterangan (belum kompeten) lewat
  `POST /v1/ukk/events/{id}/numbers` (pola bawaan `UKK/{seq}/{code}/{year}` hanya usulan, idempoten, satu urutan bersama). Penanda sudah
  dilaporkan ke Dinas dan diunggah ke e-Rapor dicatat manual (bukan integrasi). Pengaturan di `GET/PUT /v1/vocational/settings/ukk`.
  Galat baru: `ukk_assessed`, `event_closed`, `student_not_in_concentration`, `too_many_items`, `invalid_bands`, `invalid_attempt`,
  `max_attempts`. UI: `/ukk`, `/ukk/[id]` (Ringkasan, Penguji, Hasil, Dokumen), dan `/ukk/settings`, mobile lebih dulu. Sekolah tanpa data
  UKK: tidak ada perubahan apa pun.
- **SMK: UKK di rapor, kelulusan, dan ekspor** (fase 5, tahap 5.6; tanpa migrasi): sakelar `inReport` (bawaan mati) menambah kunci dokumen
  sparse `ukk` pada rapor (judul kegiatan, pola, konsentrasi, percobaan terakhir bernilai, nilai akhir, kategori beku, nomor), dibekukan
  di snapshot dan hanya memuat kegiatan yang bukan draf; saat menyala, hasil UKK dikunci `409 report_final` bila rapor murid final. Mode
  deskriptif membuang blok di portal. Syarat kelulusan UKK opsional `requireUkkCompetent` pada kebijakan kelulusan: hanya SARAN (kegagalan
  `ukk_not_competent` atau `ukk_missing` pada saran, tidak pernah menolak penetapan; Pedoman tidak menyatakan UKK menentukan kelulusan);
  skor UKK tidak masuk ijazah. Dataset ekspor baru `ukk_results` (semua percobaan kegiatan non-draf, kategori beku, penanda `is_latest`,
  tanpa NIK, CSV/JSON generik pada `GET /v1/exports/academic`; pemetaan ke templat impor e-Rapor SMK tidak dikarang karena formatnya belum
  diverifikasi). Tanpa sakelar dan tanpa syarat: dokumen rapor, snapshot, leger, saran kelulusan, dan ekspor lain identik dengan
  sebelumnya. Bantuan baru "UKK: kegiatan, penguji, hasil, skala, nomor, dan rapor" (id/en/su).

### Diubah

- **Pindah kelas siswa** (`PUT /v1/students/{id}/class`) kini mencatat riwayat rombel (tanggal efektif dan alasan opsional) dan
  ditolak (`report_final`) bila rapor siswa itu, atau rapor kelas lama atau barunya, sudah final pada semester tahun itu yang
  memuat hari ini atau tanggal efektif; buka kembali rapornya lebih dulu. Sebelumnya pindah kelas selalu diterima dan
  menimpa penempatan tanpa jejak. Sekolah tanpa rapor final tidak melihat perbedaan selain adanya riwayat.

### Catatan rollback

- Kembali ke versi sebelum tahap ini aman dan tidak berefek pada angka: kaitan TP, keputusan guru, dan agregasi tidak dipakai
  versi lama, jadi nilai akhir, predikat, rekap, dan rapor tidak berubah. Tabel dan kolom baru dibiarkan. Kriteria per TP di
  konfigurasi beku disimpan di kolom terpisah sehingga versi lama mengabaikannya (tidak ada galat baca); kriteria per TP di
  pengaturan hidup tetap diabaikan pemecah KKM versi lama. Ketercapaian TP tidak tampil selama rollback dan tampil kembali
  setelah maju lagi. Rapor final tidak terpengaruh (snapshot).
- Narasi rapor dari TP (tahap 3.4): tidak berefek pada angka. Setelah kembali ke versi sebelumnya, deskripsi capaian rapor DRAF
  kembali dari predikat (suntingan guru tetap tampil); rapor final aman karena dibaca dari snapshot (teks dan ringkasan TP
  tampil lagi setelah maju). Kolom pengaturan narasi dibiarkan dan diabaikan versi lama.
- Remedial dan pengayaan (tahap 3.5): kebijakan nilai remedial diabaikan setelah kembali ke versi sebelumnya (kembali ke hanya
  mencatat). Sekolah yang memakai kebijakan selain hanya mencatat akan melihat angka DRAF kembali ke skor asli (nilai akhir,
  rekap, leger, portal, dan ketercapaian TP); rapor final aman karena dibaca dari snapshot. Sekolah dengan kebijakan bawaan
  tidak terpengaruh. Pendampingan, peserta, dan percobaan remedial dibiarkan di database dan tampil lagi setelah maju; kolom
  kebijakan di konfigurasi beku diabaikan versi lama. Disarankan rollback hanya sebelum sekolah memakai kebijakan lain.
- Pilihan mata pelajaran per murid (tahap 3B.1): tabel `class_subject_participation`, `student_subject_enrollment`,
  `subject_choice_rule`, dan `subject_choice_rule_subject` dibiarkan di database; versi lama tidak membacanya sehingga tidak ada
  efek pada nilai, rapor, jadwal, atau absensi (tahap ini memang belum memakainya). Data pilihan tetap ada dan tampil lagi setelah
  maju. Izin `subject_choice:manage` pada peran sekolah dibiarkan dan diabaikan versi lama.
- Pilihan mapel memengaruhi nilai, rapor, dan portal (tahap 3B.2): tidak ada tabel atau kolom baru. Setelah kembali ke versi
  sebelumnya, sekolah yang memakai penanda "berdasarkan pilihan" akan melihat DRAF rapor, rekap, matriks, dan portal kembali
  memuat semua mapel rombel untuk semua murid (murid yang tidak mengambil mapel tampil dengan nilai kosong dan rapor "belum
  lengkap" sampai maju lagi); lembar skor kembali menerima skor untuk semua murid rombel. Skor yang sudah tersimpan tidak
  hilang. Rapor final aman karena dibaca dari snapshot (hanya berisi mapel yang diambil murid). Sekolah tanpa penanda tidak
  terpengaruh.
- Berita acara musyawarah dan tinggal kelas di tingkat akhir (tahap 3C.3): tabel `council_meeting` dan `council_meeting_attendee`
  serta kolom `promotion_decision.meeting_id` dibiarkan di database dan tampil lagi setelah maju. Setelah kembali ke versi
  sebelumnya, halaman dan endpoint berita acara tidak ada; versi lama mengabaikan `meeting_id` sehingga keputusan kenaikan tetap
  berlaku apa adanya (tanggal musyawarah murid yang sudah terisi tidak berubah) dan penguncian oleh berita acara final tidak
  berlaku. Kelas tingkat akhir yang sudah disalin untuk murid yang tinggal kelas tetap ada (kelas biasa) dan murid yang sudah
  ditempatkan di dalamnya tetap di sana; salin tahun ajaran versi lama kembali tidak menyalin kelas tingkat akhir.
- Jadwal paralel dan kelas gabungan (tahap 3B.3): kolom `lane` dan `combined_key` dibiarkan di database. Setelah kembali ke versi
  sebelumnya, sel berjalur lebih dari 0 dan sel bergabung tampil sebagai sel biasa (beberapa kartu di slot yang sama bisa tampil
  tumpang tindih di kisi lama dan tidak dapat diedit) dan tidak ada galat baca. Indeks unik lama (satu sel per kelas per slot, satu
  sel per guru per slot) tidak ada lagi: bila versi lama dipasang ulang dengan `drizzle` dan masih ada baris berjalur lebih dari 0 atau
  ber-kunci, pembuatan indeks lama gagal sampai baris itu dikosongkan. Sekolah yang tidak memakai jalur paralel atau kelas gabungan
  tidak terpengaruh.
- Absensi gabungan dan pilihan mapel pada rollover (tahap 3B.4): tanpa migrasi, jadi tidak ada yang tertinggal di database selain
  baris yang sudah ditulis (penanda mapel pilihan dan pilihan murid di tahun tujuan, absensi per sel). Setelah kembali ke versi
  sebelumnya, lembar absensi satu jam memuat seluruh murid rombel lagi (termasuk yang tidak mengambil mapelnya) dan jumlah
  `total` kembali menghitung seluruh rombel; absensi yang sudah tercatat tetap utuh.
- Ekspor akademik generik (tahap 3C.5): tanpa migrasi dan tanpa tabel baru; hanya izin `data_export:run` ditambahkan ke peran. Setelah
  kembali ke versi sebelumnya rute ekspor hilang dan izin itu diabaikan; baris jejak audit `export.academic` yang sudah ada tetap.
- Kerangka profil kokurikuler (tahap 4.1): tabel `ref_profile_framework`, `ref_profile_framework_item`, `school_profile_item`, dan
  `cocurricular_rubric_level` serta izin `cocurricular:read` dan `cocurricular:manage` dibiarkan di database dan tampil lagi setelah
  maju. Setelah kembali ke versi sebelumnya halaman dan endpoint kokurikuler tidak ada; tidak ada efek pada nilai, rapor, kenaikan,
  atau kelulusan karena belum ada yang membacanya.
- Program kokurikuler (tahap 4.2): tabel `cocurricular_program`, `cocurricular_program_target`, `cocurricular_program_class`, dan
  `cocurricular_facilitator` dibiarkan di database. Setelah kembali ke versi sebelumnya halaman dan endpoint program tidak ada dan
  penghapusan butir kerangka tidak lagi dicegah (FK database tetap menolak menghapus butir yang masih menjadi sasaran program).
- Penilaian kokurikuler (tahap 4.3): tabel `cocurricular_assessment` dan `cocurricular_evidence` dibiarkan di database. Setelah kembali ke
  versi sebelumnya tab dan endpoint penilaian/bukti tidak ada dan tidak berefek pada nilai, rapor, kenaikan, atau kelulusan (belum ada
  yang membacanya). Penjagaan 409 saat menghapus program, melepas rombel/butir, atau menghapus tingkat rubrik yang sudah dinilai tidak
  berlaku di versi lama; FK database (NO ACTION) tetap menolak penghapusan itu (galat umum, bukan 409), jadi data penilaian tidak
  hilang. Sekolah yang belum menilai tidak terpengaruh.
- Madrasah (tahap 4.5): tabel `school_identifier` dan mapel acuan KMA untuk MI/MA dibiarkan di database. Setelah kembali ke versi sebelumnya
  kolom NSM tidak ada dan kunci `schoolNsm` pada snapshot rapor final diabaikan (rapor tetap terbaca tanpa NSM); mapel sekolah yang sudah
  diadopsi tetap utuh. Tidak ada efek pada nilai, kenaikan, atau kelulusan.
- SMK (tahap 5.1 dan 5.2): tabel struktur keahlian dan `vocational_setting` dibiarkan di database. Setelah kembali ke versi sebelumnya
  hierarki keahlian dan sakelar tidak terbaca, rapor tidak lagi berkelompok, dan kunci `group` serta `expertise` pada snapshot rapor final
  diabaikan (rapor tetap terbaca tanpa keduanya). Tidak ada efek pada nilai, kenaikan, atau kelulusan.
- SMK (tahap 5.3 dan 5.4): kolom `pkl_period.semester_id`/`subject_id`, `pkl_placement.certificate_no`, dan kolom bobot/pola di
  `vocational_setting` dibiarkan di database. Setelah kembali ke versi sebelumnya periode tertaut diperlakukan tanpa tautan: baris PKL
  hilang dari rapor DRAF (rapor final aman, dibaca dari snapshot; kunci `internship` dan `source` diabaikan), bobot penilai diabaikan
  (nilai kembali rata-rata penilai) dan nilai PKL tidak lagi terkunci saat rapor final. Tidak ada tabel baru; tidak ada efek pada sekolah
  yang tidak menautkan periode.
- SMK (tahap 5.5 dan 5.6): tabel `ukk_event`, `ukk_assessor`, `ukk_result`, kolom skala/bobot/sakelar/pola di `vocational_setting`, dan
  constraint `pkl_partner_school_id_uq` dibiarkan di database. Setelah kembali ke versi sebelumnya menu dan rute UKK tidak ada, data
  tetap tersimpan, kunci `ukk` pada snapshot rapor final diabaikan (rapor tetap terbaca tanpa blok UKK), rapor draf tidak lagi memuat
  UKK, dan syarat kelulusan UKK tidak diperiksa. Tidak ada efek pada nilai, kenaikan, atau kelulusan.
- Rapor kokurikuler (tahap 4.4): tanpa migrasi. Snapshot rapor final yang sudah memuat `cocurricular` tetap utuh di database; versi lama tidak
  membacanya (kunci itu diabaikan saat respons dibentuk), sehingga rapor final tetap terbaca seperti rapor tanpa bagian kokurikuler
  terstruktur. Tidak ada efek pada nilai, kenaikan, atau kelulusan.
- Kelulusan (tahap 3C.4): tabel `graduation_policy`, `school_exam`, `school_exam_score`, dan `graduation_decision` serta izin
  `graduation:read` dan `graduation:manage` dibiarkan di database dan tampil lagi setelah maju. Setelah kembali ke versi
  sebelumnya, halaman dan endpoint kelulusan tidak ada dan keputusan `graduate` di wizard kenaikan kembali bebas dipilih (penjaga
  `graduation_not_determined` tidak berlaku) serta diterapkan seperti biasa. Keputusan kenaikan yang sudah ditulis oleh penetapan
  tetap berlaku apa adanya, jadi murid yang sudah ditetapkan lulus tetap lulus saat kenaikan diterapkan; transkrip beku, nomor SKL,
  dan nomor ijazah tetap tersimpan tetapi tidak dapat dilihat sampai maju lagi. Sekolah tanpa kriteria kelulusan tidak terpengaruh.
- Legger kelas (tahap 3C.2): tidak ada tabel atau kolom baru. Setelah kembali ke versi sebelumnya halaman Legger dan endpoint-nya
  tidak ada; tidak ada efek pada nilai atau rapor (leger Excel lama di halaman Rapor tetap tersedia).
- Mutasi murid dan riwayat rombel (tahap 3C.1): tabel `student_transfer` dan `enrollment_change` dibiarkan di database dan
  tampil lagi setelah maju. Setelah kembali ke versi sebelumnya, murid berstatus pindah kembali dikecualikan dari daftar rapor
  kelas (rapor final mereka tetap aman di snapshot dan tetap terbaca lewat dokumen tunggal), dan membuka kembali lalu
  memfinalkan ulang rapor kelas tidak lagi menyertakan mereka; pindah kelas kembali menimpa penempatan tanpa riwayat dan tanpa
  penjaga `report_final`; larangan semester genap tingkat akhir tidak berlaku (hanya berlaku lewat halaman mutasi). Status murid
  yang diubah lewat mutasi tetap pada nilainya.

## [0.4.0] - 2026-11-13

Fase 3 (asesmen dan rapor), tahap 3.2: komponen rapor tambahan dan tanggapan orang tua. Rapor sekolah yang tidak memakai
bagian baru tetap sama persis dengan sebelumnya (bentuk data versi 1); bagian baru hanya muncul untuk siswa yang memakainya.

### Ditambahkan

- **Deskripsi kokurikuler dan catatan perkembangan** per siswa per semester (maksimal 1.000 karakter), diisi oleh wali kelas
  atau pengelola rapor selama rapor masih draf. Catatan perkembangan dipakai pada rapor deskriptif Fase A.
- **Mode rapor deskriptif (Fase A)** per tingkat kelas di pengaturan tingkat. Angka tetap dihitung dan disimpan untuk
  keperluan internal (leger, verifikasi, kenaikan kelas), tetapi tidak ditampilkan di portal wali: dokumen, predikat, KKM,
  peringkat, dan rata-rata disembunyikan. Rapor baru dapat difinalkan bila setiap mata pelajaran sudah punya deskripsi.
- **Nilai di portal disembunyikan untuk kelas bermode deskriptif**: tab nilai dan ikhtisar portal wali tidak lagi memuat angka
  (nilai akhir, predikat, KKM, rata-rata, rata-rata komponen, umpan balik formatif, skor terbaru) bagi anak di tingkat bermode
  deskriptif, dan daftar rapor staf di mode itu menghitung kelengkapan dari deskripsi per mata pelajaran, bukan nilai akhir.
- **Deskripsi capaian manual per mata pelajaran** yang ditulis guru pengampu (atau pengelola rapor), menggantikan deskripsi
  otomatis menurut predikat pada rapor siswa itu. Tetap tersimpan saat rapor dibuka kembali.
- **Tanggapan orang tua/wali atas rapor final** lewat portal (izin baru `portal:respond`, hanya peran Wali, bukan Siswa).
  Satu tanggapan per wali per anak per semester, teks polos maksimal 1.000 karakter, dapat ditulis selama 30 hari sejak rapor
  difinalkan (dapat diatur atau tanpa batas). Hanya terlihat oleh penulisnya, wali kelas, dan pengelola rapor; wali lain tidak
  melihatnya. Staf dapat menyalin tanggapan dari rapor kertas atas nama wali. Bila rapor dibuka kembali dan difinalkan ulang,
  tanggapan lama tetap ada dan ditandai berasal dari versi sebelumnya. Wali yang sudah punya tanggapan tidak dapat dihapus.
- **Pengaturan rapor**: bendera tampilan bagian kokurikuler dan tanggapan wali pada PDF (bawaan mati) dan lama jendela tanggapan.

### Catatan rollback

- Kembali ke versi sebelum tahap ini aman: tabel dan kolom baru dibiarkan dan tidak diubah. Bagian baru rapor (kokurikuler,
  perkembangan, deskripsi manual, mode deskriptif) tidak tampil di versi lama, tetapi snapshot rapor final tetap utuh dan
  tampil kembali setelah maju lagi. Tanggapan wali tidak dapat ditulis selama rollback. Rapor draf di tingkat bermode
  deskriptif kembali menampilkan angka dan predikat selama rollback.

## [0.3.0] - 2026-11-13

Fase 3 (asesmen dan rapor), tahap 3.0 dan 3.1: persiapan internal dan kategori asesmen. Sekolah yang tidak memakai komponen
formatif tidak merasakan perubahan: nilai, predikat, rekap, rapor, dan portal sama persis dengan v0.2.2.

### Diubah

- **Skema dokumen rapor kini satu tempat** (`packages/contracts`), dipakai bersama oleh rute rapor staf, rute portal, dan
  pembuat dokumen, tidak lagi diduplikasi di dua rute. Bentuk respons tidak berubah; deskripsi bidang pada dokumen portal di
  dokumentasi API kini sama dengan rute rapor staf.
- **Pembaca salinan beku konfigurasi nilai mengenal `config_version` 1 dan 2.** Kunci yang tidak ada ditafsirkan sebagai nilai
  bawaan (sumatif, tanpa kriteria per TP, rata-rata, hanya dicatat). Salinan yang ditulis tetap berversi 1 dan isinya tidak
  berubah. Tidak ada tabel, kolom, atau migrasi baru.
- **Tes garis dasar** untuk tiga mode nilai dan empat cakupan KKTP (rekap, matriks, rapor draf dan final, daftar rapor, nilai
  portal, snapshot, salinan beku) dan tes yang membuktikan bahwa respons API membuang kunci dokumen rapor yang tidak
  dideklarasikan di skema, sebagai jaring pengaman tahap berikutnya.

### Ditambahkan

- **Kategori asesmen: formatif dan sumatif.** Tiap komponen nilai kini punya kategori. Komponen **sumatif** (bawaan, semua komponen
  yang sudah ada) ikut nilai akhir seperti biasa. Komponen **formatif** (mis. kuis, latihan, observasi) adalah umpan balik: nilainya
  dicatat dan terlihat di rekap, tetapi **tidak pernah** masuk nilai akhir, predikat, peringkat, kelengkapan nilai saat memfinalkan
  rapor, maupun kenaikan kelas. Bobot komponen formatif diabaikan, dan pada mode persentase hanya komponen sumatif yang dihitung ke
  jumlah 100. Mapel yang baru punya penilaian formatif tidak muncul di rapor dan tidak membuat siswa dianggap belum lengkap.
- **Tanda pada penilaian:** asesmen awal (diagnostik) pada komponen formatif, lingkup sumatif (lingkup materi atau akhir
  semester) pada komponen sumatif, dan teknik asesmen. Tanda ini tidak mengubah nilai. Asesmen awal tidak pernah ikut nilai
  akhir.
- **Rekap, matriks leger, dan portal orang tua** menampilkan rata-rata formatif terpisah dari nilai (portal: berlabel "umpan
  balik, tidak masuk nilai rapor"). Rapor dan snapshot tidak memuat formatif; bentuk dokumen rapor tidak berubah.
- **Ujian CBT:** hasil ujian dapat didorong ke komponen formatif (penilaian formatif). Dorong ulang tidak menimpa tanda yang sudah
  diatur guru.
- Mengubah kategori komponen mengubah konfigurasi nilai: ditolak selama semester aktif punya rapor final, sama seperti mengubah
  bobot. Salinan beku konfigurasi semester hanya memuat keterangan kategori bila ada komponen formatif; sekolah tanpa formatif
  tidak berubah sama sekali.
- Migrasi 0096 (aditif, tanpa DROP; nilai bawaan = perilaku sekarang, tanpa pengisian data).

**Catatan rollback.** Versi sebelum rilis ini mengabaikan kategori. Bila rilis ini dibatalkan **setelah ada sekolah yang memakai
komponen formatif**, komponen formatif itu kembali ikut nilai akhir draf (dan salinan beku semester yang memuatnya), sehingga angka
draf dapat berubah. Rapor yang sudah final aman karena dibaca dari snapshot. Disarankan membatalkan hanya sebelum sekolah
memakai komponen formatif.

## [0.2.2] - 2026-11-13

Dua pengetatan hak akses hasil audit.

### Diubah

- **Guru hanya bisa menyusun CP, TP, dan ATP untuk tahun ajaran yang berjalan atau akan datang.** Sebelumnya guru yang pernah
  mengampu sebuah mata pelajaran di tahun ajaran mana pun, termasuk yang sudah lama berakhir, masih boleh mengubah perangkat
  ajar mata pelajaran itu. Kini guru harus punya penugasan pada mata pelajaran itu di kelas yang tahun ajarannya belum
  berakhir (tahun ajaran baru hasil salin tahun ajaran juga dihitung). Untuk ATP, penugasannya harus di kelas tahun ajaran ATP
  itu. Pemegang izin kelola kurikulum tetap boleh untuk semua mata pelajaran. Bila ditolak, pesannya menjelaskan hal ini.
- **Salin tahun ajaran kini mengikuti izin tiap bagian.** Selain izin kenaikan kelas, menyalin kelas, wali kelas, dan penugasan
  guru butuh izin kelola kelas; kalender butuh izin kelola tahun ajaran; alokasi dan versi kurikulum butuh izin kelola
  kurikulum; dan ATP butuh izin menyusun perangkat ajar. Bagian yang tidak diizinkan dilewati dengan peringatan (bukan ditolak),
  dan di halaman Kenaikan kelas kotak centangnya mati disertai keterangan izin yang dibutuhkan. Admin dan peran Kurikulum
  bawaan tidak terpengaruh.
- Di halaman **Peran dan izin**, izin kenaikan kelas dan kelola kurikulum kini berlencana "Berdampak besar" beserta
  keterangan apa yang bisa diubahnya, agar tidak diberikan sembarangan.

## [0.2.1] - 2026-11-13

Perbaikan setelah v0.2.0.

### Diperbaiki

- **Status WhatsApp sekolah bisa salah** bila dua peristiwa klien datang berdekatan (mis. "siap" menimpa "terputus"): penulisan
  status ke `wa_account` kini berurutan per sekolah. Tes worker yang kadang gagal di CI karena hal ini ikut diperbaiki.
- **Lembar nilai ujian dan penilaian ekskul tahun lampau** kini memuat siswa yang sudah lulus (baca-saja, berlencana "Lulus",
  tidak ikut tersimpan), sejalan dengan rapor dan rekap. Tambah anggota, absensi sesi, dan penilaian tetap hanya siswa aktif.
- **Tampilan ponsel**: detail ekstrakurikuler (kartu ringkasan lebih ringkas, tab 2x2, tabel sesi, anggota, penilaian, dan
  laporan menjadi kartu, lembar absensi dengan tombol 44 px), tab penempatan PKL, dan tab Laporan keuangan tidak lagi terpotong
  atau melebar di layar sempit. Tampilan desktop tidak berubah.
- Tes billing dan katalog tidak lagi bergantung pada harga katalog di database (yang bisa diubah operator di konsol platform).

## [0.2.0] - 2026-11-13

### Ditambahkan

- **Kenaikan kelas dan rollover tahun ajaran** (fase 2A): halaman **Kenaikan kelas** (`/promotion`) dengan empat langkah. Salin
  kelas, wali kelas, penugasan guru, dan kalender ke tahun ajaran baru (ada pratinjau, aman dijalankan ulang); tentukan
  naik/tinggal/lulus per siswa; lalu terapkan. Data tahun lama, termasuk rapor final, tidak diubah. Izin baru
  `promotion:manage` (admin dan kurikulum), tabel `promotion_decision` (migrasi 0088), dan empat endpoint di tag Academic.
  Nama kelas yang tidak diawali kode tingkat (mis. "VII A") tidak dinaikkan otomatis; namanya tetap dan muncul sebagai peringatan.
- **Struktur mapel dan kurikulum** (fase 2B): halaman **Kurikulum** (`/curriculum`) dengan tab Struktur mapel (JP mingguan dan
  tahunan per tahun ajaran, tingkat, dan program), Versi kurikulum, Adopsi dari acuan, dan KKTP. Mapel kini punya kelompok,
  muatan lokal, urutan, status aktif, dan asal acuan (`ref_subject_id`), sehingga mapel yang diganti nama tidak muncul lagi
  sebagai "baru" saat acuan diperbarui. Izin baru `curriculum:manage`. Migrasi 0089.
- **Perangkat ajar** (fase 2B): halaman **Perangkat ajar saya** (`/teaching-plan`) untuk CP, TP, dan ATP berversi milik sekolah.
  Mengubah CP/TP yang sudah dipakai ATP terbit membuat versi baru; ATP terbit terkunci dan diubah lewat versi baru. Guru hanya
  menulis untuk mapel yang diampu. Izin baru `teaching_plan:write`. Migrasi 0090. Isi CP/TP tidak disediakan; sekolah menulis sendiri.
- **KKTP** (fase 2B): KKM bisa ditetapkan per mapel, tingkat, dan program dengan empat mode (angka desimal, rentang, deskriptor,
  rubrik). Urutan: mapel+tingkat+program, mapel+tingkat, mapel+program, mapel, lalu KKM sekolah. Tanpa kriteria hasil sama persis
  seperti sebelumnya; rapor final yang sudah dibekukan tidak berubah. Mengubah kriteria ditolak (409 `report_final`) selama ada
  rapor final di semester aktif. Rekap nilai, rapor, dan portal memakai KKM per mapel. Migrasi 0091.
- Rollover tahun ajaran kini juga menyalin struktur kurikulum (`copyCurriculum`) dan ATP terbit sebagai draf (`copyTeachingPlans`).

### Ditambahkan (integritas nilai antar-semester)

- **Aturan nilai tersimpan per semester**: bobot komponen, KKM, predikat, mode nilai akhir, dan kriteria ketercapaian dibekukan per
  semester (saat rapor kelas pertama difinalkan atau saat semester ditinggalkan), sehingga mengubah aturan nilai tidak lagi
  menggeser angka semester yang rapornya sudah terbit. Rekap dan portal wali untuk kelas yang rapornya final menampilkan angka
  rapor terbit ("Sesuai rapor"). Pengaturan nilai memiliki kartu status per semester dan tombol "Samakan dengan aturan hari ini"
  (ditolak selama ada rapor final). Perubahan aturan pada semester aktif yang sudah beku dan belum final ikut diterapkan ke
  salinan bekunya. Data lama dibekukan otomatis saat migrasi (`pnpm --filter @edusync/db backfill:grading-config`; skrip
  verifikasi baca-saja `verify:grading-config`). Migrasi 0094. Komponen yang dibuat sesudah pembekuan ditolak
  (409 `component_not_in_semester`) sampai konfigurasi disinkronkan.
- **Siswa yang sudah ditetapkan lulus tetap tampil di rapor, rekap, dan matriks kelas tahun terakhirnya** (selama punya
  enrollment di tahun kelas itu), dan rapornya dapat difinalkan sebelum atau sesudah kelulusan ditetapkan. Absensi, gerbang,
  kartu, dan jalur operasional lain tetap hanya memuat siswa aktif.
- Arsip rapor final tidak lagi ikut terhapus saat kelas, siswa, atau semesternya dihapus; penghapusan ditolak (409 `in_use`).
  Migrasi 0095.
- Pengaturan KKTP kini mensyaratkan modul Nilai dan rapor.

### Diubah (koreksi hasil verifikasi regulasi, fase 2C)

- **Kelompok mapel dari acuan**: batasan nilai tetap pada `subject_group` diganti tabel acuan `ref_subject_group` (label tiga bahasa,
  berlaku per jenjang); kunci lama tetap sah. Mapel kini punya jenis (wajib, pilihan, muatan lokal, projek, PKL) dan varian agama.
  Daftar kelompok adalah acuan awal yang masih harus dicocokkan dengan lampiran struktur kurikulum. Migrasi 0092.
- **JP dua kolom**: alokasi mapel memisahkan JP intrakurikuler dan kokurikuler serta jumlah minggu (untuk PKL); tiap tingkat kelas dapat
  menyimpan menit per JP dan minggu efektif (angka 35/40/45 menit dan 36 minggu hanya muncul sebagai saran).
- **Tingkat akhir per program**: program punya lama studi (3 atau 4 tahun) dan tingkat akhir sendiri (mis. XII atau XIII untuk SMK).
- **Kenaikan kelas**: di tingkat akhir tidak ada keputusan bawaan; "ditetapkan lulus" harus dipilih eksplisit karena kelulusan ditetapkan
  sekolah setelah ujian satuan pendidikan. Keputusan dapat memuat alasan, tindak lanjut, dan tanggal musyawarah.
- **Mode nilai akhir**: tiga pilihan (pembobotan, persentase, rata-rata); bawaan tetap pembobotan sehingga hasil lama tidak berubah.
- **Rollover**: kalender tidak lagi disalin secara bawaan (tanggal perlu diperiksa); peringatan dan alasan siswa yang belum
  ditempatkan memiliki kode stabil dan diterjemahkan di antarmuka.
- **Perbaikan hasil review**: mode nilai persentase ditolak bila jumlah bobot komponen bukan 100; tingkat akhir program divalidasi
  dan tingkat yang masih dipakai tidak bisa dihapus; siswa yang kelas tujuannya tidak ada kini masuk daftar "belum ditempatkan"
  (tidak lagi dimasukkan ke kelas pertama); keputusan lulus divalidasi ulang dan pratinjau memperingatkan rapor yang belum final;
  catatan keputusan tidak lagi terhapus saat tidak dikirim; penerapan kenaikan diserialkan per tahun ajaran sumber; menghapus
  program, mapel, atau kelas yang masih dirujuk alokasi atau keputusan ditolak (migrasi 0093); ATP tidak bisa diterbitkan bila
  memuat tujuan nonaktif.
- **Tampilan**: target sentuh 44 px di ponsel, dialog dengan tombol aksi yang selalu terjangkau, tabel menjadi kartu di layar sempit,
  dan beberapa halaman yang melebar di ponsel diperbaiki. Label "KKM" dan "KKTP" dieja lengkap.

## [0.1.2] - 2026-11-11

### Ditambahkan

- **Versi tampil di antarmuka**: nomor versi ("Versi 0.1.2") di dasar menu samping panel sekolah dan konsol platform; arahkan
  kursor untuk melihat kode commit. Sumbernya `GET /v1/version` (publik, sama dengan `/version` untuk operasional).

## [0.1.1] - 2026-11-11

Perbaikan setelah v0.1.0 dipasang di server.

### Diperbaiki

- **Port API di server**: port 4000 ternyata dipakai aplikasi lain di server yang sama (`edusync.service` milik aplikasi Node
  lain), sehingga API gagal start (`EADDRINUSE`) setelah deploy v0.1.0. API kini memakai port 4100 (`API_PORT` di `.env`
  server); templat Caddy (`tls-ask`), `init-env.sh`, dan pengecekan versi di workflow Deploy membaca port itu, tidak lagi
  mengunci 4000.
- **Izin peran bawaan tidak sampai ke sekolah yang sudah ada**: migrasi yang membaca tabel `role` (ber-RLS) berjalan sebagai
  pemilik tabel dan melihat nol baris, sehingga `INSERT ... SELECT` untuk izin baru (`account:reset` di migrasi 0079 dan
  `report_card:read_all`/`grade:read_all` di migrasi 0087) tidak menambah apa pun di server. `pnpm db:migrate` kini
  melengkapi izin peran bawaan lewat koneksi platform setelah migrasi (hanya menambah, aman diulang).
- Langkah "Cek versi" di workflow Deploy mencoba ulang sampai API siap, sehingga catatan rilis GitHub tidak terlewat.

## [0.1.0] - 2026-11-11

Jenjang unit (Fase 0) dan integritas rapor, arsip, serta jadwal per semester (Fase 1).

### Ditambahkan

- **Jenjang unit**: satu unit sekolah punya satu jenjang (SD, MI, SMP, MTs, SMA, MA, SMK, MAK). Jenjang wajib dipilih saat
  mendaftarkan lembaga dan saat menambah unit, dan menentukan tingkat kelas bawaan beserta fasenya (A sampai F).
  Staf platform dapat mengisi jenjang sekolah lama dan mengganti jenjang selama unit belum punya tahun ajaran. Daftar profil
  ada di `GET /v1/education-profiles`; jenjang unit ikut di `GET /v1/me` dan identitas sekolah.
- Menu PKL hanya tampil di jenjang kejuruan (SMK, MAK); sekolah yang belum punya jenjang tetap melihatnya.
- Pengaturan sekolah: tingkat kelas bawaan diisi sesuai jenjang unit (tanpa memilih jenjang manual).
- Penugasan guru: untuk SD/MI, tombol "tetapkan ke semua mapel kosong" menugaskan satu guru kelas ke seluruh mapel yang belum
  punya pengampu tanpa menimpa guru khusus.

- **Rapor final terkunci** (`409 report_final`): setelah rapor kelas difinalkan, perubahan skor dan penilaian, nilai ujian yang
  dikirim ke buku nilai (juga lembar jawaban yang sudah terkirim), jawaban dan pengumpulan CBT siswa, penilaian ekskul,
  koreksi absensi harian pada semester itu, serta pengaturan nilai (KKM, predikat, bobot) selama semester aktif punya rapor
  final, ditolak sampai rapor dibuka kembali. Wali kelas dan guru pengampu tidak bisa diganti bila semua semester tahun ajaran
  kelas itu sudah final. Pengaturan rapor (nama kepala sekolah, deskripsi) dan pindah kelas siswa sengaja tidak dikunci.
- **Riwayat snapshot rapor** (`report_card_snapshot`): tiap finalisasi dan buka kembali tercatat per siswa dengan nomor versi;
  snapshot yang pernah difinalkan tidak lagi hilang saat rapor dibuka kembali. Rapor menyimpan `schema_version` dan
  `template_key` untuk bentuk dokumen di masa depan.
- **Jadwal per semester**: `semesterId` opsional pada `GET /v1/schedule` dan `PUT`/`DELETE /v1/schedule/cell`. Kosong = setahun
  penuh (perilaku lama); terisi = khusus semester itu, sehingga jadwal Ganjil dan Genap boleh berbeda. Sel tahunan dan sel
  semester tidak boleh bertumpuk di slot kelas yang sama (`409 schedule_scope_conflict`); bentrok guru dicek lintas
  cakupan. Absensi jam pelajaran, jam berjalan, dan laporan hanya membaca sel yang berlaku pada tanggalnya. Layar Jadwal
  mendapat pemilih cakupan.
- **Riwayat penugasan**: penetapan, penggantian, dan pelepasan guru pengampu (`teaching_assignment_history`) serta pergantian
  wali kelas (`homeroom_assignment_history`) tercatat otomatis.
- Izin baru `report_card:read_all` dan `grade:read_all` (admin sekolah, kepala sekolah, kurikulum) menggantikan pencocokan
  nama peran `principal`/`curriculum` di rapor dan nilai; peran sistem di sekolah yang sudah ada diperbarui oleh migrasi.

### Perubahan

- Sekolah lama diisi jenjangnya dari kurikulum yang sudah diadopsi bila tepat satu kelompok jenjang; sisanya kosong sampai
  diisi staf platform.
- `POST /v1/registrations` dan penambahan unit baru mensyaratkan `educationProfile`.

## [0.0.0] - 2026-11-10

Rilis produksi pertama.

### Ditambahkan

- Platform multi-tenant: lembaga, unit sekolah, peran per sekolah, undangan, dan pindah sekolah/lembaga dari satu akun.
- Akademik, absensi (kiosk, kartu QR/barcode, absen manual cadangan), nilai, rapor, ujian, tahfidz, ibadah, PKL/prakerin.
- Keuangan: tagihan, jenis biaya per semester, penetapan biaya ke kelas atau siswa tertentu, tagihan otomatis, pembayaran
  daring (Midtrans per sekolah).
- Data siswa, guru, dan wali lengkap (NIK, NPSN, NUPTK), impor, kartu siswa dan kartu ujian dengan desain yang dapat diatur.
- Login dengan email atau NIK, pemulihan kata sandi lewat OTP, tiket bantuan dari sekolah ke admin platform.
- Pengaturan situs platform (ikon, gambar, konten), layar sekolah ditangguhkan, logo dan ikon bawaan Edusync.
- Dokumentasi API di `/docs` dan halaman bantuan dalam bahasa Indonesia, Inggris, dan Sunda.
