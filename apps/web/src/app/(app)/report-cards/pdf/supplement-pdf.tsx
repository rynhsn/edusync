import type { ReportLayout } from '@edusync/contracts';
import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';
import type { paths } from '@/lib/api-types';
import { formatIdDate } from './format';
import { type KopSource, pageProps } from './layout-pdf';

/** Bentuk GET /v1/report-cards/supplement. */
export type SupplementData =
  paths['/v1/report-cards/supplement']['get']['responses']['200']['content']['application/json'];
type Student = SupplementData['students'][number];

const INK = '#111111';
const DOTS = '.................................';

/** Nama jenjang lengkap untuk sampul; kunci tak dikenal memakai nama jenjang apa adanya. */
const LEVEL_TITLE: Record<string, string> = {
  sd: 'SEKOLAH DASAR (SD)',
  smp: 'SEKOLAH MENENGAH PERTAMA (SMP)',
  sma: 'SEKOLAH MENENGAH ATAS (SMA)',
  smk: 'SEKOLAH MENENGAH KEJURUAN (SMK)',
  mi: 'MADRASAH IBTIDAIYAH (MI)',
  mts: 'MADRASAH TSANAWIYAH (MTs)',
  ma: 'MADRASAH ALIYAH (MA)',
  mak: 'MADRASAH ALIYAH KEJURUAN (MAK)',
};
const MINISTRY = {
  kemendikdasmen: 'KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH\nREPUBLIK INDONESIA',
  kemenag: 'KEMENTERIAN AGAMA\nREPUBLIK INDONESIA',
} as const;
const REASON: Record<string, string> = {
  parent_relocation: 'Orang tua pindah tugas atau tempat tinggal',
  school_choice: 'Memilih sekolah lain',
  dropped: 'Putus sekolah',
};

const s = StyleSheet.create({
  cover: { flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 30 },
  coverLogo: { width: 90, height: 90, objectFit: 'contain' },
  schoolLogo: { width: 150, height: 150, objectFit: 'contain' },
  coverTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
  boxLabel: { fontSize: 14, textAlign: 'center', marginBottom: 4 },
  box: {
    borderWidth: 1,
    borderColor: INK,
    paddingVertical: 8,
    width: 320,
    textAlign: 'center',
    fontSize: 15,
  },
  ministry: { fontSize: 15, fontWeight: 'bold', textAlign: 'center', lineHeight: 1.4 },
  heading: { fontSize: 13, fontWeight: 'bold', textAlign: 'center', marginBottom: 18 },
  row: { flexDirection: 'row', marginBottom: 7 },
  no: { width: 22 },
  label: { width: 190 },
  colon: { width: 12 },
  value: { flex: 1 },
  sub: { width: 190, paddingLeft: 12 },
  signBlock: { flexDirection: 'row', marginTop: 16 },
  photo: {
    width: 85,
    height: 113,
    borderWidth: 1,
    borderColor: INK,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sign: { flex: 1, paddingLeft: 60 },
  signName: { fontWeight: 'bold', textDecoration: 'underline', marginTop: 56 },
  cell: { borderRightWidth: 1, borderBottomWidth: 1, borderColor: INK, padding: 5 },
  table: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: INK },
  th: { fontWeight: 'bold', textAlign: 'center' },
});

/** Judul kolom tanpa pemenggalan kata (react-pdf memenggal otomatis). */
const noHyphen = (w: string) => [w];

const text = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === '' ? '-' : String(v);
const date = (v: string | null | undefined) => (v ? formatIdDate(v) : '-');

function Row({ no, label, value, sub }: { no?: string; label: string; value?: ReactNode; sub?: boolean }) {
  return (
    <View style={s.row} wrap={false}>
      <Text style={s.no}>{no ?? ''}</Text>
      <Text style={sub ? s.sub : s.label}>{label}</Text>
      <Text style={s.colon}>{value === undefined ? '' : ':'}</Text>
      <Text style={s.value} hyphenationCallback={noHyphen}>
        {value ?? ''}
      </Text>
    </View>
  );
}

function Cover({
  data,
  student,
  kop,
  title,
}: {
  data: SupplementData;
  student: Student;
  kop: KopSource;
  title: string;
}) {
  const second = kop.schoolKop.secondLogo;
  const authority = data.school.authority;
  return (
    <View style={s.cover}>
      {second ? <Image src={second} style={s.coverLogo} /> : <View style={s.coverLogo} />}
      <Text style={s.coverTitle}>{title}</Text>
      {kop.logo ? <Image src={kop.logo} style={s.schoolLogo} /> : <View style={s.schoolLogo} />}
      <View style={{ alignItems: 'center' }}>
        <Text style={s.boxLabel}>Nama Peserta Didik</Text>
        <Text style={s.box}>{student.name.toUpperCase()}</Text>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text style={s.boxLabel}>NISN / NIS</Text>
        <Text style={s.box}>
          {text(student.nisn)} / {text(student.nis)}
        </Text>
      </View>
      <Text style={s.ministry}>{authority ? MINISTRY[authority] : ''}</Text>
    </View>
  );
}

function SchoolPage({ data, title }: { data: SupplementData; title: string }) {
  const sc = data.school;
  return (
    <View>
      <Text style={s.heading}>{title}</Text>
      <Row label="Nama Sekolah" value={sc.name} />
      <Row label="NPSN" value={text(sc.npsn)} />
      <Row label="NIS/NSS/NDS" value="-" />
      <Row label="Alamat Sekolah" value={text(sc.street)} />
      <Row label="Kode Pos" value={text(sc.postalCode)} sub />
      <Row label="Telepon" value={text(sc.phone)} sub />
      <Row label="Kelurahan / Desa" value={text(sc.village)} />
      <Row label="Kecamatan" value={text(sc.district)} />
      <Row label="Kota/Kabupaten" value={text(sc.city)} />
      <Row label="Provinsi" value={text(sc.province)} />
      <Row label="Website" value={text(sc.website)} />
      <Row label="E-mail" value={text(sc.email)} />
    </View>
  );
}

function StudentPage({
  data,
  student: st,
  printDate,
}: {
  data: SupplementData;
  student: Student;
  printDate: string;
}) {
  const parent = st.father ?? st.mother;
  return (
    <View>
      <Text style={s.heading}>IDENTITAS PESERTA DIDIK</Text>
      <Row no="1." label="Nama Lengkap Peserta Didik" value={st.name} />
      <Row no="2." label="Nomor Induk/NISN" value={`${text(st.nis)} / ${text(st.nisn)}`} />
      <Row no="3." label="Tempat, Tanggal Lahir" value={`${text(st.birthPlace)}, ${date(st.birthDate)}`} />
      <Row no="4." label="Jenis Kelamin" value={st.gender === 'L' ? 'Laki-laki' : 'Perempuan'} />
      <Row no="5." label="Agama" value={text(st.religion)} />
      <Row no="6." label="Status dalam Keluarga" value={text(st.familyStatus)} />
      <Row no="7." label="Anak ke" value={text(st.childOrder)} />
      <Row no="8." label="Alamat Peserta Didik" value={text(st.address)} />
      <Row no="9." label="Nomor Telepon Rumah" value={text(st.phone)} />
      <Row no="10." label="Sekolah Asal" value={text(st.previousSchool)} />
      <Row no="11." label="Diterima di sekolah ini" />
      <Row label="Di kelas" value={text(st.admittedClass)} sub />
      <Row label="Pada tanggal" value={date(st.admittedOn)} sub />
      <Row no="12." label="Nama Orang Tua" />
      <Row label="a. Ayah" value={text(st.father?.name)} sub />
      <Row label="b. Ibu" value={text(st.mother?.name)} sub />
      <Row no="13." label="Alamat Orang Tua" value={text(parent?.address)} />
      <Row label="Nomor Telepon Rumah" value={text(parent?.phone)} sub />
      <Row no="14." label="Pekerjaan Orang Tua" />
      <Row label="a. Ayah" value={text(st.father?.occupation)} sub />
      <Row label="b. Ibu" value={text(st.mother?.occupation)} sub />
      <Row no="15." label="Nama Wali Peserta Didik" value={text(st.guardian?.name)} />
      <Row no="16." label="Alamat Wali Peserta Didik" value={text(st.guardian?.address)} />
      <Row label="Nomor Telepon Rumah" value={text(st.guardian?.phone)} sub />
      <Row no="17." label="Pekerjaan Wali Peserta Didik" value={text(st.guardian?.occupation)} />
      <View style={s.signBlock} wrap={false}>
        <View style={{ width: 120, alignItems: 'flex-end' }}>
          <View style={s.photo}>
            <Text>Pas foto</Text>
            <Text>3 x 4</Text>
          </View>
        </View>
        <View style={s.sign}>
          <Text>
            {text(data.place)}, {formatIdDate(printDate)}
          </Text>
          <Text>Kepala Sekolah,</Text>
          <Text style={s.signName}>{data.principal?.name ?? DOTS}</Text>
          <Text>NIP. {data.principal?.nip ?? ''}</Text>
        </View>
      </View>
    </View>
  );
}

const SIGN_CELL = (
  <View>
    <Text>.........................., ............</Text>
    <Text>Kepala Sekolah,</Text>
    <Text style={{ marginTop: 34 }}>{DOTS}</Text>
    <Text>NIP.</Text>
    <Text style={{ marginTop: 8 }}>Orang Tua/Wali,</Text>
    <Text style={{ marginTop: 34 }}>{DOTS}</Text>
  </View>
);

function OutPage({ student: st }: { student: Student }) {
  const outs = st.transfers.filter((t) => t.direction === 'out');
  const rows = [...outs, ...Array.from({ length: Math.max(0, 3 - outs.length) }, () => null)];
  const w = ['16%', '18%', '30%', '36%'];
  return (
    <View>
      <Text style={s.heading}>KETERANGAN PINDAH SEKOLAH</Text>
      <Text style={{ marginBottom: 8 }}>Nama Peserta Didik: {st.name}</Text>
      <View style={s.table}>
        <View style={{ flexDirection: 'row' }}>
          <Text style={[s.cell, s.th, { width: '100%' }]}>KELUAR</Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {[
            'Tanggal',
            'Kelas yang ditinggalkan',
            'Sebab-sebab Keluar atau Atas Permintaan (Tertulis)',
            'Tanda Tangan Kepala Sekolah, Stempel Sekolah, dan Tanda Tangan Orang Tua/Wali',
          ].map((h, i) => (
            <Text key={h} style={[s.cell, s.th, { width: w[i] }]} hyphenationCallback={noHyphen}>
              {h}
            </Text>
          ))}
        </View>
        {rows.map((t, i) => (
          <View key={t ? `${t.effectiveOn}-${i}` : i} style={{ flexDirection: 'row' }} wrap={false}>
            <Text style={[s.cell, { width: w[0] }]}>{t ? formatIdDate(t.effectiveOn) : ''}</Text>
            <Text style={[s.cell, { width: w[1] }]}>{t?.className ?? ''}</Text>
            <Text style={[s.cell, { width: w[2] }]}>
              {t ? [REASON[t.reason], t.reasonNote].filter(Boolean).join('. ') : ''}
            </Text>
            <View style={[s.cell, { width: w[3] }]}>{SIGN_CELL}</View>
          </View>
        ))}
      </View>
    </View>
  );
}

function InPage({ student: st }: { student: Student }) {
  const ins = st.transfers.filter((t) => t.direction === 'in');
  const rows = [...ins, ...Array.from({ length: Math.max(0, 3 - ins.length) }, () => null)];
  return (
    <View>
      <Text style={s.heading}>KETERANGAN PINDAH SEKOLAH</Text>
      <Text style={{ marginBottom: 8 }}>Nama Peserta Didik: {st.name}</Text>
      <View style={s.table}>
        <View style={{ flexDirection: 'row' }}>
          <Text style={[s.cell, s.th, { width: '8%' }]}>NO</Text>
          <Text style={[s.cell, s.th, { width: '92%' }]}>MASUK</Text>
        </View>
        {rows.map((t, i) => {
          const items: [string, string][] = [
            ['1. Nama Siswa', t ? st.name : ''],
            ['2. Nomor Induk', t ? text(st.nis) : ''],
            ['3. Nama Sekolah', t?.counterpartSchoolName ?? ''],
            ['4. Masuk di Sekolah ini:', ''],
            ['a. Tanggal', t ? formatIdDate(t.effectiveOn) : ''],
            ['b. Di Kelas', t?.className ?? ''],
            ['5. Tahun Ajaran', ''],
          ];
          return (
            <View key={t ? `${t.effectiveOn}-${i}` : i} style={{ flexDirection: 'row' }} wrap={false}>
              <Text style={[s.cell, { width: '8%', textAlign: 'center' }]}>{i + 1}.</Text>
              <View style={[s.cell, { width: '52%' }]}>
                {items.map(([l, v]) => (
                  <View key={l} style={{ flexDirection: 'row', marginBottom: 3 }}>
                    <Text style={{ width: 130, paddingLeft: /^[ab]\./.test(l) ? 12 : 0 }}>{l}</Text>
                    <Text style={{ flex: 1 }}>{l.endsWith(':') ? '' : `: ${v}`}</Text>
                  </View>
                ))}
              </View>
              <View style={[s.cell, { width: '40%' }]}>
                <Text>.........................., ............</Text>
                <Text>Kepala Sekolah,</Text>
                <Text style={{ marginTop: 40 }}>{DOTS}</Text>
                <Text>NIP.</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Pelengkap Rapor: sampul, identitas sekolah, identitas peserta didik, keterangan pindah keluar dan masuk; lima halaman per murid.
 * Kertas, margin, dan huruf mengikuti tata letak rapor sekolah. `printDate` = tanggal tanda tangan identitas peserta didik.
 */
export function SupplementDocument({
  data,
  kop,
  layout,
  printDate,
}: {
  data: SupplementData;
  kop: KopSource;
  layout: ReportLayout;
  printDate: string;
}) {
  const page = pageProps({ ...layout, fontSizePt: Math.max(layout.fontSizePt, 10) });
  const key = data.school.levelKey;
  const title = (key && LEVEL_TITLE[key]) || (data.school.levelName ?? '').toUpperCase();
  return (
    <Document title="Pelengkap Rapor" author="Edusync">
      {data.students.flatMap((st) => [
        <Page key={`${st.id}-c`} {...page}>
          <Cover data={data} student={st} kop={kop} title={title} />
        </Page>,
        <Page key={`${st.id}-s`} {...page}>
          <SchoolPage data={data} title={title} />
        </Page>,
        <Page key={`${st.id}-i`} {...page}>
          <StudentPage data={data} student={st} printDate={printDate} />
        </Page>,
        <Page key={`${st.id}-o`} {...page}>
          <OutPage student={st} />
        </Page>,
        <Page key={`${st.id}-m`} {...page}>
          <InPage student={st} />
        </Page>,
      ])}
    </Document>
  );
}
