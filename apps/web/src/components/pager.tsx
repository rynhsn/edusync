'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SelectField } from '@/components/ui/select-field';
import { cn } from '@/lib/utils';

const SIZES = [10, 25, 50, 100];

/** Potong `rows` per halaman di sisi klien. Halaman ikut mundur bila daftar menyusut (mis. setelah disaring). */
export function usePaged<T>(rows: T[], initialSize = 25) {
  const [size, setSize] = useState(initialSize);
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  return {
    rows: rows.slice((current - 1) * size, current * size),
    pager: {
      page: current,
      pages,
      size,
      total: rows.length,
      setPage,
      setSize: (s: number) => {
        setSize(s);
        setPage(1);
      },
    },
  };
}

export type PagerState = ReturnType<typeof usePaged>['pager'];

/** Navigasi halaman di bawah daftar; tidak tampil bila semua baris muat dalam ukuran terkecil. */
export function Pager({ pager, className }: { pager: PagerState; className?: string }) {
  const t = useTranslations('common');
  const { page, pages, size, total, setPage, setSize } = pager;
  if (total <= SIZES[0]!) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <nav
      aria-label={t('pagerLabel')}
      className={cn('flex flex-wrap items-center justify-between gap-3 px-1 py-2 text-sm', className)}
    >
      <div className="text-muted-foreground flex items-center gap-2">
        <span className="hidden sm:inline">{t('pagerSize')}</span>
        <SelectField
          aria-label={t('pagerSize')}
          className="h-8 w-20"
          value={String(size)}
          onChange={(e) => setSize(Number(e.target.value))}
        >
          {SIZES.map((s) => (
            <option key={s} value={String(s)}>
              {s}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground tabular-nums" aria-live="polite">
          {t('pagerRange', { from, to, total })}
        </span>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={t('pagerPrev')}
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={t('pagerNext')}
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
