import { describe, expect, it } from 'vitest';
import { changedRecords, nilai100, type Question, type Student, sendBlock, summarize } from './scores-logic';

const qs: Question[] = [
  { id: 'q1', sort: 1, type: 'mcq', points: 1, key: 'A', optionKeys: ['A', 'B'] },
  { id: 'q2', sort: 2, type: 'mcq', points: 1, key: 'B', optionKeys: ['A', 'B'] },
  { id: 'q3', sort: 3, type: 'essay', points: 8, key: null, optionKeys: [] },
];
const cbt: Student = {
  studentId: 's1',
  name: 'Budi',
  nis: null,
  classId: 'c',
  className: 'X',
  entered: true,
  absent: false,
  essayPending: true,
  answers: {
    q1: { answer: 'A', score: 1 },
    q2: { answer: 'A', score: 0 },
    q3: { answer: 'jawaban esai yang panjang sekali', score: null },
  },
  startedAt: '2026-01-01T00:00:00Z',
  submittedAt: '2026-01-01T01:00:00Z',
  blurCount: 2,
};
const paper: Student = {
  ...cbt,
  studentId: 's2',
  answers: {},
  startedAt: null,
  submittedAt: null,
  entered: false,
};

describe('summarize', () => {
  it('memisahkan PG dan esai, serta menghitung esai kosong', () => {
    expect(summarize(qs, { q1: 'A', q2: 'A', q3: '' })).toEqual({
      mcq: 1,
      mcqMax: 2,
      essay: 0,
      essayMax: 8,
      total: 1,
      essayPending: 1,
    });
    expect(summarize(qs, { q1: 'A', q2: 'B', q3: '6,5' }).total).toBe(8.5);
  });
  it('nilai 0-100', () => {
    expect(nilai100(8.5, 10)).toBe(85);
    expect(nilai100(1, 0)).toBeNull();
  });
});

describe('changedRecords (dirty)', () => {
  it('tanpa suntingan atau suntingan sama dengan aslinya tidak dianggap berubah', () => {
    expect(changedRecords([cbt], qs, {})).toEqual([]);
    const same = { s1: { absent: false, cells: { q1: 'A', q2: 'A', q3: '' } } };
    expect(changedRecords([cbt], qs, same)).toEqual([]);
  });
  it('CBT: hanya skor esai yang berubah dikirim, tidak pernah teks jawaban atau PG', () => {
    const e = { s1: { absent: false, cells: { q1: 'B', q2: 'A', q3: '5' } } };
    expect(changedRecords([cbt], qs, e)).toEqual([
      { studentId: 's1', absent: false, answers: [{ questionId: 'q3', score: 5 }] },
    ]);
  });
  it('kertas: PG dan esai yang berubah saja', () => {
    const e = { s2: { absent: false, cells: { q1: 'A', q2: '', q3: '3' } } };
    expect(changedRecords([paper], qs, e)[0]?.answers).toEqual([
      { questionId: 'q1', answer: 'A' },
      { questionId: 'q3', score: 3 },
    ]);
  });
  it('tidak hadir dan baca-saja', () => {
    const e = { s2: { absent: true, cells: {} } };
    expect(changedRecords([paper], qs, e)).toEqual([{ studentId: 's2', absent: true, answers: [] }]);
    expect(changedRecords([{ ...paper, studentStatus: 'graduated' }], qs, e)).toEqual([]);
  });
});

describe('sendBlock', () => {
  it('urutan alasan', () => {
    expect(sendBlock({ dirty: true, invalid: false, hasData: true })).toBe('dirty');
    expect(sendBlock({ dirty: true, invalid: true, hasData: true })).toBe('invalid');
    expect(sendBlock({ dirty: false, invalid: false, hasData: false })).toBe('none');
    expect(sendBlock({ dirty: false, invalid: false, hasData: true })).toBeNull();
  });
});
