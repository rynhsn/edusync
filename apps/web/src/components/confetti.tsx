'use client';

import { useEffect, useRef } from 'react';

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

/** Semburan konfeti kecil sekali jalan saat `fire` berubah jadi true; tidak tampil bila pengguna memilih gerak minimal. */
export function Confetti({ fire }: { fire: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!fire || !host || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bits = Array.from({ length: 36 }, (_, i) => {
      const el = document.createElement('span');
      const size = 5 + Math.random() * 5;
      Object.assign(el.style, {
        position: 'absolute',
        left: '50%',
        top: '40%',
        width: `${size}px`,
        height: `${size * 0.45}px`,
        background: COLORS[i % COLORS.length],
        borderRadius: '2px',
      });
      host.appendChild(el);
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 140;
      el.animate(
        [
          { transform: 'translate(-50%, 0) rotate(0)', opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist * 0.6 + 120}px) rotate(${Math.random() * 720}deg)`,
            opacity: 0,
          },
        ],
        { duration: 1100 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' },
      );
      return el;
    });
    const timer = setTimeout(() => {
      for (const b of bits) b.remove();
    }, 1900);
    return () => {
      clearTimeout(timer);
      for (const b of bits) b.remove();
    };
  }, [fire]);
  return <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 overflow-visible" />;
}

/** Benar sekali per kunci per peramban (mis. "misi selesai hari ini"); aman bila penyimpanan diblokir. */
export function firstTime(key: string): boolean {
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, '1');
    return true;
  } catch {
    return false;
  }
}
