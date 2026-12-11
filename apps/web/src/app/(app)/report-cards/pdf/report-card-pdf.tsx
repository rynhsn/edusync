import {
  DEFAULT_REPORT_LAYOUT,
  DEFAULT_SCHOOL_KOP,
  type ReportBlockKey,
  type ReportGradeColumn,
  type ReportLayout,
} from '@edusync/contracts';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { Fragment, type ReactNode } from 'react';
import { type ReportDisplayOptions, reportView, subjectGroupHeading } from '../../../../lib/report-v2';
import { formatGrade, formatIdDate } from './format';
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
import type { ReportCardDoc } from './types';

const INK = '#111111';
const MUTED = '#555555';
const LINE = '#999999';

const styles = StyleSheet.create({
  title: {
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 1,
  },
  section: { fontWeight: 'bold', fontSize: 10, marginTop: 8, marginBottom: 4 },
  head: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: INK,
  },
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: LINE },
  cell: { paddingVertical: 3, paddingHorizontal: 4 },
  bold: { fontWeight: 'bold' },
  center: { textAlign: 'center' },
  small: { fontSize: 7.5, color: MUTED, marginTop: 3 },
  attendance: { flexDirection: 'row', gap: 24 },
  note: { borderWidth: 0.75, borderColor: LINE, padding: 6, minHeight: 36 },
  responseBox: { borderWidth: 0.75, borderColor: LINE, padding: 6, minHeight: 54 },
  responseName: { fontWeight: 'bold', marginBottom: 1 },
  watermark: {
    position: 'absolute',
    top: 14,
    right: 40,
    fontSize: 8,
    color: MUTED,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
});

// Lebar kolom tetap pada tabel nilai dan ekskul; kolom teks berbagi sisa lebar.
const W = { no: 24, grade: 38, pred: 46 };

/**
 * Teks PDF yang mengikuti bahasa pengguna (PDF dirender di klien tanpa hook, jadi diteruskan lewat props): tanda tangan, judul,
 * label NSM, dan bagian kokurikuler. Teks PDF lain masih berbahasa Indonesia. Bagian opsional jatuh ke bahasa Indonesia.
 */
export interface SignLabels {
  parent: string;
  homeroom: string;
  principal: string;
  title?: string;
  docTitle?: string;
  /** Memuat `{name}`. */
  docTitleStudent?: string;
  nsm?: string;
  cocurricular?: { title: string; dimension: string; achievement: string; remark: string };
  /** Identitas keahlian di kop dan subjudul mapel tanpa kelompok (rapor SMK berkelompok). */
  expertise?: { field: string; program: string; concentration: string; groupOther: string };
  /** Blok Praktik Kerja Lapangan di bawah tabel mapel (5.4). */
  internship?: {
    title: string;
    time: string;
    present: string;
    schoolSup: string;
    industrySup: string;
    aspect: string;
    final: string;
    certificate: string;
  };
  /** Blok Uji Kompetensi Keahlian di bawah blok PKL (5.6). */
  ukk?: {
    title: string;
    pattern: string;
    concentration: string;
    attempt: string;
    score: string;
    band: string;
    certificate: string;
    statement: string;
    patterns: { lsp: string; industry: string; independent: string };
  };
}
const DEFAULT_SIGN_LABELS: Required<SignLabels> = {
  parent: 'Orang tua / wali',
  homeroom: 'Wali kelas',
  principal: 'Kepala sekolah',
  title: 'LAPORAN HASIL BELAJAR',
  docTitle: 'Rapor',
  docTitleStudent: 'Rapor {name}',
  nsm: 'NSM',
  cocurricular: {
    title: 'Penilaian Kokurikuler',
    dimension: 'Dimensi / Topik',
    achievement: 'Capaian',
    remark: 'Keterangan',
  },
  expertise: {
    field: 'Bidang Keahlian',
    program: 'Program Keahlian',
    concentration: 'Konsentrasi Keahlian',
    groupOther: 'Lainnya',
  },
  internship: {
    title: 'Praktik Kerja Lapangan',
    time: 'Waktu',
    present: 'Hari hadir',
    schoolSup: 'Pembimbing sekolah',
    industrySup: 'Pembimbing industri',
    aspect: 'Aspek',
    final: 'Nilai akhir',
    certificate: 'No. sertifikat',
  },
  ukk: {
    title: 'Uji Kompetensi Keahlian (UKK)',
    pattern: 'Pola',
    concentration: 'Konsentrasi',
    attempt: 'Percobaan',
    score: 'Nilai akhir',
    band: 'Kategori',
    certificate: 'No. sertifikat',
    statement: 'No. surat keterangan',
    patterns: { lsp: 'LSP', industry: 'Dunia kerja', independent: 'Mandiri' },
  },
};

/** Rapor satu siswa mengikuti tata letak designer; menyambung ke halaman berikut (header tabel berulang) bila mapel banyak. */
export function ReportCardPage({
  doc,
  labels: given,
  display,
  layout = DEFAULT_REPORT_LAYOUT,
  kop,
}: {
  doc: ReportCardDoc;
  labels?: SignLabels;
  /** Bendera pengaturan rapor (kokurikuler, kotak tanggapan). Dokumen v1 tanpa bendera tetap berwujud v1. */
  display?: ReportDisplayOptions;
  /** Tata letak dari designer; dihilangkan = bawaan. */
  layout?: ReportLayout;
  /** Data kop (identitas sekolah + logo); dihilangkan = nama dan alamat dari dokumen. */
  kop?: KopSource;
}) {
  const { school, semester, student, attendance } = doc;
  const labels = { ...DEFAULT_SIGN_LABELS, ...given };
  const place = [school.city, formatIdDate(doc.generatedAt)].filter(Boolean).join(', ');
  const view = reportView(doc, display);
  const titles = new Map(layout.blocks.map((b) => [b.key, b.title]));
  const title = (key: ReportBlockKey, fallback: string) => titles.get(key) || fallback;
  const kopSrc: KopSource = kop ?? {
    name: school.name,
    address: school.address,
    phone: null,
    fax: null,
    email: null,
    website: null,
    logo: null,
    schoolKop: DEFAULT_SCHOOL_KOP,
  };
  const kopExtra = [
    ...(doc.schoolNsm ? [`${labels.nsm} ${doc.schoolNsm}`] : []),
    ...(doc.expertise
      ? [
          `${labels.expertise.field}: ${doc.expertise.field}`,
          `${labels.expertise.program}: ${doc.expertise.program}`,
          `${labels.expertise.concentration}: ${doc.expertise.concentration}`,
        ]
      : []),
  ];
  // Nilai dan Predikat hanya ada pada rapor berangka.
  const cols = layout.grades.columns.filter(
    (c) => c.visible && (view.showNumbers || (c.key !== 'grade' && c.key !== 'predicate')),
  );
  const colHead: Record<ReportGradeColumn, string> = {
    no: 'No',
    subject: 'Mata Pelajaran',
    grade: 'Nilai',
    predicate: 'Predikat',
    description: 'Deskripsi Capaian',
  };
  const centered = new Set<ReportGradeColumn>(['no', 'grade', 'predicate']);
  let no = 0;
  const head = tableHead(layout);
  const caps = titleCase(layout);

  const blocks: Record<ReportBlockKey, ReactNode> = {
    title: <Text style={[styles.title, caps]}>{title('title', labels.title)}</Text>,
    identity: (
      <PdfIdentity
        identity={layout.identity}
        labelWidth={70}
        values={{
          name: ['Nama', student.name],
          nisNisn: ['NIS / NISN', [student.nis, student.nisn].filter(Boolean).join(' / ') || '-'],
          className: ['Kelas', student.className],
          semester: ['Semester', semester.name],
          academicYear: ['Tahun Ajaran', semester.academicYear],
        }}
      />
    ),
    grades: (
      <>
        <Text style={[styles.section, caps]}>
          {title('grades', view.descriptive ? 'Capaian Mata Pelajaran' : 'Nilai Mata Pelajaran')}
        </Text>
        {/* Header tabel dibungkus agar hanya diulang di halaman yang memuat baris nilai. */}
        <View>
          <View style={[styles.head, head]} fixed>
            {cols.map((c) => (
              <Text
                key={c.key}
                style={[
                  styles.cell,
                  styles.bold,
                  centered.has(c.key) ? styles.center : {},
                  { flex: c.weight },
                ]}
              >
                {colHead[c.key]}
              </Text>
            ))}
          </View>
          {doc.subjects.map((s, i) => {
            const heading = layout.grades.showGroupHeadings ? subjectGroupHeading(doc.subjects, i) : null;
            const cell: Record<ReportGradeColumn, ReactNode> = {
              no: ++no,
              subject: s.name,
              grade: s.final == null ? '-' : `${formatGrade(s.final)}${s.belowKkm ? '*' : ''}`,
              predicate: s.predicate ?? '-',
              description: s.description || '-',
            };
            return (
              <Fragment key={s.subjectId}>
                {heading ? (
                  <View style={styles.row} wrap={false} minPresenceAhead={30}>
                    <Text style={[styles.cell, styles.bold, { flex: 1 }]}>
                      {heading.label ?? labels.expertise.groupOther}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.row} wrap={false}>
                  {cols.map((c) => (
                    <Text
                      key={c.key}
                      // Teks dipatah per kata, bukan dipenggal di tengah kata.
                      hyphenationCallback={(word) => [word]}
                      style={[
                        styles.cell,
                        centered.has(c.key) ? styles.center : {},
                        c.key === 'grade' && s.belowKkm ? styles.bold : {},
                        { flex: c.weight },
                      ]}
                    >
                      {cell[c.key]}
                    </Text>
                  ))}
                </View>
              </Fragment>
            );
          })}
        </View>
        {view.showBelowKkmNote ? (
          <Text style={styles.small}>* Nilai di bawah KKM (Kriteria Ketuntasan Minimal).</Text>
        ) : null}
      </>
    ),
    internship: (
      <>
        {doc.internship?.length ? (
          <View>
            <Text style={[styles.section, caps]}>{title('internship', labels.internship.title)}</Text>
            {doc.internship.map((e) => (
              <View
                key={`${e.periodName}-${e.partner}-${e.startsOn}`}
                wrap={false}
                style={{ marginBottom: 4 }}
              >
                <Text style={styles.bold}>{e.partner}</Text>
                <Text style={styles.small}>
                  {labels.internship.time}: {formatIdDate(e.startsOn)} - {formatIdDate(e.endsOn)} (
                  {e.periodName}). {labels.internship.present}: {e.presentDays}
                </Text>
                {e.schoolSupervisor || e.industrySupervisor ? (
                  <Text style={styles.small}>
                    {[
                      e.schoolSupervisor ? `${labels.internship.schoolSup}: ${e.schoolSupervisor}` : null,
                      e.industrySupervisor
                        ? `${labels.internship.industrySup}: ${e.industrySupervisor}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join('. ')}
                  </Text>
                ) : null}
                {view.showNumbers ? (
                  <>
                    <View style={[styles.head, head]}>
                      <Text style={[styles.cell, styles.bold, { flex: 3 }]}>{labels.internship.aspect}</Text>
                      <Text style={[styles.cell, styles.bold, styles.center, { width: W.grade }]}>Nilai</Text>
                    </View>
                    {e.aspects.map((a) => (
                      <View key={a.name} style={styles.row}>
                        <Text style={[styles.cell, { flex: 3 }]}>{a.name}</Text>
                        <Text style={[styles.cell, styles.center, { width: W.grade }]}>
                          {a.value == null ? '-' : formatGrade(a.value)}
                        </Text>
                      </View>
                    ))}
                    <View style={styles.row}>
                      <Text style={[styles.cell, styles.bold, { flex: 3 }]}>
                        {labels.internship.final}
                        {e.predicate ? ` (${e.predicate})` : ''}
                      </Text>
                      <Text style={[styles.cell, styles.bold, styles.center, { width: W.grade }]}>
                        {e.final == null ? '-' : formatGrade(e.final)}
                      </Text>
                    </View>
                  </>
                ) : null}
                {e.certificateNo ? (
                  <Text style={styles.small}>
                    {labels.internship.certificate}: {e.certificateNo}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </>
    ),
    ukk: (
      <>
        {doc.ukk?.length ? (
          <View>
            <Text style={[styles.section, caps]}>{title('ukk', labels.ukk.title)}</Text>
            {doc.ukk.map((u) => (
              <View key={`${u.title}-${u.attempt}`} wrap={false} style={{ marginBottom: 4 }}>
                <Text style={styles.bold}>{u.title}</Text>
                <Text style={styles.small}>
                  {labels.ukk.pattern}: {labels.ukk.patterns[u.pattern]}. {labels.ukk.concentration}:{' '}
                  {u.concentration}. {labels.ukk.attempt}: {u.attempt}
                </Text>
                <Text style={styles.small}>
                  {[
                    view.showNumbers ? `${labels.ukk.score}: ${formatGrade(u.finalScore)}` : null,
                    u.band ? `${labels.ukk.band}: ${u.band.label}` : null,
                    u.certificateNo ? `${labels.ukk.certificate}: ${u.certificateNo}` : null,
                    u.statementNo ? `${labels.ukk.statement}: ${u.statementNo}` : null,
                  ]
                    .filter(Boolean)
                    .join('. ')}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </>
    ),
    extracurricular: (
      <>
        <View wrap={false}>
          <Text style={[styles.section, caps]}>{title('extracurricular', 'Ekstrakurikuler')}</Text>
          <View style={[styles.head, head]}>
            <Text style={[styles.cell, styles.bold, styles.center, { width: W.no }]}>No</Text>
            <Text style={[styles.cell, styles.bold, { flex: 3 }]}>Kegiatan</Text>
            <Text style={[styles.cell, styles.bold, styles.center, { width: W.pred }]}>Predikat</Text>
            <Text style={[styles.cell, styles.bold, { flex: 4 }]}>Keterangan</Text>
          </View>
          {doc.extracurriculars.length === 0 ? (
            <View style={styles.row}>
              <Text style={[styles.cell, styles.center, { width: W.no }]}>-</Text>
              <Text style={[styles.cell, { flex: 3 }]}>-</Text>
              <Text style={[styles.cell, styles.center, { width: W.pred }]}>-</Text>
              <Text style={[styles.cell, { flex: 4 }]}>-</Text>
            </View>
          ) : (
            doc.extracurriculars.map((e, i) => (
              <View key={`${e.name}-${e.predicate ?? ''}-${e.note ?? ''}`} style={styles.row}>
                <Text style={[styles.cell, styles.center, { width: W.no }]}>{i + 1}</Text>
                <Text style={[styles.cell, { flex: 3 }]}>{e.name}</Text>
                <Text style={[styles.cell, styles.center, { width: W.pred }]}>{e.predicate ?? '-'}</Text>
                <Text style={[styles.cell, { flex: 4 }]}>{e.note || '-'}</Text>
              </View>
            ))
          )}
        </View>
      </>
    ),
    cocurricular: (
      <>
        {view.cocurricularPrograms ? (
          <View>
            <Text style={[styles.section, caps]}>{title('cocurricular', labels.cocurricular.title)}</Text>
            {view.cocurricularPrograms.map((p) => (
              <View key={p.programId} wrap={false} style={{ marginBottom: 4 }}>
                <Text style={styles.bold}>{p.title}</Text>
                <View style={[styles.head, head]}>
                  <Text style={[styles.cell, styles.bold, { flex: 3 }]}>{labels.cocurricular.dimension}</Text>
                  <Text style={[styles.cell, styles.bold, { flex: 2 }]}>
                    {labels.cocurricular.achievement}
                  </Text>
                  <Text style={[styles.cell, styles.bold, { flex: 3 }]}>{labels.cocurricular.remark}</Text>
                </View>
                {p.items.map((i) => (
                  <View key={i.code} style={styles.row}>
                    <Text style={[styles.cell, { flex: 3 }]}>{i.label}</Text>
                    <Text style={[styles.cell, { flex: 2 }]}>{i.level?.label ?? '-'}</Text>
                    <Text style={[styles.cell, { flex: 3 }]}>{i.note || '-'}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {view.cocurricular.show ? (
          <View wrap={false}>
            <Text style={[styles.section, caps]}>{title('cocurricular', 'Kokurikuler')}</Text>
            <View style={styles.note}>
              <Text>{view.cocurricular.text || '-'}</Text>
            </View>
          </View>
        ) : null}
      </>
    ),
    attendance: (
      <>
        <View wrap={false}>
          <Text style={[styles.section, caps]}>{title('attendance', 'Ketidakhadiran')}</Text>
          <View style={styles.attendance}>
            <Text>Sakit: {attendance.sick} hari</Text>
            <Text>Izin: {attendance.excused} hari</Text>
            <Text>Tanpa keterangan: {attendance.absent} hari</Text>
          </View>
        </View>
      </>
    ),
    homeroomNote: (
      <>
        <View wrap={false}>
          <Text style={[styles.section, caps]}>{title('homeroomNote', 'Catatan Wali Kelas')}</Text>
          <View style={styles.note}>
            <Text>{doc.homeroomNote || '-'}</Text>
          </View>
          {view.showRank && doc.rank ? (
            <Text style={{ marginTop: 6 }}>
              Peringkat: <Text style={styles.bold}>{doc.rank.position}</Text> dari {doc.rank.of} murid
            </Text>
          ) : null}
        </View>
      </>
    ),
    development: (
      <>
        {view.development.show ? (
          <View wrap={false}>
            <Text style={[styles.section, caps]}>{title('development', 'Catatan Perkembangan')}</Text>
            <View style={styles.note}>
              <Text>{view.development.text || '-'}</Text>
            </View>
          </View>
        ) : null}
      </>
    ),
    guardianResponse: (
      <>
        {view.responseBox.show ? (
          <View wrap={false}>
            <Text style={[styles.section, caps]}>
              {title('guardianResponse', 'Tanggapan Orang Tua / Wali')}
            </Text>
            {/* Dibiarkan kosong bila belum ada tanggapan, supaya dapat ditulis tangan pada rapor cetak. */}
            <View style={styles.responseBox}>
              {view.responseBox.items.map((r) => (
                <View key={`${r.guardianName}-${r.text}`} style={{ marginBottom: 3 }}>
                  <Text style={styles.responseName}>{r.guardianName}</Text>
                  <Text>{r.text}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </>
    ),
    signatures: (
      <PdfSignatures
        signers={layout.signatures}
        defaults={{ parent: labels.parent, homeroom: labels.homeroom, principal: labels.principal }}
        people={{ homeroom: doc.homeroomTeacher, principal: doc.principal }}
        place={place}
      />
    ),
  };

  return (
    <Page {...pageProps(layout)}>
      {doc.status === 'draft' ? (
        <Text style={[styles.watermark, { right: layout.marginMm * (72 / 25.4) }]} fixed>
          DRAF
        </Text>
      ) : null}
      <PdfKop kop={layout.kop} src={kopSrc} extra={kopExtra} />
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
              blocks[b.key as ReportBlockKey]
            )}
          </Fragment>
        ))}
    </Page>
  );
}

/** Satu PDF berisi rapor satu atau banyak siswa, urutan halaman sesuai `docs`. */
export function ReportCardDocument({
  docs,
  labels,
  display,
  layout,
  kop,
}: {
  docs: ReportCardDoc[];
  labels?: SignLabels;
  display?: ReportDisplayOptions;
  layout?: ReportLayout;
  kop?: KopSource;
}) {
  const first = docs[0];
  const l = { ...DEFAULT_SIGN_LABELS, ...labels };
  const title =
    first && docs.length === 1 ? l.docTitleStudent.replace('{name}', first.student.name) : l.docTitle;
  return (
    <Document title={title} author="Edusync">
      {docs.map((d) => (
        <ReportCardPage
          key={d.student.id}
          doc={d}
          labels={labels}
          display={display}
          layout={layout}
          kop={kop}
        />
      ))}
    </Document>
  );
}
