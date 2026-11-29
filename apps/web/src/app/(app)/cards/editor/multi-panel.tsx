'use client';

import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  Copy,
  Trash2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import type { OrderMove } from '@/lib/cards/elements';
import type { AlignMode } from '@/lib/cards/geometry';

const ALIGN = [
  { mode: 'left', icon: AlignStartVertical },
  { mode: 'center', icon: AlignCenterVertical },
  { mode: 'right', icon: AlignEndVertical },
  { mode: 'top', icon: AlignStartHorizontal },
  { mode: 'middle', icon: AlignCenterHorizontal },
  { mode: 'bottom', icon: AlignEndHorizontal },
] as const;

const ORDER = [
  { move: 'front', key: 'toFront', icon: ArrowUpToLine },
  { move: 'forward', key: 'forward', icon: ChevronUp },
  { move: 'backward', key: 'backward', icon: ChevronDown },
  { move: 'back', key: 'toBack', icon: ArrowDownToLine },
] as const;

/** Ringkasan dan aksi massal saat lebih dari satu elemen terpilih. */
export function MultiPanel({
  count,
  onAlign,
  onOrder,
  onDuplicate,
  onDelete,
}: {
  count: number;
  onAlign: (mode: AlignMode) => void;
  onOrder: (move: OrderMove) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('cards.props');
  const te = useTranslations('cards.editor');
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold">{te('multiSelected', { count })}</h3>
        <div className="flex items-center gap-0.5">
          {ORDER.map(({ move, key, icon: Icon }) => (
            <Button
              key={move}
              size="icon-sm"
              variant="ghost"
              aria-label={t(key)}
              onClick={() => onOrder(move)}
            >
              <Icon className="size-4" />
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-1.5">
        <span className="text-xs font-medium">{te('align')}</span>
        <div className="flex flex-wrap items-center gap-0.5">
          {ALIGN.map(({ mode, icon: Icon }) => (
            <Button
              key={mode}
              size="icon-sm"
              variant="outline"
              aria-label={te(`align_${mode}`)}
              onClick={() => onAlign(mode)}
            >
              <Icon className="size-4" />
            </Button>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" onClick={onDuplicate}>
          <Copy className="size-4" /> {t('duplicate')}
        </Button>
        <Button variant="outline" size="sm" className="text-destructive flex-1" onClick={onDelete}>
          <Trash2 className="size-4" /> {t('delete')}
        </Button>
      </div>
    </div>
  );
}
