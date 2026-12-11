import {
  type DocumentKop,
  type IdentityField,
  PAPER_PT,
  type ReportLayout,
  type ReportSigner,
  type SchoolKop,
} from '@edusync/contracts';
import { Image, StyleSheet, Text, View } from '@react-pdf/renderer';
import { type KopSource, kopContent } from '../../../../lib/kop';

export type { KopSource } from '../../../../lib/kop';

/** Bagian PDF rapor yang diatur designer dan dipakai bersama rapor hasil belajar serta rapor sementara. */

const INK = '#111111';
const MUTED = '#555555';
const MM = 72 / 25.4;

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

const KOP_BORDER: Record<SchoolKop['line'], { borderBottomWidth?: number; borderBottomColor?: string }> = {
  single: { borderBottomWidth: 1.5, borderBottomColor: INK },
  // react-pdf tidak punya border ganda; dua garis dibuat dari border bawah + garis tipis tambahan.
  double: { borderBottomWidth: 2.5, borderBottomColor: INK },
  none: {},
};

/** Kop sekolah. `extra` = baris tambahan khas dokumen (mis. NSM, bidang keahlian) di bawah alamat. */
export function PdfKop({
  kop,
  src,
  extra = [],
}: {
  kop: DocumentKop | SchoolKop;
  src: KopSource;
  extra?: string[];
}) {
  const c = kopContent(kop, src);
  if (!c) return null;
  const caps = c.kop.uppercase ? { textTransform: 'uppercase' as const } : {};
  const img = (s: string | null) => (s ? <Image src={s} style={styles.logo} /> : null);
  // Sisi tanpa logo diberi penyeimbang agar teks tetap di tengah.
  const side = (s: string | null) => img(s) ?? (c.logo || c.second ? <View style={{ width: 56 }} /> : null);
  return (
    <View>
      <View style={[styles.kop, KOP_BORDER[c.kop.line], c.top ? { flexDirection: 'column' } : {}]}>
        {c.top ? (
          c.logo || c.second ? (
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 4 }}>
              {img(c.logo)}
              {img(c.second)}
            </View>
          ) : null
        ) : (
          side(c.left)
        )}
        <View style={[c.top ? { alignItems: 'center', alignSelf: 'stretch' } : styles.kopText, caps]}>
          {c.preLines.map((l) => (
            <Text key={l} style={styles.pre}>
              {l.toUpperCase()}
            </Text>
          ))}
          {c.kop.source === 'identity' ? (
            <>
              <Text style={[styles.school, c.kop.uppercaseName ? { textTransform: 'uppercase' } : {}]}>
                {src.name}
              </Text>
              {c.address ? <Text style={styles.line}>{c.address}</Text> : null}
              {c.contact.length ? <Text style={styles.line}>{c.contact.join(' · ')}</Text> : null}
            </>
          ) : (
            c.customLines.map((l, i) => (
              <Text
                // biome-ignore lint/suspicious/noArrayIndexKey: baris kop boleh kembar, urutan adalah identitasnya.
                key={i}
                style={{ fontSize: l.sizePt, textAlign: 'center', fontWeight: l.bold ? 'bold' : 'normal' }}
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
        {c.top ? null : side(c.right)}
      </View>
      {c.kop.line === 'double' ? (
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
