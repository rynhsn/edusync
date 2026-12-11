'use client';

import { REPORT_FONTS, REPORT_PAPER_SIZES, type ReportKop, type ReportLayout } from '@edusync/contracts';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { KopEditor } from '@/components/kop-editor';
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
  fontFamily: ReportLayout['fontFamily'];
  uppercaseTitles: boolean;
  tableHeaderBg: string;
  tableHeaderText: string;
  customTables: ReportLayout['customTables'];
  kop: ReportKop;
  blocks: { key: string; visible: boolean; title: string | null }[];
  identity: { columns: 1 | 2; fields: { key: string; visible: boolean; label: string | null }[] };
  signatures: ReportLayout['signatures'];
}

type Table = ReportLayout['customTables'][number];
const FONT_KEY = { Helvetica: 'fontHelvetica', 'Times-Roman': 'fontTimes', Courier: 'fontCourier' } as const;

/** Isi tabel buatan: kolom (judul + lebar) dan baris sel. */
function CustomTableEditor({ table, onChange }: { table: Table; onChange: (t: Table) => void }) {
  const t = useTranslations('reportDesigner');
  const cols = table.columns;
  return (
    <div className="grid gap-2">
      <p className="text-muted-foreground text-xs">{t('tableColumns')}</p>
      {cols.map((c, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: kolom boleh berjudul sama, urutan adalah identitasnya.
        <div key={i} className="flex items-center gap-2">
          <Input
            aria-label={t('columnHeading', { n: i + 1 })}
            maxLength={60}
            value={c.heading}
            onChange={(e) =>
              onChange({
                ...table,
                columns: cols.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)),
              })
            }
          />
          <SelectField
            aria-label={t('colWidth', { name: c.heading || String(i + 1) })}
            className="w-28"
            value={String(c.weight)}
            onChange={(e) =>
              onChange({
                ...table,
                columns: cols.map((x, j) => (j === i ? { ...x, weight: Number(e.target.value) } : x)),
              })
            }
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((w) => (
              <option key={w} value={w}>
                {t('widthOption', { n: w })}
              </option>
            ))}
          </SelectField>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8"
            disabled={cols.length === 1}
            aria-label={t('removeColumn', { n: i + 1 })}
            onClick={() =>
              onChange({
                ...table,
                columns: cols.filter((_, j) => j !== i),
                rows: table.rows.map((r) => r.filter((_, j) => j !== i)),
              })
            }
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      {cols.length < 6 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => onChange({ ...table, columns: [...cols, { heading: '', weight: 3 }] })}
        >
          <Plus className="size-4" /> {t('addColumn')}
        </Button>
      )}
      <p className="text-muted-foreground text-xs">{t('tableRows')}</p>
      {table.rows.map((r, ri) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: baris isian tidak punya id.
        <div key={ri} className="flex items-center gap-2">
          {cols.map((_, ci) => (
            <Input
              // biome-ignore lint/suspicious/noArrayIndexKey: sel mengikuti urutan kolom.
              key={ci}
              aria-label={t('cell', { r: ri + 1, c: ci + 1 })}
              maxLength={300}
              value={r[ci] ?? ''}
              onChange={(e) =>
                onChange({
                  ...table,
                  rows: table.rows.map((x, j) =>
                    j === ri ? cols.map((__, k) => (k === ci ? e.target.value : (x[k] ?? ''))) : x,
                  ),
                })
              }
            />
          ))}
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-8 shrink-0"
            aria-label={t('removeRow', { n: ri + 1 })}
            onClick={() => onChange({ ...table, rows: table.rows.filter((_, j) => j !== ri) })}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      {table.rows.length < 30 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => onChange({ ...table, rows: [...table.rows, cols.map(() => '')] })}
        >
          <Plus className="size-4" /> {t('addRow')}
        </Button>
      )}
    </div>
  );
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
  before,
}: {
  value: L;
  onChange: (next: L) => void;
  idPrefix: string;
  hasLogo: boolean;
  /** Catatan tambahan per blok (mis. blok yang juga butuh sakelar di pengaturan rapor). */
  blockHint?: (key: string) => string | undefined;
  extra?: ReactNode;
  /** Disisipkan paling atas (pengaturan isi dokumen). */
  before?: ReactNode;
}) {
  const t = useTranslations('reportDesigner');
  const set = (patch: Partial<CommonLayout>) => onChange({ ...value, ...patch });
  const kop = value.kop;
  const id = (s: string) => `${idPrefix}-${s}`;
  const blockName = (b: CommonLayout['blocks'][number]) =>
    b.key.startsWith('custom:') ? b.title || t('customTable') : t(`block_${b.key}` as 'block_title');

  return (
    <div className="grid gap-4">
      {before}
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
          <div className="grid gap-1.5">
            <Label htmlFor={id('family')}>{t('fontFamily')}</Label>
            <SelectField
              id={id('family')}
              value={value.fontFamily}
              onChange={(e) => set({ fontFamily: e.target.value as CommonLayout['fontFamily'] })}
            >
              {REPORT_FONTS.map((f) => (
                <option key={f} value={f}>
                  {t(FONT_KEY[f])}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={id('head-bg')}>{t('headerBg')}</Label>
            <Input
              id={id('head-bg')}
              type="color"
              className="h-9 p-1"
              value={value.tableHeaderBg}
              onChange={(e) => set({ tableHeaderBg: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={id('head-fg')}>{t('headerText')}</Label>
            <Input
              id={id('head-fg')}
              type="color"
              className="h-9 p-1"
              value={value.tableHeaderText}
              onChange={(e) => set({ tableHeaderText: e.target.value.toUpperCase() })}
            />
          </div>
        </div>
        <Check
          id={id('caps-titles')}
          label={t('uppercaseTitles')}
          checked={value.uppercaseTitles}
          onChange={(v) => set({ uppercaseTitles: v })}
        />
      </Section>

      <Section title={t('kop')}>
        <KopEditor value={kop} onChange={(k) => set({ kop: k })} idPrefix={idPrefix} hasLogo={hasLogo} />
      </Section>

      <Section title={t('identity')} hint={t('identityHint')}>
        <div className="grid max-w-xs gap-1.5">
          <Label htmlFor={id('id-cols')}>{t('identityColumns')}</Label>
          <SelectField
            id={id('id-cols')}
            value={String(value.identity.columns)}
            onChange={(e) =>
              set({ identity: { ...value.identity, columns: Number(e.target.value) === 2 ? 2 : 1 } })
            }
          >
            <option value="1">{t('identityCols_1')}</option>
            <option value="2">{t('identityCols_2')}</option>
          </SelectField>
        </div>
        <OrderList
          items={value.identity.fields}
          onChange={(fields) => set({ identity: { ...value.identity, fields } })}
          label={(f) => t(`idField_${f.key}` as 'idField_name')}
          render={(f, i) => {
            const name = t(`idField_${f.key}` as 'idField_name');
            const patch = (p: Partial<CommonLayout['identity']['fields'][number]>) =>
              set({
                identity: {
                  ...value.identity,
                  fields: value.identity.fields.map((x, j) => (j === i ? { ...x, ...p } : x)),
                },
              });
            return (
              <div className="grid gap-2">
                <Check
                  id={id(`idf-${f.key}`)}
                  label={name}
                  checked={f.visible}
                  onChange={(v) => patch({ visible: v })}
                />
                {f.visible && (
                  <Input
                    aria-label={t('idFieldLabel', { name })}
                    placeholder={t('blockTitlePlaceholder')}
                    maxLength={40}
                    value={f.label ?? ''}
                    onChange={(e) => patch({ label: e.target.value || null })}
                  />
                )}
              </div>
            );
          }}
        />
      </Section>

      <Section title={t('blocks')} hint={t('blocksHint')}>
        <OrderList
          items={value.blocks}
          onChange={(blocks) => set({ blocks })}
          label={(b) => blockName(b)}
          render={(b, i) => {
            const patch = (p: Partial<CommonLayout['blocks'][number]>) =>
              set({ blocks: value.blocks.map((x, j) => (j === i ? { ...x, ...p } : x)) });
            const name = blockName(b);
            const hint = blockHint?.(b.key);
            const table = value.customTables.find((x) => `custom:${x.id}` === b.key);
            if (table)
              return (
                <div className="grid gap-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={id(`block-${b.key}`)}
                      checked={b.visible}
                      aria-label={t('customTableShow', { name })}
                      onCheckedChange={(v) => patch({ visible: v === true })}
                    />
                    <Input
                      aria-label={t('blockTitle', { name: t('customTable') })}
                      placeholder={t('customTableTitlePlaceholder')}
                      maxLength={120}
                      value={b.title ?? ''}
                      onChange={(e) => patch({ title: e.target.value || null })}
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 shrink-0"
                      aria-label={t('removeTable', { name })}
                      onClick={() =>
                        set({
                          blocks: value.blocks.filter((x) => x.key !== b.key),
                          customTables: value.customTables.filter((x) => x.id !== table.id),
                        })
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  {b.visible && (
                    <CustomTableEditor
                      table={table}
                      onChange={(next) =>
                        set({ customTables: value.customTables.map((x) => (x.id === table.id ? next : x)) })
                      }
                    />
                  )}
                </div>
              );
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
        {value.customTables.length < 5 && (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => {
              const tid = Date.now().toString(36).slice(-8);
              const sign = value.blocks.findIndex((x) => x.key === 'signatures');
              const blocks = [...value.blocks];
              // Tabel baru diletakkan tepat sebelum tanda tangan.
              blocks.splice(sign < 0 ? blocks.length : sign, 0, {
                key: `custom:${tid}`,
                visible: true,
                title: null,
              });
              set({
                blocks,
                customTables: [
                  ...value.customTables,
                  {
                    id: tid,
                    columns: [
                      { heading: '', weight: 1 },
                      { heading: '', weight: 4 },
                    ],
                    rows: [['', '']],
                  },
                ],
              });
            }}
          >
            <Plus className="size-4" /> {t('addTable')}
          </Button>
        )}
        <p className="text-muted-foreground text-xs">{t('customTableHint')}</p>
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
