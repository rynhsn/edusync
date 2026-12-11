import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { Fragment } from 'react';
import { formatIdDate } from './format';

const INK = '#111111';
const MUTED = '#555555';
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
  signatures: { homeroom: boolean; principal: boolean; parent: boolean };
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
  page: {
    paddingTop: 36,
    paddingBottom: 48,
    paddingHorizontal: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: INK,
  },
  kop: {
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: INK,
    marginBottom: 12,
  },
  school: { fontFamily: 'Helvetica-Bold', fontSize: 14, textAlign: 'center' },
  address: { fontSize: 8, color: MUTED, marginTop: 2, textAlign: 'center' },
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
  place: { marginTop: 24, textAlign: 'right' },
  signRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  signCol: { width: 160, alignItems: 'center' },
  signSpace: { height: 54 },
  signName: { fontFamily: 'Helvetica-Bold', textDecoration: 'underline', textAlign: 'center' },
  nip: { fontSize: 8, color: MUTED, marginTop: 2 },
});

const NO_W = 28;
const val = (n: number | null | undefined) => (n == null ? '-' : String(n));

function Signature({ label, person }: { label: string; person?: Person | null }) {
  return (
    <View style={styles.signCol} wrap={false}>
      <Text>{label}</Text>
      <View style={styles.signSpace} />
      <Text style={styles.signName}>{person?.name || '..............................'}</Text>
      {person?.nip ? <Text style={styles.nip}>NIP. {person.nip}</Text> : null}
    </View>
  );
}

function InterimPage({
  data,
  student,
  date,
}: {
  data: InterimData;
  student: InterimData['students'][number];
  date: string;
}) {
  const place = [data.place, formatIdDate(date)].filter(Boolean).join(', ');
  const byId = new Map(student.rows.map((r) => [r.subjectId, r]));
  // Lebar kolom nilai mengecil bila kolomnya banyak; kolom mapel berbagi sisa lebar.
  const colW = Math.min(110, Math.floor(300 / Math.max(1, data.columns.length)));
  const sign = data.signatures;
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
  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.kop}>
        <Text style={styles.school}>{data.school.name}</Text>
        {data.school.address ? <Text style={styles.address}>{data.school.address}</Text> : null}
      </View>
      {data.titles
        .filter((t) => t)
        .map((t) => (
          <Text key={t} style={styles.title}>
            {t}
          </Text>
        ))}

      <View style={styles.idBlock}>
        {identity.map(([label, value]) => (
          <View key={label} style={styles.idRow}>
            <Text style={styles.idLabel}>{label}</Text>
            <Text style={styles.idValue}>: {value}</Text>
          </View>
        ))}
      </View>

      <View style={styles.head}>
        <Text style={[styles.cell, styles.bold, styles.center, { width: NO_W }]}>No</Text>
        <Text style={[styles.cell, styles.bold, { flex: 1 }]}>Mata Pelajaran</Text>
        {data.columns.map((c) => (
          <Text
            key={c.componentId}
            // Judul kolom dipatah per kata, bukan dipenggal di tengah kata.
            hyphenationCallback={(word) => [word]}
            style={[styles.cell, styles.bold, styles.center, { width: colW }]}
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
                  <Text hyphenationCallback={(word) => [word]} style={[styles.cell, { flex: 1 }]}>
                    {s.name}
                  </Text>
                  {data.columns.map((c, i) => (
                    <Text key={c.componentId} style={[styles.cell, styles.center, { width: colW }]}>
                      {val(r?.cells[i])}
                    </Text>
                  ))}
                </View>
              );
            })}
        </Fragment>
      ))}

      {sign.homeroom || sign.principal || sign.parent ? (
        <View wrap={false}>
          <Text style={styles.place}>{place}</Text>
          <View
            style={[
              styles.signRow,
              Object.values(sign).filter(Boolean).length === 1 ? { justifyContent: 'flex-end' } : {},
            ]}
          >
            {sign.parent ? <Signature label="Orang Tua/Wali" /> : null}
            {sign.principal ? <Signature label="Kepala Sekolah" person={data.principal} /> : null}
            {sign.homeroom ? <Signature label="Wali Kelas" person={data.homeroomTeacher} /> : null}
          </View>
        </View>
      ) : null}
    </Page>
  );
}

/** Satu halaman per murid. `date` = tanggal rapor (yyyy-mm-dd). */
export function InterimDocument({ data, date }: { data: InterimData; date: string }) {
  return (
    <Document title={`Rapor sementara ${data.className}`} author="Edusync">
      {data.students.map((s) => (
        <InterimPage key={s.id} data={data} student={s} date={date} />
      ))}
    </Document>
  );
}
