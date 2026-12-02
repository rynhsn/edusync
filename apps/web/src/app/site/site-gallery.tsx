'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface GalleryPhoto {
  id: string;
  url: string;
  caption: string | null;
}

/** Teks dari server; penanda {caption}, {n}, {current}, {total} diisi di sini. */
export interface GalleryLabels {
  dialog: string;
  close: string;
  prev: string;
  next: string;
  counter: string;
  open: string;
  openN: string;
}

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

const roundBtn =
  'absolute grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none';

/**
 * Kisi foto dengan penampil dialog. Dialog asli (showModal) memberi fokus terkurung, Esc, dan latar inert;
 * panah kiri/kanan berpindah foto, fokus kembali ke foto yang dibuka saat ditutup.
 */
export function SiteGallery({ photos, labels }: { photos: GalleryPhoto[]; labels: GalleryLabels }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const total = photos.length;
  const photo = index === null ? null : photos[index];

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (index !== null && !d.open) d.showModal();
    if (index === null && d.open) d.close();
  }, [index]);

  const step = (by: number) => setIndex((i) => (i === null ? i : (i + by + total) % total));

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={(e) => {
                opener.current = e.currentTarget;
                setIndex(i);
              }}
              aria-label={
                p.caption ? fill(labels.open, { caption: p.caption }) : fill(labels.openN, { n: i + 1 })
              }
              className="site-card group block aspect-square w-full cursor-zoom-in overflow-hidden !rounded-2xl p-0 focus-visible:ring-2 focus-visible:ring-[var(--sa)] focus-visible:outline-none"
            >
              {/* biome-ignore lint/performance/noImgElement: foto dari API sendiri, ukuran tidak diketahui. */}
              <img
                src={p.url}
                alt={p.caption ?? ''}
                loading="lazy"
                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>
            {p.caption && <p className="text-muted-foreground mt-1.5 line-clamp-2 text-sm">{p.caption}</p>}
          </li>
        ))}
      </ul>
      <dialog
        ref={ref}
        aria-label={labels.dialog}
        onClose={() => {
          setIndex(null);
          opener.current?.focus();
        }}
        onClick={(e) => e.target === e.currentTarget && setIndex(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') step(-1);
          else if (e.key === 'ArrowRight') step(1);
        }}
        className="m-auto size-full max-h-dvh max-w-none bg-transparent p-0 backdrop:bg-black/85"
      >
        {photo && (
          <figure className="grid size-full grid-rows-[minmax(0,1fr)_auto] place-items-center gap-3 p-4 text-white sm:p-10">
            {/* biome-ignore lint/performance/noImgElement: foto dari API sendiri. */}
            <img
              src={photo.url}
              alt={photo.caption ?? ''}
              className="max-h-full max-w-full rounded-lg object-contain"
            />
            <figcaption className="max-w-2xl text-center text-sm text-pretty">
              {photo.caption && <span className="block text-base">{photo.caption}</span>}
              <span className="text-white/70">
                {fill(labels.counter, { current: (index ?? 0) + 1, total })}
              </span>
            </figcaption>
          </figure>
        )}
        <button
          type="button"
          onClick={() => setIndex(null)}
          aria-label={labels.close}
          className={`${roundBtn} top-3 right-3`}
        >
          <X className="size-6" aria-hidden />
        </button>
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={labels.prev}
              className={`${roundBtn} top-1/2 left-3 -translate-y-1/2`}
            >
              <ChevronLeft className="size-6" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={labels.next}
              className={`${roundBtn} top-1/2 right-3 -translate-y-1/2`}
            >
              <ChevronRight className="size-6" aria-hidden />
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
