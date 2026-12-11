'use client';

import type { DocumentKop, SchoolKop } from '@edusync/contracts';
import { Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectField } from '@/components/ui/select-field';
import { cn } from '@/lib/utils';

/** Batas berkas logo kedua; data URL base64 kira-kira 4/3 ukuran berkas, skema membatasi 400 KB. */
const MAX_LOGO_BYTES = 280 * 1024;

function Check({
  id,
  label,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={(v) => onChange(v === true)} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}

/**
 * Pengatur kop: dipakai tab Kop (kop sekolah) dan pengaturan dokumen. Kop dokumen (`useSchool` ada) memilih kop sekolah
 * atau kop buatan sendiri; saat memakai kop sekolah hanya sakelar tampil yang berlaku.
 */
export function KopEditor<K extends SchoolKop | DocumentKop>({
  value,
  onChange,
  idPrefix,
  hasLogo,
  toggle = true,
}: {
  value: K;
  onChange: (next: K) => void;
  idPrefix: string;
  hasLogo: boolean;
  /** false bila tampil-tidaknya kop sudah diatur di tempat lain (bagian dokumen SKL). */
  toggle?: boolean;
}) {
  const t = useTranslations('reportDesigner');
  const [logoError, setLogoError] = useState(false);
  const kop = value;
  const setKop = (patch: Partial<DocumentKop>) => onChange({ ...value, ...patch });
  const id = (s: string) => `${idPrefix}-kop-${s}`;
  const useSchool = 'useSchool' in value ? value.useSchool : null;

  return (
    <div className="grid gap-3">
      {useSchool !== null && (
        <div className="grid max-w-sm gap-1.5">
          <Label htmlFor={id('mode')}>{t('kopMode')}</Label>
          <SelectField
            id={id('mode')}
            value={useSchool ? 'school' : 'custom'}
            onChange={(e) => setKop({ useSchool: e.target.value === 'school' })}
          >
            <option value="school">{t('kopMode_school')}</option>
            <option value="custom">{t('kopMode_custom')}</option>
          </SelectField>
        </div>
      )}
      {useSchool ? (
        <>
          {toggle && (
            <Check
              id={id('on')}
              label={t('kopEnabled')}
              checked={kop.enabled}
              onChange={(v) => setKop({ enabled: v })}
            />
          )}
          <p className="text-muted-foreground text-sm">
            {t('kopSchoolHint')}{' '}
            <Link
              href="/school-settings?tab=kop"
              className="text-primary font-medium underline underline-offset-2"
            >
              {t('kopSchoolLink')}
            </Link>
          </p>
        </>
      ) : (
        <>
          {toggle && (
            <Check
              id={id('kop')}
              label={t('kopEnabled')}
              checked={kop.enabled}
              onChange={(v) => setKop({ enabled: v })}
            />
          )}
          {kop.enabled && (
            <>
              <Check
                id={id('logo')}
                label={hasLogo ? t('kopLogo') : t('kopLogoMissing')}
                checked={kop.showLogo}
                onChange={(v) => setKop({ showLogo: v })}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor={id('logo-pos')}>{t('logoPosition')}</Label>
                  <SelectField
                    id={id('logo-pos')}
                    value={kop.logoPosition}
                    onChange={(e) => setKop({ logoPosition: e.target.value as SchoolKop['logoPosition'] })}
                  >
                    <option value="left">{t('logoPos_left')}</option>
                    <option value="right">{t('logoPos_right')}</option>
                    <option value="top">{t('logoPos_top')}</option>
                  </SelectField>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor={id('logo2')}>{t('secondLogo')}</Label>
                  <div className="flex items-center gap-2">
                    {kop.secondLogo && (
                      // biome-ignore lint/performance/noImgElement: pratinjau data URL kecil, bukan aset halaman.
                      <img src={kop.secondLogo} alt="" className="size-9 rounded border object-contain" />
                    )}
                    <Input
                      id={id('logo2')}
                      type="file"
                      accept="image/png,image/jpeg"
                      className="min-w-0 flex-1"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const ok = /^image\/(png|jpeg)$/.test(file.type) && file.size <= MAX_LOGO_BYTES;
                        setLogoError(!ok);
                        if (!ok) return;
                        const reader = new FileReader();
                        reader.onload = () => setKop({ secondLogo: String(reader.result) });
                        reader.readAsDataURL(file);
                      }}
                    />
                    {kop.secondLogo && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-8"
                        aria-label={t('secondLogoRemove')}
                        onClick={() => setKop({ secondLogo: null })}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                  <p className={cn('text-xs', logoError ? 'text-destructive' : 'text-muted-foreground')}>
                    {logoError ? t('secondLogoInvalid') : t('secondLogoHint')}
                  </p>
                </div>
              </div>
              {kop.source === 'identity' && (
                <Check
                  id={id('kop-caps-name')}
                  label={t('kopUppercaseName')}
                  checked={kop.uppercase || kop.uppercaseName === true}
                  disabled={kop.uppercase}
                  onChange={(v) => setKop({ uppercaseName: v })}
                />
              )}
              <Check
                id={id('kop-caps')}
                label={t('kopUppercase')}
                checked={kop.uppercase}
                onChange={(v) => setKop({ uppercase: v })}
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
                  onChange={(e) => setKop({ source: e.target.value as SchoolKop['source'] })}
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
                  onChange={(e) => setKop({ line: e.target.value as SchoolKop['line'] })}
                >
                  <option value="single">{t('kopLine_single')}</option>
                  <option value="double">{t('kopLine_double')}</option>
                  <option value="none">{t('kopLine_none')}</option>
                </SelectField>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
