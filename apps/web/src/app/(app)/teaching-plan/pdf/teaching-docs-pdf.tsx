import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { KopSource } from '../../../../lib/kop';
import {
  type DocItem,
  type DocSemester,
  PROMES_WEEKS,
  promesSheets,
  protaGroups,
} from '../../../../lib/teaching-docs';
import { formatIdDate } from '../../finance/pdf/format';
import { PdfKop } from '../../report-cards/pdf/layout-pdf';

/** PDF perangkat ajar (ATP, Prota, Promes, Modul Ajar). Teks Bahasa Indonesia seperti dokumen resmi lain. */

export interface DocSign {
  city: string | null;
  /** ISO tanggal cetak. */
  date: string;
  principal: { name: string; nip: string | null } | null;
  teacher: string | null;
}

const INK = '#111111';
const MUTED = '#555555';
const LINE = '#999999';
const HEAD = '#E8EEF0';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const s = StyleSheet.create({
  page: { padding: 32, paddingBottom: 40, fontFamily: 'Helvetica', fontSize: 9, color: INK },
  title: { fontSize: 13, fontWeight: 'bold', textAlign: 'center', marginBottom: 2 },
  subtitle: { fontSize: 9, textAlign: 'center', color: MUTED, marginBottom: 10 },
  idRow: { flexDirection: 'row', marginBottom: 1 },
  idKey: { width: 110 },
  table: { borderTopWidth: 0.75, borderLeftWidth: 0.75, borderColor: LINE, marginTop: 8 },
  tr: { flexDirection: 'row' },
  th: { backgroundColor: HEAD, fontWeight: 'bold' },
  td: { borderRightWidth: 0.75, borderBottomWidth: 0.75, borderColor: LINE, padding: 3 },
  center: { textAlign: 'center' },
  bold: { fontWeight: 'bold' },
  h2: { fontSize: 10.5, fontWeight: 'bold', marginTop: 12, marginBottom: 4 },
  para: { fontSize: 9, lineHeight: 1.3 },
  signRow: { flexDirection: 'row', marginTop: 18 },
  signCol: { flex: 1, alignItems: 'center' },
  signName: { fontWeight: 'bold', textDecoration: 'underline', marginTop: 44, textAlign: 'center' },
  footer: {
    position: 'absolute',
    bottom: 16,
    left: 32,
    right: 32,
    fontSize: 7,
    color: MUTED,
    textAlign: 'right',
  },
});

function Identity({ rows }: { rows: [string, string][] }) {
  return (
    <View>
      {rows.map(([k, v]) => (
        <View key={k} style={s.idRow}>
          <Text style={s.idKey}>{k}</Text>
          <Text style={{ flex: 1 }}>: {v || '-'}</Text>
        </View>
      ))}
    </View>
  );
}

function Signatures({ sign }: { sign: DocSign }) {
  const blank = '(...................................)';
  return (
    <View style={s.signRow} wrap={false}>
      <View style={s.signCol}>
        <Text>Mengetahui,</Text>
        <Text>Kepala Sekolah</Text>
        <Text style={s.signName}>{sign.principal?.name || blank}</Text>
        {sign.principal?.nip ? <Text>NIP. {sign.principal.nip}</Text> : null}
      </View>
      <View style={s.signCol}>
        <Text>{[sign.city, formatIdDate(sign.date)].filter(Boolean).join(', ')}</Text>
        <Text>Guru Mata Pelajaran</Text>
        <Text style={s.signName}>{sign.teacher || blank}</Text>
      </View>
    </View>
  );
}

function Footer({ label }: { label: string }) {
  return (
    <Text
      style={s.footer}
      fixed
      render={({ pageNumber, totalPages }) => `${label} · Halaman ${pageNumber} dari ${totalPages}`}
    />
  );
}

function Kop({ kop }: { kop: KopSource | null }) {
  return kop ? <PdfKop kop={kop.schoolKop} src={kop} /> : null;
}

export interface FlowDocsProps {
  kop: KopSource | null;
  schoolName: string;
  flow: {
    name: string;
    subjectName: string;
    levelCode: string | null;
    phase: string | null;
    academicYearName: string;
  };
  items: (DocItem & { outcomeCode: string | null })[];
  semesters: DocSemester[];
  sign: DocSign;
}

type Style = Parameters<typeof StyleSheet.create>[0][string];
const cell = (w: number, extra: Style = {}): Style[] => [s.td, { width: w }, extra];

/** ATP, Prota, dan Promes satu ATP dalam satu berkas (A4 lanskap). */
export function FlowDocsPdf({ kop, schoolName, flow, items, semesters, sign }: FlowDocsProps) {
  const ident: [string, string][] = [
    ['Satuan Pendidikan', schoolName],
    ['Mata Pelajaran', flow.subjectName],
    ['Fase / Kelas', [flow.phase, flow.levelCode].filter(Boolean).join(' / ')],
    ['Tahun Ajaran', flow.academicYearName],
  ];
  const semName = new Map(semesters.map((x) => [x.id, x.name]));
  const prota = protaGroups(items, semesters);
  const promes = promesSheets(items, semesters);
  const label = `${flow.subjectName}${flow.levelCode ? ` ${flow.levelCode}` : ''}`;
  const totalJp = items.reduce((n, i) => n + (i.periods ?? 0), 0);
  const totalWeeks = items.reduce((n, i) => n + (i.weeks ?? 0), 0);

  return (
    <Document title={`Perangkat ajar ${label}`} author="Edusync">
      <Page size="A4" orientation="landscape" style={s.page}>
        <Kop kop={kop} />
        <Text style={s.title}>ALUR TUJUAN PEMBELAJARAN (ATP)</Text>
        <Text style={s.subtitle}>{flow.name}</Text>
        <Identity rows={ident} />
        <View style={s.table}>
          <View style={[s.tr, s.th]} fixed>
            <Text style={cell(24, s.center)}>No</Text>
            <Text style={cell(56)}>Semester</Text>
            <Text style={cell(52)}>Kode TP</Text>
            <Text style={[s.td, { flex: 1 }]}>Tujuan Pembelajaran</Text>
            <Text style={cell(56)}>CP</Text>
            <Text style={cell(44, s.center)}>Minggu</Text>
            <Text style={cell(36, s.center)}>JP</Text>
          </View>
          {items.map((i, n) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: dokumen cetak statis; TP boleh berulang dalam ATP.
            <View key={`${n}-${i.objectiveCode}`} style={s.tr} wrap={false}>
              <Text style={cell(24, s.center)}>{n + 1}</Text>
              <Text style={cell(56)}>{(i.semesterId && semName.get(i.semesterId)) || '-'}</Text>
              <Text style={cell(52)}>{i.objectiveCode ?? '-'}</Text>
              <Text style={[s.td, { flex: 1 }]}>{i.objectiveDescription}</Text>
              <Text style={cell(56)}>{i.outcomeCode ?? '-'}</Text>
              <Text style={cell(44, s.center)}>{i.weeks ?? '-'}</Text>
              <Text style={cell(36, s.center)}>{i.periods ?? '-'}</Text>
            </View>
          ))}
          <View style={[s.tr, s.bold]} wrap={false}>
            <Text style={[s.td, { flex: 1, textAlign: 'right' }]}>Jumlah</Text>
            <Text style={cell(44, s.center)}>{totalWeeks}</Text>
            <Text style={cell(36, s.center)}>{totalJp}</Text>
          </View>
        </View>
        <Signatures sign={sign} />
        <Footer label={`ATP ${label}`} />
      </Page>

      <Page size="A4" orientation="landscape" style={s.page}>
        <Kop kop={kop} />
        <Text style={s.title}>PROGRAM TAHUNAN (PROTA)</Text>
        <Text style={s.subtitle}>Tahun Ajaran {flow.academicYearName}</Text>
        <Identity rows={ident} />
        <View style={s.table}>
          <View style={[s.tr, s.th]} fixed>
            <Text style={cell(70)}>Semester</Text>
            <Text style={cell(24, s.center)}>No</Text>
            <Text style={cell(52)}>Kode TP</Text>
            <Text style={[s.td, { flex: 1 }]}>Tujuan Pembelajaran</Text>
            <Text style={cell(44, s.center)}>Minggu</Text>
            <Text style={cell(44, s.center)}>Alokasi JP</Text>
          </View>
          {prota.map((g) => (
            <View key={g.semesterName || '-'}>
              {g.items.map((i, n) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: dokumen cetak statis; TP boleh berulang dalam ATP.
                <View key={`${n}-${i.objectiveCode}`} style={s.tr} wrap={false}>
                  <Text style={cell(70)}>{n === 0 ? g.semesterName || 'Tanpa semester' : ''}</Text>
                  <Text style={cell(24, s.center)}>{n + 1}</Text>
                  <Text style={cell(52)}>{i.objectiveCode ?? '-'}</Text>
                  <Text style={[s.td, { flex: 1 }]}>{i.objectiveDescription}</Text>
                  <Text style={cell(44, s.center)}>{i.weeks ?? '-'}</Text>
                  <Text style={cell(44, s.center)}>{i.periods ?? '-'}</Text>
                </View>
              ))}
              <View style={[s.tr, s.bold]} wrap={false}>
                <Text style={[s.td, { flex: 1, textAlign: 'right' }]}>
                  Jumlah {g.semesterName ? `semester ${g.semesterName}` : 'tanpa semester'}
                </Text>
                <Text style={cell(44, s.center)}>{g.weeks}</Text>
                <Text style={cell(44, s.center)}>{g.periods}</Text>
              </View>
            </View>
          ))}
          <View style={[s.tr, s.bold, { backgroundColor: HEAD }]} wrap={false}>
            <Text style={[s.td, { flex: 1, textAlign: 'right' }]}>Jumlah setahun</Text>
            <Text style={cell(44, s.center)}>{totalWeeks}</Text>
            <Text style={cell(44, s.center)}>{totalJp}</Text>
          </View>
        </View>
        <Signatures sign={sign} />
        <Footer label={`Prota ${label}`} />
      </Page>

      {promes.map((sheet) => {
        const weekCols = sheet.months.length * PROMES_WEEKS;
        const wk = Math.max(9, Math.min(16, 430 / weekCols));
        return (
          <Page key={sheet.semester.id} size="A4" orientation="landscape" style={s.page}>
            <Kop kop={kop} />
            <Text style={s.title}>PROGRAM SEMESTER (PROMES)</Text>
            <Text style={s.subtitle}>
              Semester {sheet.semester.name} · {formatIdDate(sheet.semester.startsOn)} s.d.{' '}
              {formatIdDate(sheet.semester.endsOn)}
            </Text>
            <Identity rows={ident} />
            <View style={[s.table, { fontSize: 7.5 }]}>
              <View style={[s.tr, s.th]} fixed>
                <Text style={[s.td, { flex: 1 }]}>Tujuan Pembelajaran</Text>
                <Text style={cell(26, s.center)}>JP</Text>
                {sheet.months.map((m) => (
                  <View key={m.key} style={{ width: wk * PROMES_WEEKS }}>
                    <Text style={[s.td, s.center]}>
                      {MONTHS[m.month - 1]} {m.year}
                    </Text>
                    <View style={s.tr}>
                      {Array.from({ length: PROMES_WEEKS }, (_, w) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: kolom minggu tetap 1..5.
                        <Text key={w} style={cell(wk, s.center)}>
                          {w + 1}
                        </Text>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
              {sheet.rows.map((r, n) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: dokumen cetak statis; TP boleh berulang dalam ATP.
                <View key={`${n}-${r.item.objectiveCode}`} style={s.tr} wrap={false}>
                  <Text style={[s.td, { flex: 1 }]}>
                    {r.item.objectiveCode ? `${r.item.objectiveCode} ` : ''}
                    {r.item.objectiveDescription}
                  </Text>
                  <Text style={cell(26, s.center)}>{r.item.periods ?? '-'}</Text>
                  {sheet.months.flatMap((m) =>
                    Array.from({ length: PROMES_WEEKS }, (_, w) => {
                      const v = r.cells.get(`${m.key}:${w}`);
                      return (
                        <Text
                          // biome-ignore lint/suspicious/noArrayIndexKey: kolom minggu tetap 1..5 per bulan.
                          key={`${m.key}:${w}`}
                          style={cell(wk, {
                            textAlign: 'center',
                            ...(v ? { backgroundColor: '#CDE7E4' } : {}),
                          })}
                        >
                          {v ?? ''}
                        </Text>
                      );
                    }),
                  )}
                </View>
              ))}
            </View>
            <Text style={{ fontSize: 7, color: MUTED, marginTop: 4 }}>
              Angka = JP per minggu. Minggu disusun berurutan dari awal semester tanpa memperhitungkan libur
              dan pekan ujian; sesuaikan dengan kalender pendidikan sekolah.
            </Text>
            <Signatures sign={sign} />
            <Footer label={`Promes ${label}`} />
          </Page>
        );
      })}
    </Document>
  );
}

export interface PlanDocProps {
  kop: KopSource | null;
  schoolName: string;
  academicYearName: string;
  plan: {
    title: string;
    subjectName: string;
    levelCode: string | null;
    semesterName: string | null;
    goals: string;
    steps: string;
    assessmentPlan: string;
    linkUrl: string | null;
    objectives: { code: string | null; description: string }[];
  };
  sign: DocSign;
}

/** Modul ajar (A4 tegak). */
export function PlanPdf({ kop, schoolName, academicYearName, plan, sign }: PlanDocProps) {
  return (
    <Document title={plan.title} author="Edusync">
      <Page size="A4" style={s.page}>
        <Kop kop={kop} />
        <Text style={s.title}>MODUL AJAR</Text>
        <Text style={s.subtitle}>{plan.title}</Text>
        <Identity
          rows={[
            ['Satuan Pendidikan', schoolName],
            ['Mata Pelajaran', plan.subjectName],
            ['Kelas', plan.levelCode ?? 'Semua tingkat'],
            ['Semester', plan.semesterName ?? 'Setahun'],
            ['Tahun Ajaran', academicYearName],
            ['Penyusun', sign.teacher ?? ''],
          ]}
        />
        <Text style={s.h2}>A. Tujuan Pembelajaran</Text>
        {plan.objectives.length ? (
          plan.objectives.map((o, n) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: dokumen cetak statis; TP boleh berulang dalam ATP.
            <View key={`${n}-${o.code}`} style={s.idRow} wrap={false}>
              <Text style={{ width: 52 }}>{o.code ?? `${n + 1}.`}</Text>
              <Text style={{ flex: 1 }}>{o.description}</Text>
            </View>
          ))
        ) : (
          <Text style={{ color: MUTED }}>Belum ada TP yang dikaitkan.</Text>
        )}
        <Text style={s.h2}>B. Informasi Umum</Text>
        <Text style={s.para}>{plan.goals}</Text>
        <Text style={s.h2}>C. Kegiatan Pembelajaran</Text>
        <Text style={s.para}>{plan.steps}</Text>
        <Text style={s.h2}>D. Asesmen</Text>
        <Text style={s.para}>{plan.assessmentPlan}</Text>
        {plan.linkUrl ? (
          <>
            <Text style={s.h2}>E. Lampiran</Text>
            <Text style={s.para}>{plan.linkUrl}</Text>
          </>
        ) : null}
        <Signatures sign={sign} />
        <Footer label={plan.title} />
      </Page>
    </Document>
  );
}
