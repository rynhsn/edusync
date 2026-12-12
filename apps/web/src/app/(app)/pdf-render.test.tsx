// @vitest-environment node
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildYearPlanner, DEFAULT_DOCUMENT_KOP, DEFAULT_SCHOOL_KOP } from '@edusync/contracts';
import { renderToBuffer } from '@react-pdf/renderer';
import QRCode from 'qrcode';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 60_000 });

import type { GraduationStudent, PrintMeta, SklLabels } from '@/lib/graduation';
import type { KopSource } from '@/lib/kop';
import { ReportPdf } from './attendance/report-pdf';
import { CalendarPdf } from './calendar/year/calendar-pdf';
import { ReceiptDocument } from './finance/pdf/receipt-pdf';
import type { ArrearsRow, ReceiptDoc } from './finance/pdf/types';
import { ArrearsPdf } from './finance/reports/arrears-pdf';
import { LetterDocument } from './letters/pdf/letter-pdf';
import type { LetterPdfDoc } from './letters/pdf/types';
import { CertificateDocument } from './pkl/pdf/certificate-pdf';
import type { CertificateDoc } from './pkl/pdf/types';
import { SklDocument } from './promotion/graduation/pdf/skl-pdf';
import { ReportCardDocument } from './report-cards/pdf/report-card-pdf';
import type { ReportCardDoc } from './report-cards/pdf/types';
import { FlowDocsPdf, PlanPdf } from './teaching-plan/pdf/teaching-docs-pdf';

/** Isi PDF_OUT dengan folder untuk menyimpan hasil render (pratinjau visual). */
const OUT = process.env.PDF_OUT;

const LONG_NAME = 'Muhammad Raden Alif Naufal Pradipta Wicaksono Kusumawardhana bin Abdurrahman Al-Ghifari';
const SCHOOL = 'SMP Islam Terpadu Miftahul Huda Nusantara Bandung Barat';
const ADDRESS = 'Jl. Raya Lembang No. 123, Kec. Parongpong, Kab. Bandung Barat, Jawa Barat 40559';

/** Hitung halaman dari objek /Type /Page (bukan /Pages). */
function pageCount(buf: Buffer): number {
  return (buf.toString('latin1').match(/\/Type \/Page\b(?!s)/g) ?? []).length;
}

async function render(name: string, el: ReactElement): Promise<Buffer> {
  const buf = await renderToBuffer(el as never);
  if (OUT) {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(join(OUT, `${name}.pdf`), buf);
  }
  expect(buf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  expect(buf.length).toBeGreaterThan(1000);
  expect(buf.length).toBeLessThan(2_000_000);
  return buf;
}

const PNG_PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const receiptForKop: ReceiptDoc = {
  id: 'p2',
  receiptNo: 'KW/2026/10/0002',
  paidAt: '2026-10-30T03:15:00.000Z',
  method: 'cash',
  methodLabel: 'Tunai',
  total: 500_000,
  note: null,
  voided: false,
  voidReason: null,
  cashierName: 'Siti Aisyah, S.Pd.',
  school: { name: SCHOOL, address: ADDRESS },
  student: { id: 's1', name: LONG_NAME, nis: '2026001', className: 'VII-A' },
  items: [{ invoiceId: 'i1', title: 'SPP Oktober 2026', amount: 500_000 }],
};

describe('PDF kwitansi', () => {
  const base: ReceiptDoc = {
    id: 'p1',
    receiptNo: 'KW/2026/10/0001',
    paidAt: '2026-10-30T03:15:00.000Z',
    method: 'transfer',
    methodLabel: 'Transfer Bank BSI',
    total: 1_250_000,
    note: 'Pembayaran SPP Oktober dan uang kegiatan',
    voided: false,
    voidReason: null,
    cashierName: 'Siti Aisyah, S.Pd.',
    school: { name: SCHOOL, address: ADDRESS },
    student: { id: 's1', name: LONG_NAME, nis: '2026001', className: 'VII-A Unggulan Tahfidz' },
    items: [
      { invoiceId: 'i1', title: 'SPP Oktober 2026', amount: 1_000_000 },
      { invoiceId: 'i2', title: 'Uang kegiatan & seragam (Pramuka)', amount: 250_000 },
    ],
  };

  it('merender kwitansi normal satu halaman', async () => {
    expect(pageCount(await render('kwitansi-normal', <ReceiptDocument receipt={base} />))).toBe(1);
  });

  it('merender kwitansi batal dan data kosong tanpa galat', async () => {
    const empty: ReceiptDoc = {
      ...base,
      voided: true,
      voidReason: 'Salah input nominal, diganti kwitansi KW/2026/10/0002',
      methodLabel: undefined,
      note: null,
      cashierName: null,
      total: 0,
      school: { name: 'S', address: null },
      student: { id: 's', name: 'A', nis: null, className: null },
      items: [],
    };
    expect(pageCount(await render('kwitansi-kosong-batal', <ReceiptDocument receipt={empty} />))).toBe(1);
  });

  it('merender kwitansi dengan 60 butir tagihan lebih dari satu halaman', async () => {
    const items = Array.from({ length: 60 }, (_, i) => ({
      invoiceId: `i${i}`,
      title: `Tagihan bulanan ke-${i + 1} (SPP, komite, dan ekstrakurikuler)`,
      amount: 150_000 + i,
    }));
    const buf = await render(
      'kwitansi-banyak',
      <ReceiptDocument receipt={{ ...base, items, total: items.reduce((a, b) => a + b.amount, 0) }} />,
    );
    expect(pageCount(buf)).toBeGreaterThanOrEqual(2);
  });
});

describe('PDF laporan tunggakan', () => {
  const mk = (n: number): ArrearsRow[] =>
    Array.from({ length: n }, (_, i) => ({
      studentId: `s${i}`,
      name: i % 7 === 0 ? LONG_NAME : `Siswa Contoh ${i + 1}`,
      nis: i % 5 === 0 ? null : `2026${String(i).padStart(3, '0')}`,
      className: i % 3 === 0 ? 'XII Teknik Komputer dan Jaringan 2' : 'VII-A',
      openInvoices: (i % 4) + 1,
      outstanding: 1_000_000 * ((i % 4) + 1),
      overdueOutstanding: i % 2 ? 500_000 : 0,
      oldestDue: i % 6 === 0 ? null : '2026-08-10',
    }));
  const totals = (rows: ArrearsRow[]) => ({
    students: rows.length,
    openInvoices: rows.reduce((a, r) => a + r.openInvoices, 0),
    outstanding: rows.reduce((a, r) => a + r.outstanding, 0),
    overdueOutstanding: rows.reduce((a, r) => a + r.overdueOutstanding, 0),
  });
  const props = (rows: ArrearsRow[]) => ({
    schoolName: SCHOOL,
    scope: 'Tahun ajaran 2026/2027 · Semua kelas',
    asOf: '2026-10-30',
    generated: 'Dibuat 30 Oktober 2026',
    rows,
    totals: totals(rows),
  });

  it('merender laporan kosong satu halaman', async () => {
    expect(pageCount(await render('tunggakan-kosong', <ArrearsPdf {...props([])} />))).toBe(1);
  });

  it('merender 120 baris menjadi beberapa halaman', async () => {
    const buf = await render('tunggakan-banyak', <ArrearsPdf {...props(mk(120))} />);
    expect(pageCount(buf)).toBeGreaterThanOrEqual(3);
  });
});

describe('PDF surat bertanda tangan', () => {
  const base = async (text: string, extra: Partial<LetterPdfDoc> = {}): Promise<LetterPdfDoc> => ({
    schoolName: SCHOOL,
    address: ADDRESS,
    number: '045/SMPIT-MH/X/2026',
    text,
    dateText: '30 Oktober 2026',
    dateIso: '2026-10-30',
    signer: {
      name: 'Drs. H. Ahmad Fauzi, M.Pd.',
      title: 'Kepala Sekolah',
      nip: '196501011990031004',
      signatureData: null,
    },
    qrDataUrl: await QRCode.toDataURL('https://edusync.test/verify/abc', { margin: 1, width: 360 }),
    verifyUrl: 'https://smpit-miftahul-huda.edusync.test/verifikasi/0123456789abcdef0123456789abcdef',
    subject: 'Surat Keterangan Aktif Belajar',
    ...extra,
  });

  it('merender surat pendek satu halaman dengan tanda tangan gambar', async () => {
    const doc = await base(
      'SURAT KETERANGAN\nNomor: 045/SMPIT-MH/X/2026\n\nYang bertanda tangan di bawah ini menerangkan bahwa Muhammad Hafizh, kelas VII-A, adalah siswa aktif.\n\n30 Oktober 2026\nKepala Sekolah\n\nDrs. H. Ahmad Fauzi, M.Pd.',
      {
        signer: {
          name: 'Drs. H. Ahmad Fauzi, M.Pd.',
          title: 'Kepala Sekolah',
          nip: null,
          signatureData: PNG_PIXEL,
        },
      },
    );
    expect(pageCount(await render('surat-pendek', <LetterDocument doc={doc} />))).toBe(1);
  });

  it('merender surat kosong tanpa alamat', async () => {
    const doc = await base('', { address: null });
    expect(pageCount(await render('surat-kosong', <LetterDocument doc={doc} />))).toBe(1);
  });

  it('merender surat panjang lebih dari satu halaman', async () => {
    const para =
      'Dengan hormat, kami sampaikan bahwa kegiatan belajar mengajar semester ganjil berlangsung sesuai kalender akademik; mohon kerja sama Bapak/Ibu wali murid dalam pendampingan belajar di rumah, termasuk kehadiran pada pertemuan wali murid.';
    const doc = await base(`SURAT EDARAN\n\n${Array.from({ length: 40 }, () => para).join('\n\n')}`);
    expect(pageCount(await render('surat-panjang', <LetterDocument doc={doc} />))).toBeGreaterThanOrEqual(2);
  });
});

describe('PDF sertifikat PKL', () => {
  const base: CertificateDoc = {
    schoolName: SCHOOL,
    studentName: LONG_NAME,
    className: 'XII Teknik Komputer dan Jaringan 2',
    partnerName: 'PT Telekomunikasi Indonesia (Persero) Tbk Witel Jawa Barat Selatan',
    periodName: 'PKL Semester Ganjil 2026/2027',
    startsOn: '2026-07-20',
    endsOn: '2026-11-20',
    finalScore: 88.5,
    predicate: 'B',
    aspects: [
      { name: 'Disiplin dan tanggung jawab', weight: 30, value: 90 },
      { name: 'Kompetensi teknis', weight: 40, value: 85.5 },
      { name: 'Komunikasi dan kerja sama tim', weight: 30, value: null },
    ],
    place: 'Bandung Barat',
    dateIso: '2026-11-25',
    principalName: 'Drs. H. Ahmad Fauzi, M.Pd.',
    industrySupervisorName: 'Ir. Budi Santoso',
  };

  it('merender sertifikat lengkap satu halaman', async () => {
    expect(pageCount(await render('sertifikat-lengkap', <CertificateDocument doc={base} />))).toBe(1);
  });

  it('sertifikat bernomor (5.3) tetap satu halaman', async () => {
    const doc = { ...base, certificateNo: 'PKL/001/SMK-UJI/2026' };
    expect(pageCount(await render('sertifikat-bernomor', <CertificateDocument doc={doc} />))).toBe(1);
  });

  it('merender sertifikat tanpa aspek, kota, kelas, dan pembimbing', async () => {
    const doc = {
      ...base,
      aspects: [],
      place: '',
      className: null,
      industrySupervisorName: null,
      predicate: 'D' as const,
      finalScore: 0,
    };
    expect(pageCount(await render('sertifikat-kosong', <CertificateDocument doc={doc} />))).toBe(1);
  });

  it('templat sekolah: teks sendiri, bagian disembunyikan, 3 slot tanda tangan kosong', async () => {
    const template = {
      title: 'PIAGAM',
      subtitle: null,
      intro: 'Dengan bangga diberikan kepada',
      body: '{{nama_murid}} telah magang di {{mitra}} ({{periode}}) dengan nilai {{nilai_akhir}} ({{kata_predikat}}).',
      sections: { aspects: false, className: false },
      signatures: [
        { label: 'Wali Kelas', name: '', note: '', placeDate: false },
        {
          label: 'Pembimbing Industri',
          name: '{{pembimbing_industri}}',
          note: '{{mitra}}',
          placeDate: false,
        },
        {
          label: 'Kepala Sekolah',
          name: '{{kepala_sekolah}}',
          note: 'NIP {{nip_kepala_sekolah}}',
          placeDate: true,
        },
      ],
    };
    const doc = { ...base, principalNip: '196501011990031002' };
    expect(
      pageCount(await render('sertifikat-templat', <CertificateDocument doc={doc} template={template} />)),
    ).toBe(1);
    // Tanpa slot sama sekali tetap sah (dokumen tanpa kolom tanda tangan).
    await render(
      'sertifikat-tanpa-ttd',
      <CertificateDocument doc={base} template={{ ...template, signatures: [] }} />,
    );
  });

  it('merender sertifikat dengan 25 aspek penilaian', async () => {
    const aspects = Array.from({ length: 25 }, (_, i) => ({
      name: `Aspek penilaian nomor ${i + 1}`,
      weight: 4,
      value: 80 + (i % 10),
    }));
    await render('sertifikat-banyak-aspek', <CertificateDocument doc={{ ...base, aspects }} />);
  });
});

describe('PDF SKL', () => {
  const labels: SklLabels = {
    title: 'SURAT KETERANGAN LULUS',
    number: 'Nomor',
    intro: 'Yang bertanda tangan di bawah ini, Kepala sekolah, menerangkan bahwa:',
    name: 'Nama',
    nis: 'NIS',
    nisn: 'NISN',
    className: 'Kelas',
    year: 'Tahun ajaran',
    statement: 'dinyatakan LULUS berdasarkan hasil penetapan kelulusan oleh satuan pendidikan.',
    criteria: 'Kriteria kelulusan',
    principal: 'Kepala sekolah',
    nip: 'NIP',
    npsn: 'NPSN',
    draftNote: 'DRAF',
    numberMissing: 'belum ada nomor',
    signPlace: 'Bandung, 2 Mei 2027',
    placeText: 'Bandung',
    dateText: '2 Mei 2027',
    results: { graduated: 'Lulus', not_graduated: 'Tidak lulus', deferred: 'Ditunda' },
  };
  const meta: PrintMeta = {
    school: {
      name: SCHOOL,
      npsn: '12345678',
      address: ADDRESS,
      city: 'Bandung Barat',
      principal: { name: 'Drs. H. Ahmad Fauzi, M.Pd.', nip: '196501011990031002' },
    },
    yearName: '2026/2027',
    locale: 'id',
    graduatedOnText: '2 Mei 2027',
    printedOnText: 'Dicetak 2 Mei 2027',
  };
  const student = {
    name: LONG_NAME,
    nis: '2023001',
    nisn: '0081234567',
    className: 'IX A',
    decision: { status: 'final', result: 'graduated', sklNumber: '001/SKL/2027', graduatedOn: '2027-05-02' },
    transcript: {
      average: 86.5,
      policy: { criteriaText: 'Rata-rata minimal 75.\nTidak ada nilai di bawah 60.' },
    },
  } as unknown as GraduationStudent;
  const empty = { title: null, subtitle: null, intro: null, body: null, sections: {}, signatures: null };

  it('kop sekolah dan kop sendiri: SKL tetap satu halaman', async () => {
    const kop: KopSource = {
      name: SCHOOL,
      address: ADDRESS,
      phone: '022-1234567',
      fax: null,
      email: 'tu@contoh.sch.id',
      website: null,
      logo: PNG_PIXEL,
      schoolKop: { ...DEFAULT_SCHOOL_KOP, preLines: ['YAYASAN PENDIDIKAN CONTOH'], uppercaseName: true },
    };
    expect(
      pageCount(
        await render(
          'skl-kop-sekolah',
          <SklDocument student={student} labels={labels} meta={meta} kop={kop} />,
        ),
      ),
    ).toBe(1);
    const own = {
      ...empty,
      kop: { ...DEFAULT_DOCUMENT_KOP, useSchool: false, uppercase: true, logoPosition: 'top' as const },
    };
    expect(
      pageCount(
        await render(
          'skl-kop-sendiri',
          <SklDocument student={student} labels={labels} meta={meta} template={own} kop={kop} />,
        ),
      ),
    ).toBe(1);
    expect(
      pageCount(await render('kwitansi-kop', <ReceiptDocument receipt={receiptForKop} kop={kop} />)),
    ).toBe(1);
  });

  it('bawaan: SKL satu halaman', async () => {
    expect(
      pageCount(await render('skl-bawaan', <SklDocument student={student} labels={labels} meta={meta} />)),
    ).toBe(1);
    const draft = {
      ...student,
      decision: { ...student.decision, status: 'draft', sklNumber: null },
    } as unknown as GraduationStudent;
    expect(
      pageCount(
        await render(
          'skl-draf',
          <SklDocument student={draft} labels={labels} meta={meta} template={empty} />,
        ),
      ),
    ).toBe(1);
  });

  it('templat sekolah: teks sendiri, bagian disembunyikan, slot kosong', async () => {
    const template = {
      ...empty,
      title: 'SKL KHUSUS',
      intro: 'Menerangkan {{nama_murid}} (NISN {{nisn}}).',
      body: 'Dinyatakan {{status_lulus}} dengan rata-rata {{nilai_rata}}.',
      sections: { letterhead: false, identity: false, criteria: false, number: false },
      signatures: [
        { label: 'Wali Kelas', name: '', note: '', placeDate: false },
        {
          label: 'Kepala Sekolah',
          name: '{{kepala_sekolah}}',
          note: 'NIP {{nip_kepala_sekolah}}',
          placeDate: true,
        },
      ],
    };
    expect(
      pageCount(
        await render(
          'skl-templat',
          <SklDocument student={student} labels={labels} meta={meta} template={template} />,
        ),
      ),
    ).toBe(1);
    await render(
      'skl-tanpa-ttd',
      <SklDocument
        student={student}
        labels={labels}
        meta={meta}
        template={{ ...template, signatures: [] }}
      />,
    );
  });
});

describe('PDF rapor', () => {
  const subj = (i: number, below = false) => ({
    subjectId: `m${i}`,
    name: i % 4 === 0 ? 'Pendidikan Agama Islam dan Budi Pekerti' : `Mata Pelajaran ${i + 1}`,
    kkm: 75,
    final: below ? 60 : 80 + (i % 15),
    predicate: (below ? 'D' : 'B') as 'D' | 'B',
    description:
      'Ananda menunjukkan penguasaan yang baik dalam memahami materi, namun perlu meningkatkan ketelitian dalam menyelesaikan soal bertipe analisis.',
    belowKkm: below,
  });
  const base: ReportCardDoc = {
    status: 'final',
    school: { name: SCHOOL, address: ADDRESS, city: 'Bandung Barat' },
    semester: { id: 'sm1', name: 'Ganjil', academicYear: '2026/2027' },
    student: { id: 's1', name: LONG_NAME, nis: '2026001', nisn: '0123456789', className: 'VII-A', level: 7 },
    subjects: Array.from({ length: 12 }, (_, i) => subj(i, i === 3)),
    extracurriculars: [
      { name: 'Pramuka', predicate: 'A', note: 'Aktif dan disiplin' },
      { name: "Tahfidz Al-Qur'an", predicate: null, note: null },
    ],
    attendance: { sick: 2, excused: 1, absent: 0 },
    homeroomNote: 'Pertahankan prestasi dan tingkatkan kedisiplinan. Ananda sangat aktif di kelas.',
    homeroomTeacher: { name: 'Hj. Nurul Hidayati, S.Pd.', nip: '198001012005012001' },
    principal: { name: 'Drs. H. Ahmad Fauzi, M.Pd.', nip: null },
    rank: { position: 3, of: 32 },
    generatedAt: '2026-12-18T02:00:00.000Z',
  };

  it('merender rapor dengan KKM dan nilai desimal per mapel', async () => {
    const decimal = (i: number) => ({
      ...subj(i),
      kkm: 72.5,
      final: i % 2 === 0 ? 72.5 : 72.25,
      belowKkm: i % 2 !== 0,
    });
    const doc: ReportCardDoc = { ...base, subjects: Array.from({ length: 4 }, (_, i) => decimal(i)) };
    const buf = await render('rapor-kkm-desimal', <ReportCardDocument docs={[doc]} />);
    expect(pageCount(buf)).toBeGreaterThanOrEqual(1);
  });

  it('merender rapor final satu siswa', async () => {
    const buf = await render('rapor-final', <ReportCardDocument docs={[base]} />);
    expect(pageCount(buf)).toBeGreaterThanOrEqual(1);
  });

  it('merender rapor draf dengan data kosong', async () => {
    const empty: ReportCardDoc = {
      ...base,
      status: 'draft',
      subjects: [],
      extracurriculars: [],
      homeroomNote: null,
      homeroomTeacher: null,
      principal: null,
      rank: null,
      school: { name: 'S', address: null, city: null },
      student: { id: 's', name: 'A', nis: null, nisn: null, className: '-', level: null },
    };
    expect(pageCount(await render('rapor-kosong-draf', <ReportCardDocument docs={[empty]} />))).toBe(1);
  });

  it('merender rapor dengan 40 mapel lebih dari satu halaman', async () => {
    const doc = { ...base, subjects: Array.from({ length: 40 }, (_, i) => subj(i, i % 9 === 0)) };
    expect(
      pageCount(await render('rapor-banyak-mapel', <ReportCardDocument docs={[doc]} />)),
    ).toBeGreaterThanOrEqual(2);
  });

  it('menggabungkan tiga rapor menjadi sedikitnya tiga halaman', async () => {
    const docs = [1, 2, 3].map((n) => ({
      ...base,
      student: { ...base.student, id: `s${n}`, name: `Siswa ${n}` },
    }));
    expect(pageCount(await render('rapor-tiga', <ReportCardDocument docs={docs} />))).toBeGreaterThanOrEqual(
      3,
    );
  });

  it('dokumen v1 tanpa bendera dirender sama dengan sebelum bagian v2 ada', async () => {
    const plain = await render('rapor-v1-polos', <ReportCardDocument docs={[base]} />);
    const withEmptyFlags = await render(
      'rapor-v1-bendera',
      <ReportCardDocument docs={[base]} display={{}} />,
    );
    expect(withEmptyFlags.length).toBe(plain.length);
  });

  it('merender rapor v2: kokurikuler, deskripsi manual, dan kotak tanggapan terisi', async () => {
    const doc: ReportCardDoc = {
      ...base,
      schemaVersion: 2,
      cocurricularNote: 'Aktif dalam kegiatan proyek penguatan profil pelajar dan kerja bakti.',
      subjects: base.subjects.map((s, i) => (i === 0 ? { ...s, descriptionSource: 'manual' as const } : s)),
      guardianResponses: [
        {
          id: 'r1',
          guardianId: 'g1',
          guardianName: 'Ibu Siti',
          text: 'Terima kasih, kami akan mendampingi belajar di rumah.',
          recordedByKind: 'guardian',
          snapshotVersion: 1,
          outdated: false,
          updatedAt: '2026-12-20T02:00:00.000Z',
        },
      ],
    };
    const buf = await render(
      'rapor-v2',
      <ReportCardDocument docs={[doc]} display={{ showCocurricular: true, showGuardianResponse: true }} />,
    );
    expect(pageCount(buf)).toBeGreaterThanOrEqual(1);
    // Bagian tambahan membuat dokumen lebih besar daripada rapor v1 yang sama.
    const v1 = await render('rapor-v1-banding', <ReportCardDocument docs={[base]} />);
    expect(buf.length).toBeGreaterThan(v1.length);
  });

  it('merender bagian kokurikuler terstruktur; murid tanpa penilaian dirender seperti v1', async () => {
    const doc: ReportCardDoc = {
      ...base,
      schemaVersion: 2,
      cocurricular: [
        {
          programId: 'p1',
          title: 'Gaya Hidup Berkelanjutan',
          items: [
            { code: 'a', label: 'Kolaborasi', level: { code: 'SB', label: 'Sangat Baik' } },
            { code: 'b', label: 'Kemandirian', level: null, note: 'Aktif dalam kerja bakti.' },
          ],
        },
      ],
    };
    const withIt = await render('rapor-kokurikuler-terstruktur', <ReportCardDocument docs={[doc]} />);
    const plain = await render('rapor-v1-banding3', <ReportCardDocument docs={[base]} />);
    expect(withIt.length).toBeGreaterThan(plain.length);
  });

  it('merender kotak tanggapan kosong untuk tulisan tangan dan kokurikuler kosong bila bendera menyala', async () => {
    const buf = await render(
      'rapor-v2-kosong',
      <ReportCardDocument docs={[base]} display={{ showCocurricular: true, showGuardianResponse: true }} />,
    );
    const plain = await render('rapor-v1-banding2', <ReportCardDocument docs={[base]} />);
    expect(buf.length).toBeGreaterThan(plain.length);
  });

  it('merender rapor deskriptif tanpa kolom angka, predikat, KKM, dan peringkat', async () => {
    // Dokumen portal mode deskriptif tidak memuat angka sama sekali.
    const descriptive: ReportCardDoc = {
      ...base,
      schemaVersion: 2,
      reportMode: 'descriptive',
      rank: undefined,
      developmentNote: 'Ananda tumbuh percaya diri dan senang bekerja sama dengan teman.',
      subjects: Array.from({ length: 8 }, (_, i) => ({
        subjectId: `d${i}`,
        name: `Mata Pelajaran ${i + 1}`,
        description: 'Ananda sudah mampu mengenal huruf dan membaca kalimat sederhana dengan lancar.',
        descriptionSource: 'manual' as const,
      })),
    };
    const buf = await render('rapor-deskriptif', <ReportCardDocument docs={[descriptive]} />);
    expect(pageCount(buf)).toBeGreaterThanOrEqual(1);
    // Dokumen dengan angka yang sama (mode angka) lebih besar karena ada kolom nilai dan predikat.
    const numeric = await render(
      'rapor-deskriptif-banding',
      <ReportCardDocument docs={[{ ...descriptive, reportMode: undefined }]} />,
    );
    expect(buf.length).not.toBe(numeric.length);
  });

  it('merender rapor deskriptif dengan 40 mapel dan data kosong tanpa galat', async () => {
    const many: ReportCardDoc = {
      ...base,
      reportMode: 'descriptive',
      rank: null,
      subjects: Array.from({ length: 40 }, (_, i) => ({
        subjectId: `m${i}`,
        name: `Mapel ${i + 1}`,
        description: i % 3 === 0 ? null : 'Capaian baik dan terus berkembang.',
      })),
      homeroomNote: null,
      extracurriculars: [],
    };
    expect(
      pageCount(await render('rapor-deskriptif-banyak', <ReportCardDocument docs={[many]} />)),
    ).toBeGreaterThanOrEqual(2);
  });

  it('NSM di kop (4.5): ada hanya bila terisi; judul dokumen mengikuti label bahasa', async () => {
    const title = (s: string) => `(${s})`; // Judul metadata ditulis sebagai string literal.
    const withNsm = await render(
      'rapor-nsm',
      <ReportCardDocument docs={[{ ...base, schemaVersion: 2, schoolNsm: '131132730001' }]} />,
    );
    const plain = await render('rapor-v1-banding4', <ReportCardDocument docs={[base]} />);
    expect(withNsm.length).toBeGreaterThan(plain.length);
    // Judul dokumen (metadata) bawaan Indonesia; label Inggris menggantinya, dokumen satu murid memuat namanya.
    expect(plain.toString('latin1')).toContain(title(`Rapor ${base.student.name}`));
    const en = await render(
      'rapor-en',
      <ReportCardDocument
        docs={[base]}
        labels={{
          parent: 'Parent',
          homeroom: 'Homeroom',
          principal: 'Principal',
          title: 'LEARNING OUTCOMES REPORT',
          docTitle: 'Report card',
          docTitleStudent: 'Report card {name}',
        }}
      />,
    );
    expect(en.toString('latin1')).toContain(title(`Report card ${base.student.name}`));
    expect(en.toString('latin1')).not.toContain(title(`Rapor ${base.student.name}`));
  });

  it('rapor SMK berkelompok (5.2): subjudul kelompok dan identitas keahlian di kop; tanpa keduanya persis v1', async () => {
    const groups = [
      { key: 'religion', label: 'Pendidikan Agama dan Budi Pekerti', section: 'A' },
      { key: 'general', label: 'Kelompok Mata Pelajaran Umum', section: 'A' },
      { key: 'vocational', label: 'Kelompok Kejuruan', section: 'B' },
    ];
    const grouped: ReportCardDoc = {
      ...base,
      schemaVersion: 2,
      expertise: {
        field: 'Teknologi Informasi',
        program: 'Pengembangan Perangkat Lunak dan Gim',
        concentration: 'Rekayasa Perangkat Lunak',
      },
      subjects: base.subjects.map((s, i) => {
        const group = groups[Math.min(Math.floor(i / 4), 2)];
        return group ? { ...s, group } : s;
      }),
    };
    const withGroups = await render('rapor-smk-berkelompok', <ReportCardDocument docs={[grouped]} />);
    const plain = await render('rapor-v1-banding5', <ReportCardDocument docs={[base]} />);
    expect(pageCount(withGroups)).toBeGreaterThanOrEqual(1);
    expect(withGroups.length).toBeGreaterThan(plain.length);
  });

  it('rapor dengan blok PKL (5.4): blok Praktik Kerja Lapangan dirender; mode deskriptif tanpa angka tetap sah', async () => {
    const entry = {
      periodName: 'PKL Semester 5',
      partner: 'PT Maju Jaya',
      startsOn: '2026-09-01',
      endsOn: '2026-12-01',
      presentDays: 70,
      schoolSupervisor: 'Pak Pembimbing',
      industrySupervisor: 'Pak Industri',
      aspects: [
        { name: 'Disiplin', value: 90 },
        { name: 'Laporan', value: null },
      ],
      final: 90,
      predicate: 'A' as const,
      certificateNo: 'PKL/001/SMK/2026',
    };
    const withPkl: ReportCardDoc = {
      ...base,
      schemaVersion: 2,
      internship: [entry, { ...entry, partner: 'CV Karya' }],
    };
    const a = await render('rapor-blok-pkl', <ReportCardDocument docs={[withPkl]} />);
    const plain = await render('rapor-v1-tanpa-pkl', <ReportCardDocument docs={[base]} />);
    expect(pageCount(a)).toBeGreaterThanOrEqual(1);
    expect(a.length).toBeGreaterThan(plain.length);
    const descriptive: ReportCardDoc = { ...withPkl, reportMode: 'descriptive' };
    expect(
      pageCount(await render('rapor-blok-pkl-deskriptif', <ReportCardDocument docs={[descriptive]} />)),
    ).toBeGreaterThanOrEqual(1);
  });

  it('rapor dengan blok UKK (5.6): blok dirender; tanpa kunci ukk rapor v1 tidak berubah', async () => {
    const entry = {
      title: 'UKK TKJ 2026',
      pattern: 'independent' as const,
      concentration: 'Teknik Komputer dan Jaringan',
      attempt: 2,
      finalScore: 88,
      band: { code: 'k', label: 'Kompeten' },
      competent: true,
      certificateNo: 'UKK/001/SMK/2026',
    };
    const withUkk: ReportCardDoc = {
      ...base,
      schemaVersion: 2,
      ukk: [
        entry,
        { ...entry, title: 'UKK Jaringan', band: null, competent: null, statementNo: 'UKK/002/SMK/2026' },
      ],
    };
    const a = await render('rapor-blok-ukk', <ReportCardDocument docs={[withUkk]} />);
    const plain = await render('rapor-v1-tanpa-ukk', <ReportCardDocument docs={[base]} />);
    expect(pageCount(a)).toBeGreaterThanOrEqual(1);
    expect(a.length).toBeGreaterThan(plain.length);
    const descriptive: ReportCardDoc = { ...withUkk, reportMode: 'descriptive' };
    expect(
      pageCount(await render('rapor-blok-ukk-deskriptif', <ReportCardDocument docs={[descriptive]} />)),
    ).toBeGreaterThanOrEqual(1);
  });
});

describe('PDF rekap presensi', () => {
  const labels = {
    title: 'Rekap Presensi',
    period: '1 – 31 Oktober 2026',
    generated: 'Dibuat 30 Oktober 2026',
    effectiveDays: 'Hari efektif',
    students: 'Siswa',
    skipped: 'Bolos',
    gateGroup: 'Gerbang (hari)',
    lessonGroup: 'Pelajaran (jam)',
    student: 'Siswa',
    className: 'Kelas',
    totalRow: 'Total',
    dayColumns: ['Hadir', 'Telat', 'Izin', 'Sakit', 'Alpa', 'Kosong'],
    lessonColumns: ['Hadir', 'Izin', 'Sakit', 'Alpa'],
  };
  const row = (i: number) => ({
    name: i % 6 === 0 ? LONG_NAME : `Siswa Contoh ${i + 1}`,
    nis: i % 4 === 0 ? null : `2026${i}`,
    className: i % 3 === 0 ? 'XII Teknik Komputer dan Jaringan 2' : 'VII-A',
    days: [18, 1, 1, 1, 0, 0],
    lessons: [100, 2, 3, 0],
    skipped: i % 5,
  });
  const totals = (n: number) => ({
    days: [18 * n, n, n, n, 0, 0],
    lessons: [100 * n, 2 * n, 3 * n, 0],
    skipped: n,
  });
  const props = (n: number) => ({
    schoolName: SCHOOL,
    labels,
    pageTemplate: 'Halaman {page} dari {total}',
    effectiveDays: 20,
    rows: Array.from({ length: n }, (_, i) => row(i)),
    totals: totals(n),
  });

  it('merender rekap kosong satu halaman', async () => {
    expect(pageCount(await render('presensi-kosong', <ReportPdf {...props(0)} />))).toBe(1);
  });

  it('merender 150 siswa menjadi beberapa halaman', async () => {
    expect(pageCount(await render('presensi-banyak', <ReportPdf {...props(150)} />))).toBeGreaterThanOrEqual(
      3,
    );
  });
});

describe('PDF kalender akademik', () => {
  const range = { startsOn: '2026-07-13', endsOn: '2027-06-26' };
  const events = [
    {
      id: 'e1',
      type: 'holiday' as const,
      title: 'Hari Kemerdekaan RI',
      startsOn: '2026-08-17',
      endsOn: '2026-08-17',
      className: null,
    },
    {
      id: 'e2',
      type: 'exam' as const,
      title: 'Penilaian Tengah Semester',
      startsOn: '2026-10-05',
      endsOn: '2026-10-09',
      className: 'VII-A',
    },
  ];
  const labels = {
    title: 'Kalender Akademik',
    effective: 'Hari efektif',
    workdays: 'Hari kerja',
    closures: 'Libur',
    eventsTitle: 'Daftar acara',
    types: { holiday: 'Libur', break: 'Jeda', exam: 'Ujian', activity: 'Kegiatan' },
    weekend: 'Akhir pekan',
    generated: 'Dibuat 30 Oktober 2026',
  };
  const days = { total: 349, workdays: 250, nonEffective: 40, effective: 210 };
  const pdfEvents = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `p${i}`,
      type: (['holiday', 'break', 'exam', 'activity'] as const)[i % 4],
      title: `Kegiatan sekolah tahunan nomor ${i + 1} dengan judul yang cukup panjang`,
      range: '17 Agustus 2026 – 19 Agustus 2026',
      className: i % 3 ? null : 'XII Teknik Komputer dan Jaringan 2',
    }));

  it('merender kalender tanpa acara satu halaman', async () => {
    const months = buildYearPlanner(range, []);
    const el = (
      <CalendarPdf
        locale="id"
        schoolName={SCHOOL}
        yearName="2026/2027"
        months={months}
        days={days}
        events={[]}
        labels={labels}
      />
    );
    expect(pageCount(await render('kalender-kosong', el))).toBe(1);
  });

  it('merender kalender dengan 80 acara menjadi beberapa halaman', async () => {
    const months = buildYearPlanner(range, events);
    for (const locale of ['id', 'en', 'su']) {
      const el = (
        <CalendarPdf
          locale={locale}
          schoolName={SCHOOL}
          yearName="2026/2027"
          months={months}
          days={days}
          events={pdfEvents(80)}
          labels={labels}
        />
      );
      expect(pageCount(await render(`kalender-banyak-${locale}`, el))).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('PDF perangkat ajar', () => {
  const kop: KopSource = {
    name: SCHOOL,
    address: ADDRESS,
    phone: null,
    fax: null,
    email: null,
    website: null,
    logo: PNG_PIXEL,
    schoolKop: DEFAULT_SCHOOL_KOP,
  };
  const semesters = [
    { id: 's1', name: 'Ganjil', startsOn: '2026-07-13', endsOn: '2026-12-18' },
    { id: 's2', name: 'Genap', startsOn: '2027-01-04', endsOn: '2027-06-20' },
  ];
  const items = Array.from({ length: 16 }, (_, i) => ({
    objectiveCode: `XI.${i < 8 ? 1 : 2}.${(i % 8) + 1}`,
    objectiveDescription:
      'Peserta didik mampu mengonfigurasi router jaringan lokal meliputi static routing, DHCP, dan NAT',
    weeks: 2,
    periods: 10,
    semesterId: i < 8 ? 's1' : 's2',
    outcomeCode: 'AIJ-F-3',
  }));
  const sign = {
    city: 'Bandung',
    date: '2026-07-13',
    principal: { name: LONG_NAME, nip: '1970' },
    teacher: null,
  };

  it('ATP, Prota, dan dua Promes dalam satu berkas', async () => {
    const el = (
      <FlowDocsPdf
        kop={kop}
        schoolName={SCHOOL}
        flow={{
          name: 'ATP AIJ XI',
          subjectName: 'Administrasi Infrastruktur Jaringan',
          levelCode: 'XI',
          phase: 'F',
          academicYearName: '2026/2027',
        }}
        items={items}
        semesters={semesters}
        sign={sign}
      />
    );
    expect(pageCount(await render('perangkat-ajar-atp', el))).toBeGreaterThanOrEqual(4);
  });

  it('modul ajar dengan teks panjang dan tanpa kop', async () => {
    const el = (
      <PlanPdf
        kop={null}
        schoolName={SCHOOL}
        academicYearName="2026/2027"
        plan={{
          title: 'Modul Ajar AIJ Kelas XI Semester Ganjil',
          subjectName: 'Administrasi Infrastruktur Jaringan',
          levelCode: 'XI',
          semesterName: 'Ganjil',
          goals: 'Tujuan:\n- satu\n- dua',
          steps: 'Langkah pembelajaran. '.repeat(300),
          assessmentPlan: 'Formatif dan sumatif.',
          linkUrl: null,
          objectives: items
            .slice(0, 5)
            .map((i) => ({ code: i.objectiveCode, description: i.objectiveDescription })),
        }}
        sign={{ ...sign, principal: null, teacher: 'Guru Contoh' }}
      />
    );
    expect(pageCount(await render('perangkat-ajar-modul', el))).toBeGreaterThanOrEqual(2);
  });
});
