-- Templat WhatsApp bawaan berbentuk kartu (judul, rincian per baris). Templat sekolah yang masih sama persis
-- dengan teks bawaan lama ikut diperbarui; yang sudah diubah sekolah dibiarkan.
UPDATE msg_template SET body = $t$✅ *Kabar Kedatangan*

Yth. Bapak/Ibu wali murid,
Ananda sudah tiba di {{school}}.

Nama: {{student}}
Kelas: {{class}}
Tanggal: {{date}}
Jam tiba: {{time}}

Terima kasih.$t$, updated_at = now()
WHERE event_key = 'arrival' AND body = $t$Yth. Bapak/Ibu, {{student}} ({{class}}) telah tiba di {{school}} pada pukul {{time}}. Terima kasih.$t$;
--> statement-breakpoint
UPDATE msg_template SET body = $t$🏠 *Kabar Kepulangan*

Yth. Bapak/Ibu wali murid,
Ananda sudah meninggalkan {{school}}.

Nama: {{student}}
Kelas: {{class}}
Tanggal: {{date}}
Jam pulang: {{time}}

Mohon pastikan Ananda tiba di rumah dengan selamat. Terima kasih.$t$, updated_at = now()
WHERE event_key = 'departure' AND body = $t$Yth. Bapak/Ibu, {{student}} ({{class}}) telah meninggalkan {{school}} pada pukul {{time}}. Terima kasih.$t$;
--> statement-breakpoint
UPDATE msg_template SET body = $t$⚠️ *Belum Tercatat Hadir*

Yth. Bapak/Ibu wali murid,
Hingga saat ini Ananda belum tercatat hadir di {{school}}.

Nama: {{student}}
Kelas: {{class}}
Tanggal: {{date}}

Bila Ananda sakit atau ada keperluan, mohon kabari wali kelas. Terima kasih.$t$, updated_at = now()
WHERE event_key = 'absent' AND body = $t$Yth. Bapak/Ibu, hingga saat ini {{student}} ({{class}}) belum tercatat hadir di {{school}} pada {{date}}. Mohon konfirmasi bila berhalangan hadir.$t$;
--> statement-breakpoint
UPDATE msg_template SET body = $t$📚 *Tidak Mengikuti Pelajaran*

Yth. Bapak/Ibu wali murid,
Ananda tercatat hadir di {{school}}, tetapi tidak mengikuti pelajaran berikut.

Nama: {{student}}
Kelas: {{class}}
Pelajaran: {{subject}}
Tanggal: {{date}}
Jam: {{time}}

Mohon perhatian dan bimbingannya. Terima kasih.$t$, updated_at = now()
WHERE event_key = 'skipped_class' AND body = $t$Yth. Bapak/Ibu, {{student}} ({{class}}) tercatat hadir di {{school}} tetapi tidak mengikuti pelajaran {{subject}} pada {{date}} ({{time}}). Mohon perhatiannya.$t$;
--> statement-breakpoint
UPDATE msg_template SET body = $t$🧾 *Pembayaran Diterima*

Yth. Bapak/Ibu wali murid,
Pembayaran berikut sudah kami terima.

Nama: {{student}}
Pembayaran: {{title}}
Jumlah: *{{amount}}*
No. kwitansi: {{receipt}}
Tanggal: {{date}}

Terima kasih.
_{{school}}_$t$, updated_at = now()
WHERE event_key = 'payment' AND body = $t$Yth. Bapak/Ibu, pembayaran {{title}} untuk {{student}} sebesar {{amount}} telah kami terima (kwitansi {{receipt}}, {{date}}). Terima kasih. {{school}}$t$;
--> statement-breakpoint
UPDATE msg_template SET body = $t$⏰ *Pengingat Tagihan*

Yth. Bapak/Ibu wali murid,
Tagihan berikut sudah melewati jatuh tempo.

Nama: {{student}}
Tagihan: {{title}}
Sisa: *{{amount}}*
Jatuh tempo: {{due}}

Mohon segera diselesaikan. Abaikan pesan ini bila sudah membayar. Terima kasih.
_{{school}}_$t$, updated_at = now()
WHERE event_key = 'overdue' AND body = $t$Yth. Bapak/Ibu, tagihan {{title}} untuk {{student}} sebesar {{amount}} telah jatuh tempo pada {{due}}. Mohon segera diselesaikan. Terima kasih. {{school}}$t$;
--> statement-breakpoint
UPDATE msg_template SET body = $t$📘 *Rapor Sudah Terbit*

Yth. Bapak/Ibu wali murid,
Rapor Ananda sudah terbit.

Nama: {{student}}
Kelas: {{class}}
Semester: {{semester}}

Silakan hubungi {{school}} untuk pengambilan rapor. Terima kasih.$t$, updated_at = now()
WHERE event_key = 'report_card' AND body = $t$Yth. Bapak/Ibu, rapor {{student}} ({{class}}) semester {{semester}} telah terbit. Silakan menghubungi {{school}} untuk pengambilan rapor.$t$;
