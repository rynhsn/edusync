import type { DocumentKop, SchoolKop } from '@edusync/contracts';
import { type KopSource, kopContent } from '@/lib/kop';
import { cn } from '@/lib/utils';

const LINE: Record<SchoolKop['line'], string> = {
  single: 'border-b-2 border-solid border-black',
  double: 'border-b-[4px] border-double border-black',
  none: '',
};

/** Kop untuk halaman HTML (lembar ujian, pratinjau surat, tab Kop). Ukuran mengikuti `font-size` pembungkus. */
export function HtmlKop({
  kop,
  src,
  extra = [],
  className,
}: {
  kop: DocumentKop | SchoolKop;
  src: KopSource;
  extra?: string[];
  className?: string;
}) {
  const c = kopContent(kop, src);
  if (!c) return null;
  const img = (s: string | null) =>
    s ? (
      // biome-ignore lint/performance/noImgElement: logo kecil (jalur API atau data URL).
      <img src={s} alt="" className="size-[4.5em] shrink-0 object-contain" />
    ) : c.logo || c.second ? (
      <span aria-hidden className="size-[4.5em] shrink-0" />
    ) : null;
  return (
    <header
      className={cn(
        'flex items-center gap-[1em] pb-[0.5em] text-black',
        c.top && 'flex-col gap-[0.3em]',
        LINE[c.kop.line],
        className,
      )}
    >
      {c.top
        ? (c.logo || c.second) && (
            <div className="flex gap-[1em]">
              {c.logo && img(c.logo)}
              {c.second && img(c.second)}
            </div>
          )
        : img(c.left)}
      <div className={cn('min-w-0 flex-1 text-center leading-snug', c.kop.uppercase && 'uppercase')}>
        {c.preLines.map((l) => (
          <p key={l} className="font-semibold uppercase">
            {l}
          </p>
        ))}
        {c.kop.source === 'identity' ? (
          <>
            <p className={cn('text-[1.35em] leading-tight font-bold', c.kop.uppercaseName && 'uppercase')}>
              {src.name}
            </p>
            {c.address && <p className="text-[0.85em]">{c.address}</p>}
            {c.contact.length > 0 && <p className="text-[0.85em]">{c.contact.join(' · ')}</p>}
          </>
        ) : (
          c.customLines.map((l, i) => (
            <p
              // biome-ignore lint/suspicious/noArrayIndexKey: baris kop boleh kembar, urutan adalah identitasnya.
              key={i}
              style={{ fontSize: `${l.sizePt}pt` }}
              className={l.bold ? 'font-bold' : undefined}
            >
              {l.text}
            </p>
          ))
        )}
        {extra.map((l) => (
          <p key={l} className="text-[0.85em]">
            {l}
          </p>
        ))}
      </div>
      {c.top ? null : img(c.right)}
    </header>
  );
}
