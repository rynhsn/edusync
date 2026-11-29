'use client';

import type { CardData, CardElement, CardField } from '@edusync/contracts';
import { useEffect, useRef, useState } from 'react';
import { boxOf, minSizeOf } from '@/lib/cards/elements';
import {
  type Box,
  GRID_MM,
  type GuideLine,
  guideTargets,
  HANDLES,
  type Handle,
  idsInRect,
  moveGroup,
  rectFromPoints,
  resizeBox,
  snapMoveToGuides,
  snapResizeToGuides,
  unionBox,
} from '@/lib/cards/geometry';
import { cn } from '@/lib/utils';
import { ElementPreview } from '../element-preview';
import type { CardEditor, EditorDoc } from './use-card-editor';

const HANDLE_POS: Record<Handle, string> = {
  nw: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize',
  n: 'left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize',
  ne: 'right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize',
  e: 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
  se: 'right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize',
  s: 'left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-ns-resize',
  sw: 'left-0 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize',
  w: 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
};

interface Props {
  editor: CardEditor;
  /** px per mm. */
  scale: number;
  snap: boolean;
  /** Tempel ke tepi/tengah elemen lain dan kanvas (panduan penyejajaran). */
  snapObjects: boolean;
  sample: boolean;
  data: CardData;
  backgroundUrl: string | null;
  fieldLabel: (field: CardField) => string;
  ariaLabel: string;
}

/** Kanvas bergambar dalam mm yang dikali skala; elemen bisa dipilih (satu atau banyak, juga dengan kotak pilihan), digeser, dan diubah ukurannya dengan pointer. */
export function EditorCanvas({
  editor,
  scale,
  snap,
  snapObjects,
  sample,
  data,
  backgroundUrl,
  fieldLabel,
  ariaLabel,
}: Props) {
  const { doc, selectedIds } = editor;
  const { widthMm, heightMm, elements } = doc.layout;
  const [marquee, setMarquee] = useState<Box | null>(null);
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  /** Pasang pendengar pointer pada jendela untuk satu gestur; `onMove` menerima gerak, `onEnd` dipanggil saat selesai. */
  function track(onMove: (e: PointerEvent) => void, onEnd: () => void) {
    const finish = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      cleanup.current = null;
      onEnd();
    };
    cleanup.current?.();
    cleanup.current = finish;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }

  function startDrag(event: React.PointerEvent, el: CardElement, mode: 'move' | Handle) {
    if (event.button !== 0 || !el.id) return;
    event.stopPropagation();
    const id = el.id;
    if (mode === 'move' && (event.shiftKey || event.ctrlKey || event.metaKey)) {
      editor.toggle(id);
      return;
    }
    // Menyeret salah satu elemen dalam pilihan banyak menggeser semuanya; selain itu hanya elemen ini.
    const inGroup = mode === 'move' && selectedIds.length > 1 && selectedIds.includes(id);
    if (!inGroup) editor.select(id);
    const base: EditorDoc = editor.docRef.current;
    const ids = inGroup ? selectedIds : [id];
    const origs = ids.map((i) => boxOf(base.layout.elements.find((x) => x.id === i) as CardElement));
    const min = minSizeOf(el);
    const startX = event.clientX;
    const startY = event.clientY;
    const canvas = { w: widthMm, h: heightMm };
    const targets = guideTargets(
      base.layout.elements.filter((x) => !x.id || !ids.includes(x.id)).map(boxOf),
      canvas,
    );
    let moved = false;

    const onMove = (e: PointerEvent) => {
      const grid = snap && !e.altKey ? GRID_MM : 0;
      const dx = (e.clientX - startX) / scale;
      const dy = (e.clientY - startY) / scale;
      if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) < 2) return;
      moved = true;
      let boxes =
        mode === 'move'
          ? moveGroup(origs, dx, dy, canvas, grid)
          : [resizeBox(origs[0] as Box, mode, dx, dy, canvas, grid, min)];
      // Panduan penyejajaran; Alt mematikannya (sama seperti grid).
      if (snapObjects && !e.altKey) {
        if (mode === 'move') {
          const u = unionBox(boxes) as Box;
          const r = snapMoveToGuides(u, targets, canvas);
          const ox = r.box.x - u.x;
          const oy = r.box.y - u.y;
          boxes = boxes.map((b) => ({ ...b, x: b.x + ox, y: b.y + oy }));
          setGuides(r.guides);
        } else {
          const r = snapResizeToGuides(boxes[0] as Box, mode, targets, canvas, min);
          boxes = [r.box];
          setGuides(r.guides);
        }
      } else setGuides([]);
      const byId = new Map(ids.map((i, n) => [i, boxes[n] as Box]));
      editor.transient((d) => ({
        ...d,
        layout: {
          ...d.layout,
          elements: d.layout.elements.map((x) => {
            const box = x.id ? byId.get(x.id) : undefined;
            return box ? ({ ...x, ...box } as CardElement) : x;
          }),
        },
      }));
    };
    track(onMove, () => {
      setGuides([]);
      if (moved) editor.commit(base);
      // Klik tanpa geser pada anggota pilihan banyak: pilihan menyempit ke elemen itu.
      else if (inGroup) editor.select(id);
    });
  }

  /** Seret di area kosong: kotak pilihan; Shift/Ctrl menambah ke pilihan yang ada. Klik kosong membatalkan pilihan. */
  function startMarquee(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const keep = additive ? selectedIds : [];
    if (!additive) editor.select(null);
    const bounds = event.currentTarget.getBoundingClientRect();
    const toMm = (e: { clientX: number; clientY: number }) => ({
      x: (e.clientX - bounds.left) / scale,
      y: (e.clientY - bounds.top) / scale,
    });
    const from = toMm(event);
    const items = editor.docRef.current.layout.elements.flatMap((x) =>
      x.id ? [{ id: x.id, box: boxOf(x) }] : [],
    );
    let moved = false;
    const onMove = (e: PointerEvent) => {
      if (!moved && Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < 3) return;
      moved = true;
      const to = toMm(e);
      const rect = rectFromPoints(from.x, from.y, to.x, to.y);
      setMarquee(rect);
      editor.setSelection([...new Set([...keep, ...idsInRect(items, rect)])]);
    };
    track(onMove, () => setMarquee(null));
  }

  return (
    <div
      role="application"
      aria-label={ariaLabel}
      className="relative shrink-0 bg-white shadow-md ring-1 ring-black/15"
      style={{ width: widthMm * scale, height: heightMm * scale, touchAction: 'none' }}
      onPointerDown={startMarquee}
    >
      {backgroundUrl && (
        // biome-ignore lint/performance/noImgElement: gambar privat per sekolah, bukan aset statis
        <img
          src={backgroundUrl}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full select-none"
          style={{ objectFit: 'cover' }}
        />
      )}
      {snap && scale >= 5 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: 'radial-gradient(circle, #000 0.6px, transparent 0.8px)',
            backgroundSize: `${scale * 2}px ${scale * 2}px`,
          }}
        />
      )}
      {elements.map((el) => {
        const selected = !!el.id && selectedIds.includes(el.id);
        const flat = el.w === 0 || el.h === 0;
        // Garis tipis diberi area sentuh yang cukup besar.
        const pad = flat ? 4 : 0;
        return (
          // biome-ignore lint/a11y/useSemanticElements: kotak elemen digeser dengan pointer; papan ketik dipasang pada kanvas
          <div
            key={el.id}
            role="button"
            tabIndex={-1}
            aria-label={el.type}
            aria-pressed={selected}
            data-selected={selected || undefined}
            className={cn(
              'absolute cursor-move select-none',
              selected
                ? 'outline-primary outline-1 outline-offset-0 outline-dashed'
                : 'hover:outline-primary/50 hover:outline-1 hover:outline-dashed',
            )}
            style={{
              left: el.x * scale - pad,
              top: el.y * scale - pad,
              width: el.w * scale + pad * 2,
              height: el.h * scale + pad * 2,
            }}
            onPointerDown={(e) => startDrag(e, el, 'move')}
          >
            <div
              className="pointer-events-none absolute"
              style={{ left: pad, top: pad, width: el.w * scale, height: el.h * scale }}
            >
              <ElementPreview el={el} data={data} scale={scale} sample={sample} fieldLabel={fieldLabel} />
            </div>
            {selected &&
              selectedIds.length === 1 &&
              HANDLES.map((h) => {
                // Pegangan sumbu yang terkunci (garis lurus) tidak ditampilkan.
                if (el.w === 0 && h.includes('e')) return null;
                if (el.w === 0 && h.includes('w')) return null;
                if (el.h === 0 && h.includes('n')) return null;
                if (el.h === 0 && h.includes('s')) return null;
                return (
                  <span
                    key={h}
                    onPointerDown={(e) => startDrag(e, el, h)}
                    className={cn(
                      'bg-primary absolute size-2.5 rounded-sm border border-white',
                      HANDLE_POS[h],
                    )}
                  />
                );
              })}
          </div>
        );
      })}
      {guides.map((g) => (
        <div
          key={`${g.axis}-${g.pos}`}
          aria-hidden
          data-guide={g.axis}
          className="pointer-events-none absolute bg-fuchsia-500"
          style={
            g.axis === 'x'
              ? { left: g.pos * scale - 0.5, top: 0, width: 1, height: '100%' }
              : { top: g.pos * scale - 0.5, left: 0, height: 1, width: '100%' }
          }
        />
      ))}
      {marquee && (
        <div
          aria-hidden
          className="border-primary bg-primary/10 pointer-events-none absolute border"
          style={{
            left: marquee.x * scale,
            top: marquee.y * scale,
            width: marquee.w * scale,
            height: marquee.h * scale,
          }}
        />
      )}
    </div>
  );
}
