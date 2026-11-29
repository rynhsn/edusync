import { describe, expect, it } from 'vitest';
import {
  alignBoxes,
  type Box,
  clampBox,
  fitScale,
  fontPx,
  guideTargets,
  idsInRect,
  mmToPt,
  moveBox,
  moveGroup,
  nudgeBox,
  PT_PER_MM,
  pxToMm,
  rectFromPoints,
  resizeBox,
  snap,
  snapMoveToGuides,
  snapResizeToGuides,
  unionBox,
} from './geometry';

const canvas = { w: 86, h: 54 };

describe('konversi satuan', () => {
  it('25,4 mm = 72 pt', () => {
    expect(mmToPt(25.4)).toBeCloseTo(72, 6);
    expect(mmToPt(86)).toBeCloseTo(86 * PT_PER_MM, 6);
  });

  it('px ke mm mengikuti skala', () => {
    expect(pxToMm(50, 5)).toBe(10);
  });

  it('ukuran huruf px dari pt', () => {
    // 72 pt = 25,4 mm; pada 2 px/mm = 50,8 px
    expect(fontPx(72, 2)).toBeCloseTo(50.8, 6);
  });

  it('skala pas dibatasi 2..14', () => {
    expect(fitScale(86, 860)).toBe(10);
    expect(fitScale(300, 300)).toBe(2);
    expect(fitScale(20, 5000)).toBe(14);
    expect(fitScale(0, 100)).toBe(4);
  });
});

describe('snap', () => {
  it('menempel ke kelipatan grid', () => {
    expect(snap(10.3, 0.5)).toBe(10.5);
    expect(snap(10.2, 0.5)).toBe(10);
  });
  it('grid 0 hanya membulatkan ekor desimal', () => {
    expect(snap(0.1 + 0.2, 0)).toBe(0.3);
  });
});

describe('clampBox', () => {
  it('menggeser kotak yang keluar kanvas', () => {
    expect(clampBox({ x: 80, y: 50, w: 20, h: 10 }, canvas)).toEqual({ x: 66, y: 44, w: 20, h: 10 });
    expect(clampBox({ x: -5, y: -1, w: 10, h: 10 }, canvas)).toEqual({ x: 0, y: 0, w: 10, h: 10 });
  });
  it('memperkecil kotak yang lebih besar dari kanvas', () => {
    expect(clampBox({ x: 3, y: 3, w: 200, h: 100 }, canvas)).toEqual({ x: 0, y: 0, w: 86, h: 54 });
  });
});

describe('moveBox', () => {
  const orig: Box = { x: 10, y: 10, w: 20, h: 10 };
  it('menggeser dan menempel ke grid 0,5 mm', () => {
    expect(moveBox(orig, 3.3, -2.1, canvas, 0.5)).toEqual({ x: 13.5, y: 8, w: 20, h: 10 });
  });
  it('tanpa grid memakai nilai bebas', () => {
    expect(moveBox(orig, 3.33, 0, canvas, 0)).toEqual({ x: 13.33, y: 10, w: 20, h: 10 });
  });
  it('tidak keluar dari kanvas', () => {
    expect(moveBox(orig, 500, 500, canvas, 0.5)).toEqual({ x: 66, y: 44, w: 20, h: 10 });
    expect(moveBox(orig, -500, -500, canvas, 0.5)).toEqual({ x: 0, y: 0, w: 20, h: 10 });
  });
});

describe('resizeBox', () => {
  const orig: Box = { x: 10, y: 10, w: 20, h: 10 };
  it('pegangan tenggara memperbesar lebar dan tinggi', () => {
    expect(resizeBox(orig, 'se', 5, 4, canvas, 0.5)).toEqual({ x: 10, y: 10, w: 25, h: 14 });
  });
  it('pegangan barat laut menggeser pojok kiri atas dan menjaga tepi seberang', () => {
    expect(resizeBox(orig, 'nw', -4, -2, canvas, 0.5)).toEqual({ x: 6, y: 8, w: 24, h: 12 });
  });
  it('tidak lebih kecil dari ukuran minimum dan tepi seberang tetap', () => {
    expect(resizeBox(orig, 'e', -100, 0, canvas, 0.5, { w: 2, h: 2 })).toEqual({
      x: 10,
      y: 10,
      w: 2,
      h: 10,
    });
    expect(resizeBox(orig, 'w', 100, 0, canvas, 0.5, { w: 2, h: 2 })).toEqual({
      x: 28,
      y: 10,
      w: 2,
      h: 10,
    });
  });
  it('tidak keluar dari kanvas', () => {
    expect(resizeBox(orig, 'se', 500, 500, canvas, 0.5)).toEqual({ x: 10, y: 10, w: 76, h: 44 });
    expect(resizeBox(orig, 'nw', -500, -500, canvas, 0.5)).toEqual({ x: 0, y: 0, w: 30, h: 20 });
  });
  it('garis lurus mendatar tidak bisa ditebalkan', () => {
    const line: Box = { x: 5, y: 20, w: 40, h: 0 };
    expect(resizeBox(line, 'se', 10, 10, canvas, 0.5, { w: 0, h: 0 })).toEqual({
      x: 5,
      y: 20,
      w: 50,
      h: 0,
    });
  });
});

describe('nudgeBox', () => {
  it('menggeser satu langkah per arah', () => {
    expect(nudgeBox({ x: 10, y: 10, w: 5, h: 5 }, 1, 0, 0.5, canvas)).toEqual({
      x: 10.5,
      y: 10,
      w: 5,
      h: 5,
    });
    expect(nudgeBox({ x: 0, y: 0, w: 5, h: 5 }, -1, -1, 5, canvas)).toEqual({ x: 0, y: 0, w: 5, h: 5 });
  });
});

describe('pilih banyak dan geser kelompok', () => {
  const a: Box = { x: 10, y: 10, w: 20, h: 10 };
  const b: Box = { x: 50, y: 30, w: 10, h: 10 };

  it('kotak pilihan bisa diseret ke segala arah', () => {
    expect(rectFromPoints(30, 20, 10, 5)).toEqual({ x: 10, y: 5, w: 20, h: 15 });
  });

  it('memilih yang bersinggungan saja, termasuk garis tipis', () => {
    const line: Box = { x: 70, y: 5, w: 0, h: 40 };
    const items = [
      { id: 'a', box: a },
      { id: 'b', box: b },
      { id: 'l', box: line },
    ];
    expect(idsInRect(items, { x: 0, y: 0, w: 55, h: 35 })).toEqual(['a', 'b']);
    expect(idsInRect(items, { x: 65, y: 10, w: 10, h: 5 })).toEqual(['l']);
    expect(idsInRect(items, { x: 0, y: 45, w: 5, h: 5 })).toEqual([]);
    expect(idsInRect(items, { x: 40, y: 12, w: 0, h: 0 })).toEqual([]);
  });

  it('kotak pembatas', () => {
    expect(unionBox([a, b])).toEqual({ x: 10, y: 10, w: 50, h: 30 });
    expect(unionBox([])).toBeNull();
  });

  it('menggeser kelompok mempertahankan jarak antar elemen', () => {
    const [ma, mb] = moveGroup([a, b], 5, 3, canvas, 0);
    expect(ma).toMatchObject({ x: 15, y: 13 });
    expect(mb).toMatchObject({ x: 55, y: 33 });
  });

  it('kelompok dijepit sebagai satu kesatuan', () => {
    // kelompok selebar 50 mm: tepi kanannya berhenti di 86, jadi geser maksimal 26 untuk a (10 -> 36)
    const [ma, mb] = moveGroup([a, b], 100, 0, canvas, 0);
    expect(ma.x).toBe(36);
    expect(mb.x).toBe(76);
    const [la, lb] = moveGroup([a, b], -100, -100, canvas, 0);
    expect([la.x, la.y, lb.x, lb.y]).toEqual([0, 0, 40, 20]);
  });

  it('kelompok menempel ke grid lewat kotak pembatasnya', () => {
    const [ma, mb] = moveGroup([a, b], 0.3, 0.2, canvas, 0.5);
    expect(ma).toMatchObject({ x: 10.5, y: 10 });
    expect(mb).toMatchObject({ x: 50.5, y: 30 });
  });

  it('meratakan terhadap kotak pembatas', () => {
    expect(alignBoxes([a, b], 'left').map((x) => x.x)).toEqual([10, 10]);
    expect(alignBoxes([a, b], 'right').map((x) => x.x)).toEqual([40, 50]);
    expect(alignBoxes([a, b], 'center').map((x) => x.x)).toEqual([25, 30]);
    expect(alignBoxes([a, b], 'top').map((x) => x.y)).toEqual([10, 10]);
    expect(alignBoxes([a, b], 'bottom').map((x) => x.y)).toEqual([30, 30]);
    expect(alignBoxes([a, b], 'middle').map((x) => x.y)).toEqual([20, 20]);
    expect(alignBoxes([a, b], 'left')[0]).toMatchObject({ w: 20, h: 10 });
  });
});

describe('panduan penyejajaran', () => {
  const canvas = { w: 100, h: 60 };
  const other = { x: 40, y: 20, w: 20, h: 10 };
  const t = guideTargets([other], canvas);

  it('sasaran: tepi dan tengah kanvas dan elemen lain', () => {
    expect(t.xs).toEqual(expect.arrayContaining([0, 50, 100, 40, 50, 60]));
    expect(t.ys).toEqual(expect.arrayContaining([0, 30, 60, 20, 25, 30]));
  });

  it('geser: menempel ke tengah kanvas dalam ambang dan memberi garis', () => {
    const r = snapMoveToGuides({ x: 40.4, y: 5, w: 20, h: 5 }, t, canvas);
    expect(r.box.x).toBe(40);
    expect(r.guides).toContainEqual({ axis: 'x', pos: 40 });
    expect(r.guides).toContainEqual({ axis: 'x', pos: 50 }); // tengah kotak = tengah kanvas
  });

  it('geser: di luar ambang tidak berubah dan tanpa garis', () => {
    const box = { x: 10, y: 40, w: 8, h: 4 };
    const r = snapMoveToGuides(box, t, canvas);
    expect(r.box).toEqual(box);
    expect(r.guides).toEqual([]);
  });

  it('geser: hasil tetap di dalam kanvas', () => {
    const r = snapMoveToGuides({ x: 0.3, y: 0, w: 1, h: 1 }, guideTargets([], canvas), canvas);
    expect(r.box.x).toBeGreaterThanOrEqual(0);
  });

  it('ubah ukuran: hanya tepi yang digeser menempel, tepi lain tetap', () => {
    const r = snapResizeToGuides({ x: 10, y: 5, w: 49.5, h: 10 }, 'e', t, canvas);
    expect(r.box).toEqual({ x: 10, y: 5, w: 50, h: 10 });
    expect(r.guides).toContainEqual({ axis: 'x', pos: 60 });
  });

  it('ubah ukuran: koreksi yang membuat terlalu kecil diabaikan', () => {
    const b = { x: 39.5, y: 5, w: 1, h: 10 };
    expect(snapResizeToGuides(b, 'w', t, canvas, { w: 1, h: 1 }).box).toEqual(b);
  });
});
