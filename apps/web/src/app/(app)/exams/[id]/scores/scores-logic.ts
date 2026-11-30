import { isReadOnlyRow } from '../../../../../lib/read-only-rows';

export interface Question {
  id: string;
  sort: number;
  type: 'mcq' | 'essay';
  points: number;
  key: string | null;
  optionKeys: string[];
}
export interface Student {
  studentId: string;
  name: string;
  nis: string | null;
  classId: string;
  className: string;
  /** `graduated` = lulusan: tampil baca-saja dan tidak pernah dikirim. Kosong (server lama) = dapat diubah. */
  studentStatus?: 'active' | 'graduated';
  entered: boolean;
  absent: boolean;
  /** Dari server: ada esai yang belum diberi skor. */
  essayPending: boolean;
  answers: Record<string, { answer: string | null; score: number | null }>;
  startedAt: string | null;
  submittedAt: string | null;
  blurCount: number;
}
/** Isian siswa yang sedang diedit: huruf untuk pilihan ganda, angka (teks) untuk esai. */
export interface Edit {
  absent: boolean;
  cells: Record<string, string>;
}
export interface RecordOut {
  studentId: string;
  absent: boolean;
  answers: { questionId: string; answer?: string | null; score?: number | null }[];
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Jawaban murid ini berasal dari CBT (portal): pilihan gandanya tidak boleh diketik ulang. */
export const isCbt = (s: Pick<Student, 'startedAt'>) => !!s.startedAt;

export function cellOf(s: Student, q: Question): string {
  const a = s.answers[q.id];
  if (!a) return '';
  return q.type === 'mcq' ? (a.answer ?? '') : a.score == null ? '' : String(a.score);
}

/** Aturan yang sama dengan server: pilihan ganda benar = poin soal; esai = skor ketikan; kosong = 0. */
export function scoreOf(q: Question, v: string): number {
  if (q.type === 'mcq') return v && v === q.key?.toUpperCase() ? q.points : 0;
  const n = Number(v.replace(',', '.'));
  return v.trim() !== '' && Number.isFinite(n) ? n : 0;
}

/** Isian awal menurut server (tanpa suntingan). */
export const baselineOf = (s: Student, questions: Question[]): Edit => ({
  absent: s.absent,
  cells: Object.fromEntries(questions.map((q) => [q.id, cellOf(s, q)])),
});

/** Nilai 0-100 dari jumlah poin. */
export const nilai100 = (total: number, maxTotal: number) =>
  maxTotal > 0 ? round2((total / maxTotal) * 100) : null;

export interface Summary {
  mcq: number;
  mcqMax: number;
  essay: number;
  essayMax: number;
  total: number;
  /** Jumlah esai yang kolomnya masih kosong. */
  essayPending: number;
}

export function summarize(questions: Question[], cells: Record<string, string>): Summary {
  const r: Summary = { mcq: 0, mcqMax: 0, essay: 0, essayMax: 0, total: 0, essayPending: 0 };
  for (const q of questions) {
    const v = cells[q.id] ?? '';
    const pts = scoreOf(q, v);
    if (q.type === 'mcq') {
      r.mcq += pts;
      r.mcqMax += q.points;
    } else {
      r.essay += pts;
      r.essayMax += q.points;
      if (v.trim() === '') r.essayPending += 1;
    }
  }
  r.mcq = round2(r.mcq);
  r.essay = round2(r.essay);
  r.total = round2(r.mcq + r.essay);
  return r;
}

const norm = (v: string | undefined) => (v ?? '').trim().replace(',', '.');

/**
 * Hanya yang benar-benar berubah dari data server. Sel yang nilainya sama dengan aslinya tidak dikirim dan tidak
 * membuat halaman "belum disimpan"; pilihan ganda CBT tidak pernah ikut; teks esai CBT tidak pernah ikut (server
 * membatasi `answer` 10 huruf dan hanya skornya yang diatur guru).
 */
export function changedRecords(
  students: Student[],
  questions: Question[],
  edits: Record<string, Edit>,
  /** Bila diberikan, skor esai yang tidak lolos tidak ikut dikirim (simpan otomatis). */
  validEssay?: (q: Question, v: string) => boolean,
): RecordOut[] {
  const out: RecordOut[] = [];
  for (const s of students) {
    const e = edits[s.studentId];
    if (!e || isReadOnlyRow(s)) continue;
    const base = baselineOf(s, questions);
    const absentChanged = e.absent !== base.absent;
    if (e.absent) {
      if (absentChanged) out.push({ studentId: s.studentId, absent: true, answers: [] });
      continue;
    }
    const answers: RecordOut['answers'] = [];
    for (const q of questions) {
      if (q.type === 'mcq' && isCbt(s)) continue;
      const v = e.cells[q.id] ?? '';
      if (norm(v) === norm(base.cells[q.id])) continue;
      if (validEssay && q.type === 'essay' && v.trim() !== '' && !validEssay(q, v)) continue;
      answers.push(
        q.type === 'mcq'
          ? { questionId: q.id, answer: v || null }
          : { questionId: q.id, score: v.trim() === '' ? null : Number(v.replace(',', '.')) },
      );
    }
    if (absentChanged || answers.length > 0) out.push({ studentId: s.studentId, absent: false, answers });
  }
  return out;
}

export type SendBlock = 'dirty' | 'invalid' | 'none' | null;

/** Mengapa "Kirim ke buku nilai" belum bisa dipakai; null = bisa. */
export function sendBlock(o: { dirty: boolean; invalid: boolean; hasData: boolean }): SendBlock {
  if (o.dirty) return o.invalid ? 'invalid' : 'dirty';
  return o.hasData ? null : 'none';
}

export type SaveStatus = 'saved' | 'pending' | 'saving' | 'failed' | 'invalid';

/** Status simpan otomatis. `dirty` = ada beda dari server; `savable` = yang lolos validasi dan siap dikirim. */
export function saveStatus(o: {
  dirty: boolean;
  savable: number;
  saving: boolean;
  failed: boolean;
}): SaveStatus {
  if (o.saving) return 'saving';
  if (o.failed && o.savable > 0) return 'failed';
  if (o.savable > 0) return 'pending';
  return o.dirty ? 'invalid' : 'saved';
}

export const AUTOSAVE_MS = 800;

/** Jeda sebelum simpan otomatis; null = jangan jadwalkan (tidak ada isi, sedang menyimpan, atau baru gagal). */
export const saveDelay = (status: SaveStatus): number | null => (status === 'pending' ? AUTOSAVE_MS : null);

/** Peringatan tutup halaman hanya bila ada isian yang belum sampai ke server. */
export const shouldWarnUnload = (status: SaveStatus) => status !== 'saved';

/** Jumlah jawaban esai yang belum diberi skor (murid hadir, boleh diubah, dan sudah terisi/diedit). */
export function ungradedCount(
  students: Student[],
  questions: Question[],
  edits: Record<string, Edit>,
): number {
  let n = 0;
  for (const s of students) {
    const e = edits[s.studentId];
    if (isReadOnlyRow(s) || (!s.entered && !e)) continue;
    const v = e ?? baselineOf(s, questions);
    if (!v.absent) n += summarize(questions, v.cells).essayPending;
  }
  return n;
}

export interface CardSummary {
  shown: boolean;
  mcq: Summary['mcq'];
  mcqMax: number;
  essay: number;
  essayMax: number;
  total: number;
  percent: number | null;
  /** Esai belum dinilai; 0 untuk baris baca-saja, tidak hadir, atau belum diisi. */
  ungraded: number;
}

/** Ringkasan satu murid untuk kartu/daftar. */
export function cardSummary(
  s: Student,
  e: Edit,
  questions: Question[],
  maxTotal: number,
  edited: boolean,
): CardSummary {
  const sum = summarize(questions, e.cells);
  const shown = (s.entered || edited) && !e.absent;
  return {
    shown,
    mcq: sum.mcq,
    mcqMax: sum.mcqMax,
    essay: sum.essay,
    essayMax: sum.essayMax,
    total: sum.total,
    percent: shown ? nilai100(sum.total, maxTotal) : null,
    ungraded: shown && !isReadOnlyRow(s) ? sum.essayPending : 0,
  };
}

/** Tombol − / + skor esai: terbatas 0..max; kosong dianggap 0. */
export function stepScore(v: string, delta: number, max: number): string {
  const n = Number(v.replace(',', '.'));
  const cur = v.trim() !== '' && Number.isFinite(n) ? n : 0;
  return String(round2(Math.min(max, Math.max(0, cur + delta))));
}
