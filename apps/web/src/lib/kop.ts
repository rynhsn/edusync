import { DEFAULT_SCHOOL_KOP, type DocumentKop, effectiveKop, type SchoolKop } from '@edusync/contracts';

/**
 * Data kop dari identitas sekolah (nama, alamat, kontak, logo) dan kop sekolah bersama. `logo` = data URL (PDF) atau
 * jalur gambar (HTML).
 */
export interface KopSource {
  name: string;
  address: string | null;
  phone: string | null;
  fax: string | null;
  email: string | null;
  website: string | null;
  logo: string | null;
  /** Kop sekolah; dokumen yang memilih `useSchool` dicetak dengan kop ini. */
  schoolKop: SchoolKop;
}

/** Identitas sekolah sebagaimana GET /v1/school/identity. */
export interface IdentityLike {
  name: string;
  officialName: string | null;
  logoUrl: string | null;
  street: string | null;
  village: string | null;
  district: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  phone: string | null;
  fax: string | null;
  email: string | null;
  website: string | null;
  kop?: SchoolKop;
}

/** "Jl. X, Desa, Kec. Y, Kota, Provinsi 40000"; null bila kosong. */
export function identityAddress(i: IdentityLike): string | null {
  const region = [i.city, [i.province, i.postalCode].filter(Boolean).join(' ')].filter(Boolean);
  const parts = [i.street, i.village, i.district ? `Kec. ${i.district}` : null, ...region].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

/** Sumber kop tanpa mengunduh logo (logo = jalur gambar), untuk tampilan HTML. */
export function kopSourceOf(i: IdentityLike, fallbackAddress?: string | null): KopSource {
  return {
    name: i.officialName || i.name,
    address: identityAddress(i) ?? fallbackAddress ?? null,
    phone: i.phone,
    fax: i.fax,
    email: i.email,
    website: i.website,
    logo: i.logoUrl,
    schoolKop: i.kop ?? DEFAULT_SCHOOL_KOP,
  };
}

/** Isi kop yang dicetak: kop efektif (dokumen atau sekolah), logo kiri/kanan, dan baris kontak. null = tanpa kop. */
export function kopContent(kop: DocumentKop | SchoolKop, src: KopSource) {
  const k: SchoolKop = 'useSchool' in kop ? effectiveKop(kop, src.schoolKop) : kop;
  if (!k.enabled) return null;
  const logo = k.showLogo && src.logo ? src.logo : null;
  const second = k.secondLogo;
  const contact = [
    k.show.phone && src.phone ? `Telp. ${src.phone}` : '',
    k.show.fax && src.fax ? `Fax ${src.fax}` : '',
    k.show.email && src.email ? `Email: ${src.email}` : '',
    k.show.website && src.website ? `Web: ${src.website}` : '',
  ].filter(Boolean);
  // Logo sekolah di sisi pilihan, logo kedua di seberangnya.
  const [left, right] = k.logoPosition === 'right' ? [second, logo] : [logo, second];
  return {
    kop: k,
    logo,
    second,
    left,
    right,
    top: k.logoPosition === 'top',
    preLines: k.preLines.filter(Boolean),
    address: k.show.address ? src.address : null,
    contact,
    customLines: k.customLines.filter((l) => l.text.trim()),
  };
}
