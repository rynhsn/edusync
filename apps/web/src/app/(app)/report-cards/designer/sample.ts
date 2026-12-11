import type { InterimData } from '../pdf/interim-pdf';
import type { ReportCardDoc } from '../pdf/types';

/** Contoh isi rapor untuk pratinjau designer; nama sekolah dan kop diambil dari identitas sekolah sebenarnya. */

const GROUP_A = { key: 'general', label: 'Kelompok Mata Pelajaran Umum', section: 'A' };
const GROUP_C = { key: 'local_content', label: 'Muatan Lokal', section: 'C' };

const subjects: [string, number, 'A' | 'B' | 'C', typeof GROUP_A][] = [
  ['Pendidikan Agama dan Budi Pekerti', 88, 'A', GROUP_A],
  ['Pendidikan Pancasila', 84, 'B', GROUP_A],
  ['Bahasa Indonesia', 86, 'A', GROUP_A],
  ['Matematika', 72, 'C', GROUP_A],
  ['Ilmu Pengetahuan Alam', 80, 'B', GROUP_A],
  ['Bahasa Inggris', 83, 'B', GROUP_A],
  ['Bahasa Sunda', 90, 'A', GROUP_C],
];

export function sampleReportDoc(school: { name: string; city: string | null }): ReportCardDoc {
  return {
    status: 'final',
    school: { name: school.name, address: null, city: school.city },
    semester: { id: '00000000-0000-0000-0000-000000000000', name: 'Ganjil', academicYear: '2026/2027' },
    student: {
      id: 'contoh',
      name: 'Aisyah Putri Ramadhani',
      nis: '2526001',
      nisn: '0123456789',
      className: 'VII A',
      level: 7,
    },
    subjects: subjects.map(([name, final, predicate, group], i) => ({
      subjectId: `s${i}`,
      name,
      kkm: 75,
      final,
      predicate,
      belowKkm: final < 75,
      description: `Ananda ${predicate === 'A' ? 'sangat baik' : predicate === 'B' ? 'baik' : 'cukup'} dalam memahami materi ${name}.`,
      group,
    })),
    extracurriculars: [{ name: 'Pramuka', predicate: 'A', note: 'Aktif dalam setiap kegiatan.' }],
    attendance: { sick: 1, excused: 0, absent: 0 },
    homeroomNote: 'Pertahankan semangat belajar dan tingkatkan latihan matematika.',
    homeroomTeacher: { name: 'Siti Aminah, S.Pd.', nip: null },
    principal: { name: 'Drs. H. Ahmad Fauzi, M.Pd.', nip: '197001012000031001' },
    rank: { position: 3, of: 30 },
    generatedAt: new Date().toISOString(),
  };
}

export function sampleInterim(
  school: { name: string; address: string | null; city: string | null },
  base: Pick<InterimData, 'layout' | 'titles' | 'showGroupHeadings' | 'place' | 'columns'>,
): InterimData {
  const groups = [GROUP_A, GROUP_C].map((g) => ({
    label: g.label,
    section: g.section,
    subjects: subjects.flatMap(([name, , , sg], i) => (sg === g ? [{ id: `s${i}`, name }] : [])),
  }));
  return {
    ...base,
    school,
    className: 'VII A',
    semesterName: 'Ganjil',
    academicYear: '2026/2027',
    homeroomTeacher: { name: 'Siti Aminah, S.Pd.', nip: null },
    principal: { name: 'Drs. H. Ahmad Fauzi, M.Pd.', nip: '197001012000031001' },
    groups,
    students: [
      {
        id: 'contoh',
        name: 'Aisyah Putri Ramadhani',
        nis: '2526001',
        nisn: '0123456789',
        rows: subjects.map(([, final], i) => ({
          subjectId: `s${i}`,
          cells: base.columns.map((_, j) => final - j * 3),
        })),
      },
    ],
  };
}
