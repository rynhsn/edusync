import type { DocArticle } from '@/lib/docs-types';

/** Panduan kupon langganan untuk staf platform. Isi: id, en, su. */
export const PLATFORM_COUPON_DOCS: DocArticle[] = [
  {
    slug: 'coupons',
    icon: 'credit',
    tone: 'violet',
    group: 'ops',
    text: {
      id: {
        title: 'Kupon langganan',
        summary:
          'Membuat kupon diskon untuk pendaftaran baru dan perpanjangan langganan, mengatur kuota, dan melihat siapa yang memakainya.',
        forWho: 'Staf platform; Admin platform boleh mengubah, peran Hanya lihat boleh membaca.',
        sections: [
          {
            heading: 'Membuat kupon',
            body: 'Buka menu Kupon lalu klik Kupon baru. Pilih diskon persen (boleh dengan batas maksimal potongan) atau nominal tetap, untuk pendaftaran baru, perpanjangan, atau keduanya. Atur periode berlaku, kuota total, kuota per pemilik, dan tingkat murid yang boleh memakainya bila perlu. Kode tidak peduli huruf besar atau kecil dan tidak bisa diubah setelah dibuat.',
            href: '/platform/coupons',
          },
          {
            heading: 'Cara diskon dihitung',
            body: 'Diskon dihitung di server dari total tagihan sebelum kupon, dibulatkan ke bawah ke Rupiah bulat, dibatasi maksimal potongan, dan tidak pernah membuat tagihan negatif. Potongan tampil sebagai baris negatif di tagihan. Kupon 100% membuat tagihan Rp 0 sehingga sekolah langsung aktif atau langganan langsung diperpanjang tanpa pembayaran.',
            warning:
              'Kupon hanya berlaku untuk tagihan pendaftaran dan perpanjangan, tidak untuk perubahan paket atau tambah unit.',
          },
          {
            heading: 'Kuota dan penebusan',
            body: 'Kuota terpakai saat tagihan dibuat dan kembali bila tagihan batal atau kedaluwarsa. Ikon riwayat di tiap baris menampilkan siapa yang menebus, lembaganya, potongan, dan status tagihan. Kupon yang sudah pernah ditebus tidak bisa dihapus; nonaktifkan saja agar riwayatnya tetap ada.',
            tip: 'Semua alasan gagal (kode salah, kedaluwarsa, habis, tidak berlaku) memberi pesan yang sama kepada sekolah, supaya kode tidak bisa ditebak.',
          },
        ],
        faq: [
          {
            q: 'Sekolah sudah punya tagihan perpanjangan terbuka. Bagaimana kuponnya?',
            a: 'Saat sekolah memasukkan kode, tagihan terbuka yang belum berkupon dibatalkan dan diganti tagihan berdiskon. Bila tagihan lama sempat dibayar di penyedia pembayaran, periksa agar tidak terbayar dua kali.',
          },
        ],
      },
      en: {
        title: 'Subscription coupons',
        summary:
          'Create discount coupons for new registrations and renewals, set quotas, and see who redeemed them.',
        forWho: 'Platform staff; Platform admins can change things, the View only role can read.',
        sections: [
          {
            heading: 'Creating a coupon',
            body: 'Open the Coupons menu and click New coupon. Choose a percent discount (optionally with a maximum discount) or a fixed amount, for new registrations, renewals, or both. Set the validity period, total quota, quota per owner, and the student tiers allowed, if needed. Codes are case-insensitive and cannot be changed after creation.',
            href: '/platform/coupons',
          },
          {
            heading: 'How the discount is computed',
            body: 'The server computes the discount from the invoice total before the coupon, rounds down to whole Rupiah, caps it at the maximum discount, and never makes an invoice negative. The discount appears as a negative line on the invoice. A 100% coupon makes the invoice Rp 0, so the school is activated or the subscription renewed immediately without payment.',
            warning:
              'Coupons only apply to registration and renewal invoices, not to plan changes or added units.',
          },
          {
            heading: 'Quota and redemptions',
            body: 'Quota is used when the invoice is created and returned if the invoice is canceled or expires. The history icon on each row shows who redeemed it, their foundation, the discount, and the invoice status. A coupon that was ever redeemed cannot be deleted; deactivate it so its history stays.',
            tip: 'Every failure reason (wrong code, expired, used up, not applicable) gives schools the same message, so codes cannot be guessed.',
          },
        ],
        faq: [
          {
            q: 'The school already has an open renewal invoice. What happens to the coupon?',
            a: 'When the school enters the code, the open invoice without a coupon is canceled and replaced by a discounted one. If the old invoice was already paid at the payment provider, check that it is not paid twice.',
          },
        ],
      },
      su: {
        title: 'Kupon langganan',
        summary:
          'Nyieun kupon diskon pikeun pendaptaran anyar jeung perpanjangan langganan, ngatur kuota, tur ningali saha nu makéna.',
        forWho: 'Staf platform; Admin platform meunang ngarobah, peran Ngan ningali meunang maca.',
        sections: [
          {
            heading: 'Nyieun kupon',
            body: 'Buka menu Kupon tuluy klik Kupon anyar. Pilih diskon persén (bisa maké wates maksimal potongan) atawa nominal tetep, pikeun pendaptaran anyar, perpanjangan, atawa duanana. Atur période berlaku, kuota total, kuota per nu gaduh, jeung tingkat murid nu meunang makéna lamun perlu. Kode teu ngabédakeun hurup badag atawa leutik tur teu bisa dirobah sanggeus dijieun.',
            href: '/platform/coupons',
          },
          {
            heading: 'Cara diskon diitung',
            body: 'Diskon diitung di server tina total tagihan saméméh kupon, dibulatkeun ka handap kana Rupiah bulat, dibatesan ku maksimal potongan, tur teu bakal nyieun tagihan négatif. Potongan muncul salaku baris négatif dina tagihan. Kupon 100% nyieun tagihan Rp 0 supaya sakola langsung aktif atawa langganan langsung diperpanjang tanpa pamayaran.',
            warning:
              'Kupon ngan berlaku pikeun tagihan pendaptaran jeung perpanjangan, lain pikeun robah paket atawa tambah unit.',
          },
          {
            heading: 'Kuota jeung panebusan',
            body: 'Kuota kapake nalika tagihan dijieun tur balik lamun tagihan dibatalkeun atawa kadaluwarsa. Ikon riwayat dina unggal baris nembongkeun saha nu nebus, lembagana, potongan, jeung status tagihan. Kupon nu geus kungsi ditebus teu bisa dihapus; nonaktifkeun wungkul supaya riwayatna tetep aya.',
            tip: 'Sakabéh alesan gagal (kode salah, kadaluwarsa, béak, teu berlaku) méré pesen nu sarua ka sakola, jadi kode teu bisa ditebak.',
          },
        ],
        faq: [
          {
            q: 'Sakola geus boga tagihan perpanjangan nu muka. Kumaha kuponna?',
            a: 'Nalika sakola ngasupkeun kode, tagihan muka nu can aya kuponna dibatalkeun tur diganti ku tagihan berdiskon. Lamun tagihan heubeul geus kabayar di panyadia pamayaran, pariksa supaya teu kabayar dua kali.',
          },
        ],
      },
    },
  },
];
