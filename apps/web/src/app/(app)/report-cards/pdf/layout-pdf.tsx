import {
  type IdentityField,
  PAPER_PT,
  type ReportKop,
  type ReportLayout,
  type ReportSigner,
} from '@edusync/contracts';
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

type Page = Pick<ReportLayout, 'paperSize' | 'marginMm' | 'fontSizePt' | 'fontFamily'>;
type Style = Pick<ReportLayout, 'uppercaseTitles' | 'tableHeaderBg' | 'tableHeaderText'>;

/** Ukuran dan gaya halaman dari tata letak. */
export function pageProps(l: Page) {
  const [w, h] = PAPER_PT[l.paperSize];
  const pad = l.marginMm * MM;
  return {
    size: { width: w, height: h },
    style: {
      padding: pad,
      paddingBottom: pad + 8,
      fontFamily: l.fontFamily,
      fontSize: l.fontSizePt,
      color: INK,
    },
  } as const;
}

/** Gaya baris judul tabel dari tata letak (warna teks diwarisi sel). */
export const tableHead = (l: Style) => ({ backgroundColor: l.tableHeaderBg, color: l.tableHeaderText });
/** Gaya judul dokumen/bagian: kapital bila diminta. */
export const titleCase = (l: Style) => (l.uppercaseTitles ? { textTransform: 'uppercase' as const } : {});

const styles = StyleSheet.create({
  kop: { flexDirection: 'row', alignItems: 'center', paddingBottom: 6, marginBottom: 10 },
  kopText: { flex: 1, alignItems: 'center' },
  logo: { width: 56, height: 56, objectFit: 'contain' },
  pre: { fontWeight: 'bold', textAlign: 'center' },
  school: { fontWeight: 'bold', fontSize: 14, textAlign: 'center' },
  line: { fontSize: 8, color: MUTED, marginTop: 1, textAlign: 'center' },
  signRow: { flexDirection: 'row', marginTop: 6 },
  signCol: { flex: 1, alignItems: 'center' },
  signSpace: { height: 48 },
  signName: { fontWeight: 'bold', textDecoration: 'underline', textAlign: 'center' },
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
  const logo = kop.showLogo && src.logo ? src.logo : null;
  const second = kop.secondLogo;
  const caps = kop.uppercase ? { textTransform: 'uppercase' as const } : {};
  const img = (s: string | null) => (s ? <Image src={s} style={styles.logo} /> : null);
  // Logo sekolah di sisi pilihan, logo kedua di seberangnya; sisi kosong diberi penyeimbang agar teks tetap di tengah.
  const sides = kop.logoPosition === 'right' ? [second, logo] : [logo, second];
  const side = (s: string | null) => img(s) ?? (logo || second ? <View style={{ width: 56 }} /> : null);
  const top = kop.logoPosition === 'top';
  const contact = [
    kop.show.phone && src.phone ? `Telp. ${src.phone}` : '',
    kop.show.fax && src.fax ? `Fax ${src.fax}` : '',
    kop.show.email && src.email ? `Email: ${src.email}` : '',
    kop.show.website && src.website ? `Web: ${src.website}` : '',
  ].filter(Boolean);
  return (
    <View>
      <View style={[styles.kop, KOP_BORDER[kop.line], top ? { flexDirection: 'column' } : {}]}>
        {top ? (
          logo || second ? (
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 4 }}>
              {img(logo)}
              {img(second)}
            </View>
          ) : null
        ) : (
          side(sides[0] ?? null)
        )}
        <View style={[top ? { alignItems: 'center', alignSelf: 'stretch' } : styles.kopText, caps]}>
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
                    fontWeight: l.bold ? 'bold' : 'normal',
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
        {top ? null : side(sides[1] ?? null)}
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

/** Baris identitas murid sesuai urutan, tampil, dan judul designer; dua kolom = dibagi rata kiri-kanan. */
export function PdfIdentity({
  identity,
  values,
  labelWidth,
  colon = false,
}: {
  identity:
    | ReportLayout['identity']
    | { columns: 1 | 2; fields: { key: IdentityField; visible: boolean; label: string | null }[] };
  values: Partial<Record<IdentityField, [label: string, value: string]>>;
  labelWidth: number;
  colon?: boolean;
}) {
  const rows = identity.fields.flatMap((f) => {
    const v = f.visible ? values[f.key] : undefined;
    return v ? [{ key: f.key, label: f.label || v[0], value: v[1] }] : [];
  });
  const half = identity.columns === 2 ? Math.ceil(rows.length / 2) : rows.length;
  const cols = [rows.slice(0, half), rows.slice(half)].filter((c) => c.length);
  return (
    <View style={{ flexDirection: 'row', marginBottom: 10 }} wrap={false}>
      {cols.map((c) => (
        <View key={c[0]?.key} style={{ flex: 1 }}>
          {c.map((r) => (
            <View key={r.key} style={{ flexDirection: 'row', marginBottom: 2 }}>
              <Text style={{ width: labelWidth, color: colon ? INK : MUTED }}>{r.label}</Text>
              <Text style={{ flex: 1, fontWeight: 'bold' }}>
                {colon ? ': ' : ''}
                {r.value}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Tabel isian tetap buatan sekolah. */
export function PdfCustomTable({
  table,
  title,
  layout,
}: {
  table: ReportLayout['customTables'][number];
  title: string | null;
  layout: Style;
}) {
  const cell = { paddingVertical: 3, paddingHorizontal: 4 };
  return (
    <View wrap={false} style={{ marginTop: 8 }}>
      {title ? (
        <Text style={[{ fontWeight: 'bold', fontSize: 10, marginBottom: 4 }, titleCase(layout)]}>
          {title}
        </Text>
      ) : null}
      {table.columns.some((c) => c.heading) ? (
        <View
          style={[
            { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: INK },
            tableHead(layout),
          ]}
        >
          {table.columns.map((c, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: kolom boleh berjudul sama, urutan adalah identitasnya.
            <Text key={i} style={[cell, { flex: c.weight, fontWeight: 'bold' }]}>
              {c.heading}
            </Text>
          ))}
        </View>
      ) : null}
      {table.rows.map((r, ri) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: baris isian tidak punya id.
        <View key={ri} style={{ flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#999999' }}>
          {table.columns.map((c, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: sel mengikuti urutan kolom.
            <Text key={i} hyphenationCallback={(w) => [w]} style={[cell, { flex: c.weight }]}>
              {r[i] ?? ''}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}
