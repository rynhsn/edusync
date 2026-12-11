import type { InterimBlockKey, InterimLayout } from '@edusync/contracts';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { Fragment, type ReactNode } from 'react';
import { formatIdDate } from './format';
import {
  type KopSource,
  PdfCustomTable,
  PdfIdentity,
  PdfKop,
  PdfSignatures,
  pageProps,
  tableHead,
  titleCase,
} from './layout-pdf';

const INK = '#111111';
const LINE = '#999999';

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
  title: { fontWeight: 'bold', fontSize: 12, textAlign: 'center', letterSpacing: 1 },
  idBlock: { marginTop: 12 },
  head: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: INK,
  },
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: LINE },
  cell: { paddingVertical: 4, paddingHorizontal: 4 },
  bold: { fontWeight: 'bold' },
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
  const head = tableHead(layout);
  const blocks: Record<InterimBlockKey, ReactNode> = {
    title: data.titles
      .filter((t) => t)
      .map((t) => (
        <Text key={t} style={[styles.title, titleCase(layout)]}>
          {t}
        </Text>
      )),
    identity: (
      <View style={styles.idBlock}>
        <PdfIdentity
          identity={layout.identity}
          labelWidth={110}
          colon
          values={{
            school: ['Nama Sekolah', data.school.name],
            address: ['Alamat', data.school.address || '-'],
            name: ['Nama Peserta Didik', student.name],
            nisNisn: ['Nomor Induk/NISN', [student.nis, student.nisn].filter(Boolean).join(' / ') || '-'],
            className: ['Kelas', data.className],
            semester: ['Semester', data.semesterName],
            academicYear: ['Tahun Pelajaran', data.academicYear],
          }}
        />
      </View>
    ),
    grades: (
      <View>
        <View style={[styles.head, head]}>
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
          <Fragment key={b.key}>
            {b.key.startsWith('custom:') ? (
              <PdfCustomTable
                table={
                  layout.customTables.find((t) => `custom:${t.id}` === b.key) ?? {
                    id: '',
                    columns: [],
                    rows: [],
                  }
                }
                title={b.title}
                layout={layout}
              />
            ) : (
              blocks[b.key as InterimBlockKey]
            )}
          </Fragment>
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
