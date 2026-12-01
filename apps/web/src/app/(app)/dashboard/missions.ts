import type { LiveSnapshot } from '@/components/school-map/types';

export type MissionKey = 'arrivals' | 'onTime' | 'lessons';

export interface Mission {
  key: MissionKey;
  /** 0..1 */
  progress: number;
  done: boolean;
  /** Angka untuk teks misi (mis. jumlah yang belum). */
  count: number;
  href: string;
}

/** Misi hari ini dari snapshot sekolah hidup; bagian yang null (modul mati/tanpa izin) dilewati, hari libur tanpa misi. */
export function dailyMissions(s: LiveSnapshot | null): Mission[] {
  if (!s || s.closed) return [];
  const out: Mission[] = [];
  const att = s.attendance;
  if (att && att.total > 0) {
    const arrived = att.total - att.notYet;
    out.push({
      key: 'arrivals',
      progress: arrived / att.total,
      done: att.notYet === 0,
      count: att.notYet,
      href: '/gate',
    });
    const came = att.present + att.late;
    if (came > 0) {
      const rate = att.present / came;
      out.push({
        key: 'onTime',
        progress: Math.min(1, rate / 0.9),
        done: rate >= 0.9,
        count: att.late,
        href: '/attendance',
      });
    }
  }
  if (s.lessons) {
    const { unfilled } = s.lessons;
    out.push({
      key: 'lessons',
      progress: unfilled === 0 ? 1 : 1 / (unfilled + 1),
      done: unfilled === 0,
      count: unfilled,
      href: '/lessons',
    });
  }
  return out;
}
