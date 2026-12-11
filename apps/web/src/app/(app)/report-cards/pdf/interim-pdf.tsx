import type { InterimLayout } from '@edusync/contracts';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { Fragment, type ReactNode } from 'react';
import { formatIdDate } from './format';
import { type KopSource, PdfKop, PdfSignatures, pageProps } from './layout-pdf';

const INK = '#111111';
const LINE = '#999999';
const SOFT = '#E5E5E5';

type Person = { name: string; nip: string | null };

/** Bentuk GET /v1/report-cards/interim. */
export interface InterimData {
  school: { name: string; address: string | null; city: string | null };
  className: string;
  semesterName: string;
  academicYear: string;
  homeroomTeacher: Person | null;
  principal: Person | null;
  titles: string[];
  showGroupHeadings: boolean;
  layout: InterimLayout;
  place: string | null;
  columns: { componentId: string; heading: string }[];
  groups: { label: string | null; section: string | null; subjects: { id: string; name: string }[] }[];
  students: {
    id: string;
    name: string;
    nis: string | null;
    nisn: string | null;
    rows: { subjectId: string; cells: (number | null)[] }[];
  }[];
}

const styles = StyleSheet.create({
  title: { fontFamily: 'Helvetica-Bold', fontSize: 12, textAlign: 'center', letterSpacing: 1 },
  idBlock: { marginTop: 12, marginBottom: 10 },
  idRow: { flexDirection: 'row', marginBottom: 2 },
  idLabel: { width: 110 },
  idValue: { flex: 1, fontFamily: 'Helvetica-Bold' },
  head: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: INK,
    backgroundColor: SOFT,
  },
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: LINE },
  cell: { paddingVertical: 4, paddingHorizontal: 4 },
  bold: { fontFamily: 'Helvetica-Bold' },
  center: { textAlign: 'center' },
});

const NO_W = 28;
const val = (n: number | null | undefined) => (n == null ? '-' : String(n));
const SIGN_LABELS = { parent: 'Orang Tua/Wali', principal: 'Kepala Sekolah', homeroom: 'Wali Kelas' };

function InterimPage({
  data,
  student,
  date,
  kop,
}: {
  data: InterimData;
  student: InterimData['students'][number];
  date: string;
  kop: KopSource;
}) {
  const { layout } = data;
  const place = [data.place, formatIdDate(date)].filter(Boolean).join(', ');
  const byId = new Map(student.rows.map((r) => [r.subjectId, r]));
  // Lebar relatif: mapel = subjectWeight, tiap kolom nilai = 2.
  const subjectFlex = layout.subjectWeight;
  let n = 0;
  const identity: [string, string][] = [
    ['Nama Sekolah', data.school.name],
    ['Alamat', data.school.address || '-'],
    ['Nama Peserta Didik', student.name],
    ['Nomor Induk/NISN', [student.nis, student.nisn].filter(Boolean).join(' / ') || '-'],
    ['Kelas', data.className],
    ['Semester', data.semesterName],
    ['Tahun Pelajaran', data.academicYear],
  ];
  const blocks: Record<InterimLayout['blocks'][number]['key'], ReactNode> = {
    title: data.titles
      .filter((t) => t)
      .map((t) => (
        <Text key={t} style={styles.title}>
          {t}
        </Text>
      )),
    identity: (
      <View style={styles.idBlock}>
        {identity.map(([label, value]) => (
          <View key={label} style={styles.idRow}>
            <Text style={styles.idLabel}>{label}</Text>
            <Text style={styles.idValue}>: {value}</Text>
          </View>
        ))}
      </View>
    ),
    grades: (
      <View>
        <View style={styles.head}>
          <Text style={[styles.cell, styles.bold, styles.center, { width: NO_W }]}>No</Text>
          <Text style={[styles.cell, styles.bold, { flex: subjectFlex }]}>Mata Pelajaran</Text>
          {data.columns.map((c) => (
            <Text
              key={c.componentId}
              // Judul kolom dipatah per kata, bukan dipenggal di tengah kata.
              hyphenationCallback={(word) => [word]}
              style={[styles.cell, styles.bold, styles.center, { flex: 2 }]}
            >
              {c.heading}
            </Text>
          ))}
        </View>
        {data.groups.map((g) => (
          <Fragment key={g.label ?? '-'}>
            {data.showGroupHeadings && (g.label || data.groups.length > 1) ? (
              <View style={styles.row} wrap={false} minPresenceAhead={30}>
                <Text style={[styles.cell, styles.bold, { flex: 1 }]}>{g.label ?? 'Lainnya'}</Text>
              </View>
            ) : null}
            {g.subjects
              .filter((s) => byId.has(s.id))
              .map((s) => {
                const r = byId.get(s.id);
                return (
                  <View key={s.id} style={styles.row} wrap={false}>
                    <Text style={[styles.cell, styles.center, { width: NO_W }]}>{++n}</Text>
                    <Text hyphenationCallback={(word) => [word]} style={[styles.cell, { flex: subjectFlex }]}>
                      {s.name}
                    </Text>
                    {data.columns.map((c, i) => (
                      <Text key={c.componentId} style={[styles.cell, styles.center, { flex: 2 }]}>
                        {val(r?.cells[i])}
                      </Text>
                    ))}
                  </View>
                );
              })}
          </Fragment>
        ))}
      </View>
    ),
    signatures: (
      <View style={{ marginTop: 10 }}>
        <PdfSignatures
          signers={layout.signatures}
          defaults={SIGN_LABELS}
          people={{ principal: data.principal, homeroom: data.homeroomTeacher }}
          place={place}
        />
      </View>
    ),
  };
  return (
    <Page {...pageProps(layout)}>
      <PdfKop kop={layout.kop} src={kop} />
      {layout.blocks
        .filter((b) => b.visible)
        .map((b) => (
          <Fragment key={b.key}>{blocks[b.key]}</Fragment>
        ))}
    </Page>
  );
}

/** Satu halaman per murid. `date` = tanggal rapor (yyyy-mm-dd). */
export function InterimDocument({ data, date, kop }: { data: InterimData; date: string; kop: KopSource }) {
  return (
    <Document title={`Rapor sementara ${data.className}`} author="Edusync">
      {data.students.map((s) => (
        <InterimPage key={s.id} data={data} student={s} date={date} kop={kop} />
      ))}
    </Document>
  );
}
