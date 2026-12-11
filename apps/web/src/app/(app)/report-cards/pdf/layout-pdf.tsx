import { PAPER_PT, type ReportKop, type ReportLayout, type ReportSigner } from '@edusync/contracts';
import { Image, StyleSheet, Text, View } from '@react-pdf/renderer';

/** Bagian PDF rapor yang diatur designer dan dipakai bersama rapor hasil belajar serta rapor sementara. */

const INK = '#111111';
const MUTED = '#555555';
const MM = 72 / 25.4;

/** Data kop: identitas sekolah (bila ada) dengan cadangan nama/alamat dokumen. `logo` = data URL. */
export interface KopSource {
  name: string;
  address: string | null;
  phone: string | null;
  fax: string | null;
  email: string | null;
  website: string | null;
  logo: string | null;
}

type Page = Pick<ReportLayout, 'paperSize' | 'marginMm' | 'fontSizePt'>;

/** Ukuran dan gaya halaman dari tata letak. */
export function pageProps(l: Page) {
  const [w, h] = PAPER_PT[l.paperSize];
  const pad = l.marginMm * MM;
  return {
    size: { width: w, height: h },
    style: {
      padding: pad,
      paddingBottom: pad + 8,
      fontFamily: 'Helvetica',
      fontSize: l.fontSizePt,
      color: INK,
    },
  } as const;
}

const styles = StyleSheet.create({
  kop: { flexDirection: 'row', alignItems: 'center', paddingBottom: 6, marginBottom: 10 },
  kopText: { flex: 1, alignItems: 'center' },
  logo: { width: 56, height: 56, objectFit: 'contain' },
  pre: { fontFamily: 'Helvetica-Bold', textAlign: 'center' },
  school: { fontFamily: 'Helvetica-Bold', fontSize: 14, textAlign: 'center' },
  line: { fontSize: 8, color: MUTED, marginTop: 1, textAlign: 'center' },
  signRow: { flexDirection: 'row', marginTop: 6 },
  signCol: { flex: 1, alignItems: 'center' },
  signSpace: { height: 48 },
  signName: { fontFamily: 'Helvetica-Bold', textDecoration: 'underline', textAlign: 'center' },
  nip: { fontSize: 7.5, color: MUTED, marginTop: 2 },
});

const KOP_BORDER: Record<ReportKop['line'], { borderBottomWidth?: number; borderBottomColor?: string }> = {
  single: { borderBottomWidth: 1.5, borderBottomColor: INK },
  // react-pdf tidak punya border ganda; dua garis dibuat dari border bawah + garis tipis tambahan.
  double: { borderBottomWidth: 2.5, borderBottomColor: INK },
  none: {},
};

/** Kop sekolah. `extra` = baris tambahan khas dokumen (mis. NSM, bidang keahlian) di bawah alamat. */
export function PdfKop({ kop, src, extra = [] }: { kop: ReportKop; src: KopSource; extra?: string[] }) {
  if (!kop.enabled) return null;
  const logo = kop.showLogo && src.logo;
  const contact = [
    kop.show.phone && src.phone ? `Telp. ${src.phone}` : '',
    kop.show.fax && src.fax ? `Fax ${src.fax}` : '',
    kop.show.email && src.email ? `Email: ${src.email}` : '',
    kop.show.website && src.website ? `Web: ${src.website}` : '',
  ].filter(Boolean);
  return (
    <View>
      <View style={[styles.kop, KOP_BORDER[kop.line]]}>
        {logo ? <Image src={logo} style={styles.logo} /> : null}
        <View style={styles.kopText}>
          {kop.preLines.filter(Boolean).map((l) => (
            <Text key={l} style={styles.pre}>
              {l.toUpperCase()}
            </Text>
          ))}
          {kop.source === 'identity' ? (
            <>
              <Text style={styles.school}>{src.name}</Text>
              {kop.show.address && src.address ? <Text style={styles.line}>{src.address}</Text> : null}
              {contact.length ? <Text style={styles.line}>{contact.join(' · ')}</Text> : null}
            </>
          ) : (
            kop.customLines
              .filter((l) => l.text.trim())
              .map((l, i) => (
                <Text
                  // biome-ignore lint/suspicious/noArrayIndexKey: baris kop boleh kembar, urutan adalah identitasnya.
                  key={i}
                  style={{
                    fontSize: l.sizePt,
                    textAlign: 'center',
                    fontFamily: l.bold ? 'Helvetica-Bold' : 'Helvetica',
                  }}
                >
                  {l.text}
                </Text>
              ))
          )}
          {extra.map((l) => (
            <Text key={l} style={styles.line}>
              {l}
            </Text>
          ))}
        </View>
        {/* Penyeimbang logo supaya teks tetap di tengah halaman. */}
        {logo ? <View style={{ width: 56 }} /> : null}
      </View>
      {kop.line === 'double' ? (
        <View style={{ borderBottomWidth: 0.75, borderBottomColor: INK, marginTop: -8, marginBottom: 10 }} />
      ) : null}
    </View>
  );
}

type Person = { name: string; nip: string | null } | null | undefined;

/** Baris tempat-tanggal dan kolom tanda tangan sesuai urutan designer. */
export function PdfSignatures({
  signers,
  defaults,
  people,
  place,
}: {
  signers: ReportLayout['signatures'];
  defaults: Record<ReportSigner, string>;
  people: Partial<Record<ReportSigner, Person>>;
  place: string;
}) {
  const shown = signers.filter((s) => s.visible);
  if (shown.length === 0) return null;
  return (
    <View wrap={false}>
      <Text style={{ textAlign: 'right', marginTop: 14 }}>{place}</Text>
      <View style={[styles.signRow, shown.length === 1 ? { justifyContent: 'flex-end' } : {}]}>
        {shown.map((s) => {
          const p = people[s.key];
          return (
            <View
              key={s.key}
              style={shown.length === 1 ? { width: 180, alignItems: 'center' } : styles.signCol}
            >
              <Text>{s.label || defaults[s.key]}</Text>
              <View style={styles.signSpace} />
              <Text style={styles.signName}>{p?.name || '..............................'}</Text>
              {p?.nip ? <Text style={styles.nip}>NIP. {p.nip}</Text> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}
