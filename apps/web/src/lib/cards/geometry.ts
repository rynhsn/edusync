/**
 * Geometri murni untuk editor kartu: semua dalam milimeter (mm) dari pojok kiri atas kartu.
 * Tidak menyentuh DOM supaya mudah diuji.
 */

export const PT_PER_MM = 72 / 25.4;
/** 1 pt dalam mm (ukuran huruf PDF berupa pt). */
export const MM_PER_PT = 25.4 / 72;

export const GRID_MM = 0.5;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Size {
  w: number;
  h: number;
}

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export const HANDLES: readonly Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

export const mmToPt = (mm: number) => mm * PT_PER_MM;
export const mmToPx = (mm: number, pxPerMm: number) => mm * pxPerMm;
export const pxToMm = (px: number, pxPerMm: number) => px / pxPerMm;

/** Bulatkan ke 0,01 mm agar tidak ada ekor desimal (0.30000000000000004). */
export const roundMm = (v: number) => Math.round(v * 100) / 100;

/** Tempelkan ke kelipatan `grid`; grid 0 = hanya dibulatkan. */
export function snap(v: number, grid: number): number {
  return grid > 0 ? roundMm(Math.round(v / grid) * grid) : roundMm(v);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Geser kotak ke dalam kanvas; bila lebih besar dari kanvas, diperkecil. */
export function clampBox(box: Box, canvas: Size): Box {
  const w = Math.min(box.w, canvas.w);
  const h = Math.min(box.h, canvas.h);
  return {
    x: roundMm(clamp(box.x, 0, canvas.w - w)),
    y: roundMm(clamp(box.y, 0, canvas.h - h)),
    w: roundMm(w),
    h: roundMm(h),
  };
}

/** Geser kotak sejauh (dx, dy) mm dari kotak awal, menempel ke grid dan tetap di dalam kanvas. */
export function moveBox(orig: Box, dx: number, dy: number, canvas: Size, grid: number): Box {
  return {
    ...orig,
    x: roundMm(clamp(snap(orig.x + dx, grid), 0, canvas.w - orig.w)),
    y: roundMm(clamp(snap(orig.y + dy, grid), 0, canvas.h - orig.h)),
  };
}

/**
 * Ubah ukuran dari pegangan `handle` sejauh (dx, dy) mm. Tepi yang digeser menempel ke grid, tidak keluar dari
 * kanvas, dan tidak lebih kecil dari `min`. Garis lurus (lebar atau tinggi 0) tidak bisa ditebalkan pada sumbu itu.
 */
export function resizeBox(
  orig: Box,
  handle: Handle,
  dx: number,
  dy: number,
  canvas: Size,
  grid: number,
  min: Size = { w: 1, h: 1 },
): Box {
  let left = orig.x;
  let right = orig.x + orig.w;
  let top = orig.y;
  let bottom = orig.y + orig.h;
  const flatW = orig.w === 0;
  const flatH = orig.h === 0;

  if (!flatW) {
    if (handle.includes('w')) left = clamp(snap(orig.x + dx, grid), 0, right - min.w);
    if (handle.includes('e')) right = clamp(snap(orig.x + orig.w + dx, grid), left + min.w, canvas.w);
  }
  if (!flatH) {
    if (handle.includes('n')) top = clamp(snap(orig.y + dy, grid), 0, bottom - min.h);
    if (handle.includes('s')) bottom = clamp(snap(orig.y + orig.h + dy, grid), top + min.h, canvas.h);
  }
  return { x: roundMm(left), y: roundMm(top), w: roundMm(right - left), h: roundMm(bottom - top) };
}

/** Geser satu langkah (mis. tombol panah): arah -1, 0, atau 1 pada tiap sumbu. */
export function nudgeBox(box: Box, dirX: number, dirY: number, step: number, canvas: Size): Box {
  return moveBox(box, dirX * step, dirY * step, canvas, 0);
}

/** Ukuran kanvas dalam piksel pada skala `pxPerMm`. */
export function canvasPixels(canvas: Size, pxPerMm: number): Size {
  return { w: canvas.w * pxPerMm, h: canvas.h * pxPerMm };
}

/** Skala px/mm agar kanvas muat dalam `availablePx` lebar, dibatasi 2..14. */
export function fitScale(canvasWidthMm: number, availablePx: number): number {
  if (!(canvasWidthMm > 0) || !(availablePx > 0)) return 4;
  return Math.min(14, Math.max(2, Math.floor((availablePx / canvasWidthMm) * 100) / 100));
}

/** Ukuran huruf dalam px pada kanvas editor (ukuran huruf kartu berupa pt). */
export const fontPx = (fontSizePt: number, pxPerMm: number) => fontSizePt * MM_PER_PT * pxPerMm;

/** Apakah dua kotak saling menimpa (untuk pemeriksaan sederhana). */
export function boxesOverlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Kotak dari dua titik sembarang (kotak pilihan: boleh diseret ke segala arah). */
export function rectFromPoints(ax: number, ay: number, bx: number, by: number): Box {
  return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
}

/** Id item yang bersinggungan dengan kotak pilihan, sesuai urutan masukan. */
export function idsInRect(items: readonly { id: string; box: Box }[], rect: Box): string[] {
  return items.filter((i) => boxesOverlap(i.box, rect)).map((i) => i.id);
}

/** Kotak pembatas semua kotak; null bila kosong. */
export function unionBox(boxes: readonly Box[]): Box | null {
  const [first, ...rest] = boxes;
  if (!first) return null;
  let left = first.x;
  let top = first.y;
  let right = first.x + first.w;
  let bottom = first.y + first.h;
  for (const b of rest) {
    left = Math.min(left, b.x);
    top = Math.min(top, b.y);
    right = Math.max(right, b.x + b.w);
    bottom = Math.max(bottom, b.y + b.h);
  }
  return { x: roundMm(left), y: roundMm(top), w: roundMm(right - left), h: roundMm(bottom - top) };
}

/** Geser sekelompok kotak bersama: kotak pembatasnya menempel ke grid dan dijepit ke kanvas, jarak antar kotak tetap. */
export function moveGroup(origs: readonly Box[], dx: number, dy: number, canvas: Size, grid: number): Box[] {
  const u = unionBox(origs);
  if (!u) return [];
  const m = moveBox(u, dx, dy, canvas, grid);
  const ox = m.x - u.x;
  const oy = m.y - u.y;
  return origs.map((b) => ({ ...b, x: roundMm(b.x + ox), y: roundMm(b.y + oy) }));
}

export type AlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

/** Ratakan kotak terhadap kotak pembatas kelompoknya. */
export function alignBoxes(boxes: readonly Box[], mode: AlignMode): Box[] {
  const u = unionBox(boxes);
  if (!u) return [];
  return boxes.map((b) => {
    switch (mode) {
      case 'left':
        return { ...b, x: u.x };
      case 'center':
        return { ...b, x: roundMm(u.x + (u.w - b.w) / 2) };
      case 'right':
        return { ...b, x: roundMm(u.x + u.w - b.w) };
      case 'top':
        return { ...b, y: u.y };
      case 'middle':
        return { ...b, y: roundMm(u.y + (u.h - b.h) / 2) };
      default:
        return { ...b, y: roundMm(u.y + u.h - b.h) };
    }
  });
}

/* ---------- Panduan penyejajaran (smart guides) ---------- */

/** Ambang tempel ke panduan (mm); sekitar 4 px layar pada skala umum editor. */
export const GUIDE_SNAP_MM = 1;

/** Garis panduan: `axis` x = garis vertikal di posisi x (mm); y = garis horizontal di posisi y. */
export interface GuideLine {
  axis: 'x' | 'y';
  pos: number;
}

export interface GuideTargets {
  xs: number[];
  ys: number[];
}

/** Garis sasaran: tepi dan tengah kanvas serta tepi dan tengah tiap elemen lain. */
export function guideTargets(others: readonly Box[], canvas: Size): GuideTargets {
  const xs = [0, canvas.w / 2, canvas.w];
  const ys = [0, canvas.h / 2, canvas.h];
  for (const b of others) {
    xs.push(b.x, b.x + b.w / 2, b.x + b.w);
    ys.push(b.y, b.y + b.h / 2, b.y + b.h);
  }
  return { xs: xs.map(roundMm), ys: ys.map(roundMm) };
}

/** Selisih terkecil (sasaran - sisi) dalam ambang untuk sekumpulan sisi; null bila tak ada. */
function bestOffset(edges: readonly number[], targets: readonly number[], threshold: number): number | null {
  let best: number | null = null;
  for (const e of edges) {
    for (const t of targets) {
      const d = t - e;
      if (Math.abs(d) <= threshold && (best === null || Math.abs(d) < Math.abs(best))) best = d;
    }
  }
  return best;
}

const EPS_GUIDE = 0.01;

/** Garis sasaran yang sejajar dengan salah satu sisi (setelah dikoreksi) menjadi garis panduan. */
function matched(edges: readonly number[], targets: readonly number[], axis: 'x' | 'y'): GuideLine[] {
  const seen = new Set<number>();
  for (const t of targets) if (edges.some((e) => Math.abs(e - t) <= EPS_GUIDE)) seen.add(t);
  return [...seen].map((pos) => ({ axis, pos }));
}

/**
 * Tempelkan kotak yang digeser: tepi kiri/tengah/kanan dan atas/tengah/bawah ke garis sasaran terdekat dalam ambang.
 * Mengembalikan kotak terkoreksi (tetap di dalam kanvas) dan garis yang sejajar. Murni.
 */
export function snapMoveToGuides(
  box: Box,
  t: GuideTargets,
  canvas: Size,
  threshold = GUIDE_SNAP_MM,
): { box: Box; guides: GuideLine[] } {
  const xEdges = (b: Box) => [b.x, b.x + b.w / 2, b.x + b.w];
  const yEdges = (b: Box) => [b.y, b.y + b.h / 2, b.y + b.h];
  const dx = bestOffset(xEdges(box), t.xs, threshold) ?? 0;
  const dy = bestOffset(yEdges(box), t.ys, threshold) ?? 0;
  const moved = clampBox({ ...box, x: box.x + dx, y: box.y + dy }, canvas);
  return {
    box: moved,
    guides: [...matched(xEdges(moved), t.xs, 'x'), ...matched(yEdges(moved), t.ys, 'y')],
  };
}

/**
 * Tempelkan tepi yang sedang diubah ukurannya (menurut pegangan) ke garis sasaran; tepi lain tetap. Koreksi yang
 * membuat kotak lebih kecil dari `min` atau keluar kanvas diabaikan.
 */
export function snapResizeToGuides(
  box: Box,
  handle: Handle,
  t: GuideTargets,
  canvas: Size,
  min: Size = { w: 1, h: 1 },
  threshold = GUIDE_SNAP_MM,
): { box: Box; guides: GuideLine[] } {
  let left = box.x;
  let right = box.x + box.w;
  let top = box.y;
  let bottom = box.y + box.h;
  const guides: GuideLine[] = [];
  if (box.w > 0) {
    if (handle.includes('w')) {
      const d = bestOffset([left], t.xs, threshold);
      if (d !== null && right - (left + d) >= min.w && left + d >= 0) left += d;
    }
    if (handle.includes('e')) {
      const d = bestOffset([right], t.xs, threshold);
      if (d !== null && right + d - left >= min.w && right + d <= canvas.w) right += d;
    }
  }
  if (box.h > 0) {
    if (handle.includes('n')) {
      const d = bestOffset([top], t.ys, threshold);
      if (d !== null && bottom - (top + d) >= min.h && top + d >= 0) top += d;
    }
    if (handle.includes('s')) {
      const d = bestOffset([bottom], t.ys, threshold);
      if (d !== null && bottom + d - top >= min.h && bottom + d <= canvas.h) bottom += d;
    }
  }
  const out = { x: roundMm(left), y: roundMm(top), w: roundMm(right - left), h: roundMm(bottom - top) };
  if (handle.includes('w')) guides.push(...matched([out.x], t.xs, 'x'));
  if (handle.includes('e')) guides.push(...matched([out.x + out.w], t.xs, 'x'));
  if (handle.includes('n')) guides.push(...matched([out.y], t.ys, 'y'));
  if (handle.includes('s')) guides.push(...matched([out.y + out.h], t.ys, 'y'));
  return { box: out, guides };
}
