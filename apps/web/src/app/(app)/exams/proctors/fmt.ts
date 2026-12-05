/** Tanggal YYYY-MM-DD sebagai teks pendek berhari ("Sen, 7 Des"); dihitung di zona lokal agar tidak bergeser. */
export function dayLabel(date: string, locale: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d).toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

/** Galat tugas pengawas yang pesannya sudah berbahasa Indonesia dari server (menyebut tempat/siswa). */
export const SERVER_MESSAGE_CODES = ['proctor_clash', 'attempt_started'];
