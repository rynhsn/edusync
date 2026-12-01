import { formatRupiah } from '../../lib/money';
import type { BuildingKind, LiveEvent, LiveSnapshot } from './types';

/** Fungsi murni untuk dashboard sekolah hidup: tanpa DOM dan tanpa React supaya mudah diuji. */

/** Gabungkan peristiwa baru ke daftar aktivitas: tanpa duplikat, terbaru dahulu, maks `max`. */
export function mergeActivity(prev: LiveEvent[], incoming: LiveEvent[], max = 8): LiveEvent[] {
  const byId = new Map<string, LiveEvent>();
  for (const e of [...incoming, ...prev]) if (!byId.has(e.id)) byId.set(e.id, e);
  return [...byId.values()].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, max);
}

// ---------------------------------------------------------------------------------------------------------------
// Uang

/** Rupiah ringkas untuk lencana sempit: "Rp 750", "Rp 750 rb", "Rp 12,5 jt", "Rp 3,2 M". */
export function compactRupiah(n: number): string {
  const v = Math.round(Math.abs(n));
  const sign = n < 0 ? '-' : '';
  const dec = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', ',');
  if (v < 1_000) return `${sign}Rp ${v}`;
  if (v < 1_000_000) return `${sign}Rp ${dec(v / 1_000)} rb`;
  if (v < 1_000_000_000) return `${sign}Rp ${dec(v / 1_000_000)} jt`;
  return `${sign}Rp ${dec(v / 1_000_000_000)} M`;
}

// ---------------------------------------------------------------------------------------------------------------
// Ringkasan lencana dan teks aksesibel

/** Satu baris ringkasan: kunci terjemahan di namespace `schoolMap` beserta nilainya. */
export interface SummaryLine {
  key: string;
  values: Record<string, string | number>;
}

export interface BuildingInfo {
  /** Angka utama di lencana. */
  primary: string;
  /** Perlu perhatian (mis. tunggakan lewat tempo, pesan gagal): lencana diberi penanda. */
  attention: boolean;
  /** Sorotan positif (mis. Anda piket hari ini). */
  accent?: boolean;
  lines: SummaryLine[];
}

export type BuildingInfos = Record<BuildingKind, BuildingInfo | null>;

/**
 * Ringkasan per bangunan dari snapshot. null berarti bangunan tidak aktif (modul mati atau tanpa izin):
 * tampil redup tanpa lencana.
 */
export function describeBuildings(
  snap: LiveSnapshot | null | undefined,
  extra: { onDuty?: boolean | null; canOpenTeachers?: boolean } = {},
): BuildingInfos {
  const att = snap?.attendance ?? null;
  const les = snap?.lessons ?? null;
  const fin = snap?.finance ?? null;
  const msg = snap?.messaging ?? null;
  const eks = snap?.extracurricular ?? null;
  const closed = Boolean(snap?.closed);

  const gate: BuildingInfo | null = att
    ? {
        primary: closed ? '-' : `${att.present + att.late}/${att.total}`,
        attention: false,
        lines: closed
          ? []
          : [
              { key: 'gateMain', values: { present: att.present + att.late, total: att.total } },
              ...(att.late > 0 ? [{ key: 'gateLate', values: { late: att.late } }] : []),
              ...(att.notYet > 0 ? [{ key: 'gateNotYet', values: { notYet: att.notYet } }] : []),
            ],
      }
    : null;

  const classes: BuildingInfo | null = les
    ? {
        primary: String(les.running.length),
        attention: les.unfilled > 0,
        lines: [
          { key: 'classesMain', values: { running: les.running.length } },
          ...(les.unfilled > 0 ? [{ key: 'classesUnfilled', values: { unfilled: les.unfilled } }] : []),
        ],
      }
    : null;

  const dutyKnown = extra.onDuty !== undefined && extra.onDuty !== null;
  const teachers: BuildingInfo | null = !dutyKnown
    ? extra.canOpenTeachers
      ? { primary: '', attention: false, lines: [{ key: 'teachersLink', values: {} }] }
      : null
    : {
        primary: '',
        attention: false,
        accent: Boolean(extra.onDuty),
        lines: [{ key: extra.onDuty ? 'teachersOnDuty' : 'teachersOffDuty', values: {} }],
      };

  const office: BuildingInfo | null = fin
    ? {
        primary: compactRupiah(fin.outstanding),
        attention: fin.overdueOutstanding > 0,
        lines: [
          { key: 'officeMain', values: { amount: formatRupiah(fin.outstanding) } },
          ...(fin.overdueOutstanding > 0
            ? [{ key: 'officeOverdue', values: { amount: formatRupiah(fin.overdueOutstanding) } }]
            : []),
        ],
      }
    : null;

  const field: BuildingInfo | null = eks
    ? {
        primary: String(eks.sessionsToday),
        attention: false,
        lines: [{ key: 'fieldMain', values: { count: eks.sessionsToday } }],
      }
    : null;

  const mail: BuildingInfo | null = msg
    ? {
        primary: String(msg.queued),
        attention: msg.failed24h > 0,
        lines: [
          { key: 'mailMain', values: { queued: msg.queued } },
          ...(msg.failed24h > 0 ? [{ key: 'mailFailed', values: { failed: msg.failed24h } }] : []),
        ],
      }
    : null;

  return { gate, classes, teachers, office, field, mail };
}
