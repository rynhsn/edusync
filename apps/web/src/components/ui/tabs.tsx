'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  id: string;
  label: ReactNode;
}

const tabId = (prefix: string, id: string) => `${prefix}-tab-${id}`;
const panelId = (prefix: string, id: string) => `${prefix}-panel-${id}`;

/**
 * Daftar tab (WAI-ARIA tablist). Bergulir mendatar di layar sempit; panah kiri/kanan, Home, End berpindah tab.
 * Pasangkan dengan <TabPanel> yang memakai `idPrefix` yang sama.
 */
export function Tabs({
  tabs,
  value,
  onValueChange,
  idPrefix,
  label,
  className,
}: {
  tabs: TabItem[];
  value: string;
  onValueChange: (id: string) => void;
  idPrefix: string;
  label: string;
  className?: string;
}) {
  function onKeyDown(e: React.KeyboardEvent) {
    const i = tabs.findIndex((x) => x.id === value);
    const next =
      e.key === 'ArrowRight'
        ? (i + 1) % tabs.length
        : e.key === 'ArrowLeft'
          ? (i - 1 + tabs.length) % tabs.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? tabs.length - 1
              : -1;
    const target = tabs[next];
    if (!target) return;
    e.preventDefault();
    onValueChange(target.id);
    document.getElementById(tabId(idPrefix, target.id))?.focus();
  }

  return (
    <div className={cn('max-w-full overflow-x-auto', className)}>
      {/* biome-ignore lint/a11y/useSemanticElements: pola tablist WAI-ARIA; tidak ada elemen HTML setara. */}
      <div
        role="tablist"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="bg-muted flex w-max gap-1 rounded-xl p-1"
      >
        {tabs.map((tab) => {
          const active = tab.id === value;
          return (
            <button
              key={tab.id}
              id={tabId(idPrefix, tab.id)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={panelId(idPrefix, tab.id)}
              tabIndex={active ? 0 : -1}
              onClick={() => onValueChange(tab.id)}
              className={cn(
                'focus-visible:ring-ring/50 rounded-lg px-4 py-1.5 text-sm font-medium whitespace-nowrap outline-none transition-all focus-visible:ring-3',
                active
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Panel tab. Tetap terpasang saat tidak aktif (hanya disembunyikan) agar isian yang belum disimpan tidak hilang. */
export function TabPanel({
  id,
  value,
  idPrefix,
  className,
  children,
}: {
  id: string;
  value: string;
  idPrefix: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={panelId(idPrefix, id)}
      aria-labelledby={tabId(idPrefix, id)}
      hidden={id !== value}
      className={className}
    >
      {children}
    </div>
  );
}
