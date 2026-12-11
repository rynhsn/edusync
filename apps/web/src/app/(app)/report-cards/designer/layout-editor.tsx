'use client';

import { REPORT_PAPER_SIZES, type ReportKop, type ReportLayout } from '@edusync/contracts';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { cn } from '@/lib/utils';

/** Bagian tata letak yang sama pada kedua dokumen. */
export interface CommonLayout {
  paperSize: ReportLayout['paperSize'];
  marginMm: number;
  fontSizePt: number;
  kop: ReportKop;
  blocks: { key: string; visible: boolean; title: string | null }[];
  signatures: ReportLayout['signatures'];
}

/** Pindahkan elemen `from` ke posisi `to`. */
export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Card className="gap-3 p-4">
      <div>
        <h2 className="font-heading font-semibold">{title}</h2>
        {hint && <p className="text-muted-foreground text-sm">{hint}</p>}
      </div>
      {children}
    </Card>
  );
}

function Check({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}

/**
 * Daftar yang bisa diurutkan dengan seret (tetikus) atau tombol naik/turun (keyboard, layar sentuh). `render` mengisi
 * isi tiap baris.
 */
export function OrderList<T extends { key: string }>({
  items,
  onChange,
  label,
  render,
}: {
  items: T[];
  onChange: (next: T[]) => void;
  label: (item: T) => string;
  render: (item: T, i: number) => ReactNode;
}) {
  const t = useTranslations('reportDesigner');
  const [drag, setDrag] = useState<number | null>(null);
  return (
    <ol className="grid gap-2">
      {items.map((item, i) => (
        <li
          key={item.key}
          draggable
          onDragStart={() => setDrag(i)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (drag !== null) onChange(move(items, drag, i));
            setDrag(null);
          }}
          onDragEnd={() => setDrag(null)}
          className={cn('bg-card flex items-start gap-2 rounded-lg border p-2', drag === i && 'opacity-50')}
        >
          <GripVertical className="text-muted-foreground mt-2 size-4 shrink-0 cursor-grab" aria-hidden />
          <div className="min-w-0 flex-1">{render(item, i)}</div>
          <div className="flex shrink-0 gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8"
              disabled={i === 0}
              aria-label={t('moveUp', { name: label(item) })}
              onClick={() => onChange(move(items, i, i - 1))}
            >
              <ArrowUp className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8"
              disabled={i === items.length - 1}
              aria-label={t('moveDown', { name: label(item) })}
              onClick={() => onChange(move(items, i, i + 1))}
            >
              <ArrowDown className="size-4" />
            </Button>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Kertas, kop, urutan blok, dan penanda tangan. `extra` disisipkan setelah blok (pengaturan tabel nilai). */
export function LayoutEditor<L extends CommonLayout>({
  value,
  onChange,
  idPrefix,
  hasLogo,
  blockHint,
  extra,
}: {
  value: L;
  onChange: (next: L) => void;
  idPrefix: string;
  hasLogo: boolean;
  /** Catatan tambahan per blok (mis. blok yang juga butuh sakelar di pengaturan rapor). */
  blockHint?: (key: string) => string | undefined;
  extra?: ReactNode;
}) {
  const t = useTranslations('reportDesigner');
  const set = (patch: Partial<CommonLayout>) => onChange({ ...value, ...patch });
  const kop = value.kop;
  const setKop = (patch: Partial<ReportKop>) => set({ kop: { ...kop, ...patch } });
  const id = (s: string) => `${idPrefix}-${s}`;

  return (
    <div className="grid gap-4">
      <Section title={t('paper')}>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor={id('paper')}>{t('paperSize')}</Label>
            <SelectField
              id={id('paper')}
              value={value.paperSize}
              onChange={(e) => set({ paperSize: e.target.value as CommonLayout['paperSize'] })}
            >
              {REPORT_PAPER_SIZES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={id('margin')}>{t('margin')}</Label>
            <SelectField
              id={id('margin')}
              value={String(value.marginMm)}
              onChange={(e) => set({ marginMm: Number(e.target.value) })}
            >
              {[8, 10, 12, 14, 16, 18, 20, 25, 30].map((m) => (
                <option key={m} value={m}>
                  {m} mm
                </option>
              ))}
            </SelectField>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={id('font')}>{t('fontSize')}</Label>
            <SelectField
              id={id('font')}
              value={String(value.fontSizePt)}
              onChange={(e) => set({ fontSizePt: Number(e.target.value) })}
            >
              {[7, 8, 9, 10, 11, 12].map((f) => (
                <option key={f} value={f}>
                  {f} pt
                </option>
              ))}
            </SelectField>
          </div>
        </div>
      </Section>

      <Section title={t('kop')}>
        <Check
          id={id('kop')}
          label={t('kopEnabled')}
          checked={kop.enabled}
          onChange={(v) => setKop({ enabled: v })}
        />
        {kop.enabled && (
          <>
            <Check
              id={id('logo')}
              label={hasLogo ? t('kopLogo') : t('kopLogoMissing')}
              checked={kop.showLogo}
              onChange={(v) => setKop({ showLogo: v })}
            />
            <div className="grid gap-1.5">
              <Label htmlFor={id('pre')}>{t('kopPreLines')}</Label>
              <textarea
                id={id('pre')}
                rows={2}
                className="border-input bg-background rounded-md border px-3 py-2 text-sm"
                value={kop.preLines.join('\n')}
                onChange={(e) => setKop({ preLines: e.target.value.split('\n').slice(0, 3) })}
              />
              <p className="text-muted-foreground text-xs">{t('kopPreLinesHint')}</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={id('source')}>{t('kopSource')}</Label>
              <SelectField
                id={id('source')}
                value={kop.source}
                onChange={(e) => setKop({ source: e.target.value as ReportKop['source'] })}
              >
                <option value="identity">{t('kopSourceIdentity')}</option>
                <option value="custom">{t('kopSourceCustom')}</option>
              </SelectField>
            </div>
            {kop.source === 'identity' ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {(['address', 'phone', 'fax', 'email', 'website'] as const).map((k) => (
                  <Check
                    key={k}
                    id={id(`show-${k}`)}
                    label={t(`kopShow_${k}`)}
                    checked={kop.show[k]}
                    onChange={(v) => setKop({ show: { ...kop.show, [k]: v } })}
                  />
                ))}
              </div>
            ) : (
              <div className="grid gap-2">
                {kop.customLines.map((l, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: baris kop boleh kembar, urutan adalah identitasnya.
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <Input
                      aria-label={t('kopLineText', { n: i + 1 })}
                      className="min-w-48 flex-1"
                      maxLength={160}
                      value={l.text}
                      onChange={(e) =>
                        setKop({
                          customLines: kop.customLines.map((x, j) =>
                            j === i ? { ...x, text: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <SelectField
                      aria-label={t('kopSize', { n: i + 1 })}
                      className="w-24"
                      value={String(l.sizePt)}
                      onChange={(e) =>
                        setKop({
                          customLines: kop.customLines.map((x, j) =>
                            j === i ? { ...x, sizePt: Number(e.target.value) } : x,
                          ),
                        })
                      }
                    >
                      {[8, 9, 10, 11, 12, 14, 16, 18, 20].map((s) => (
                        <option key={s} value={s}>
                          {s} pt
                        </option>
                      ))}
                    </SelectField>
                    <Check
                      id={id(`bold-${i}`)}
                      label={t('kopBold')}
                      checked={l.bold}
                      onChange={(v) =>
                        setKop({
                          customLines: kop.customLines.map((x, j) => (j === i ? { ...x, bold: v } : x)),
                        })
                      }
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      aria-label={t('kopRemove', { n: i + 1 })}
                      onClick={() => setKop({ customLines: kop.customLines.filter((_, j) => j !== i) })}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
                {kop.customLines.length < 6 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-fit"
                    onClick={() =>
                      setKop({
                        customLines: [
                          ...kop.customLines,
                          {
                            text: '',
                            bold: kop.customLines.length === 0,
                            sizePt: kop.customLines.length ? 10 : 14,
                          },
                        ],
                      })
                    }
                  >
                    <Plus className="size-4" /> {t('kopAddLine')}
                  </Button>
                )}
              </div>
            )}
            <div className="grid max-w-xs gap-1.5">
              <Label htmlFor={id('line')}>{t('kopLine')}</Label>
              <SelectField
                id={id('line')}
                value={kop.line}
                onChange={(e) => setKop({ line: e.target.value as ReportKop['line'] })}
              >
                <option value="single">{t('kopLine_single')}</option>
                <option value="double">{t('kopLine_double')}</option>
                <option value="none">{t('kopLine_none')}</option>
              </SelectField>
            </div>
          </>
        )}
      </Section>

      <Section title={t('blocks')} hint={t('blocksHint')}>
        <OrderList
          items={value.blocks}
          onChange={(blocks) => set({ blocks })}
          label={(b) => t(`block_${b.key}` as 'block_title')}
          render={(b, i) => {
            const patch = (p: Partial<CommonLayout['blocks'][number]>) =>
              set({ blocks: value.blocks.map((x, j) => (j === i ? { ...x, ...p } : x)) });
            const name = t(`block_${b.key}` as 'block_title');
            const hint = blockHint?.(b.key);
            return (
              <div className="grid gap-2">
                <Check
                  id={id(`block-${b.key}`)}
                  label={name}
                  checked={b.visible}
                  onChange={(v) => patch({ visible: v })}
                />
                {b.visible && b.key !== 'signatures' && (
                  <Input
                    aria-label={t('blockTitle', { name })}
                    placeholder={t('blockTitlePlaceholder')}
                    maxLength={120}
                    value={b.title ?? ''}
                    onChange={(e) => patch({ title: e.target.value || null })}
                  />
                )}
                {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
              </div>
            );
          }}
        />
      </Section>

      {extra}

      <Section title={t('signers')} hint={t('signersHint')}>
        <OrderList
          items={value.signatures}
          onChange={(signatures) => set({ signatures })}
          label={(s) => t(`signer_${s.key}`)}
          render={(s, i) => {
            const name = t(`signer_${s.key}`);
            const patch = (p: Partial<CommonLayout['signatures'][number]>) =>
              set({ signatures: value.signatures.map((x, j) => (j === i ? { ...x, ...p } : x)) });
            return (
              <div className="grid gap-2">
                <Check
                  id={id(`sign-${s.key}`)}
                  label={name}
                  checked={s.visible}
                  onChange={(v) => patch({ visible: v })}
                />
                {s.visible && (
                  <Input
                    aria-label={t('signerLabel', { name })}
                    placeholder={name}
                    maxLength={60}
                    value={s.label ?? ''}
                    onChange={(e) => patch({ label: e.target.value || null })}
                  />
                )}
              </div>
            );
          }}
        />
      </Section>
    </div>
  );
}
