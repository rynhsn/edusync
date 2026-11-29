import { levelSortKey, orderLevels } from '@edusync/contracts';
import { describe, expect, it } from 'vitest';

const names = (levels: string[], order?: string[] | null) =>
  [...levels].sort((a, b) => levelSortKey(a, order) - levelSortKey(b, order));

describe('urutan tingkat nomor peserta', () => {
  it('bawaan: tingkat naik, Romawi = angka, kode tak dikenal di belakang', () => {
    expect(names(['IX', 'VII', '8', 'khusus'])).toEqual(['VII', '8', 'IX', 'khusus']);
  });
  it('urutan buatan: tercantum dulu, sisanya menurut tingkat naik', () => {
    expect(names(['7', '8', '9', '10'], ['9', '8'])).toEqual(['9', '8', '7', '10']);
    expect(names(['VII', 'VIII', 'IX'], ['ix', 'viii', 'vii'])).toEqual(['IX', 'VIII', 'VII']);
  });
  it('orderLevels: unik, dipangkas, terurut', () => {
    expect(orderLevels([' 7', '9', '7', '8'], ['9'])).toEqual(['9', '7', '8']);
    expect(orderLevels(['9', '7'], null)).toEqual(['7', '9']);
  });
});
