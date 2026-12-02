'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { toBase64 } from '@/lib/file-base64';
import { cn } from '@/lib/utils';

const MAX_IMAGE_BYTES = 1536 * 1024;
const MAX_PHOTOS = 60;
const MIMES = ['image/png', 'image/jpeg', 'image/webp'] as const;
type Mime = (typeof MIMES)[number];

/** Berkas gambar yang boleh diunggah (PNG/JPEG/WebP, maks. 1,5 MB); selain itu melempar Error('image'). */
async function readImage(file: File): Promise<{ mime: Mime; data: string }> {
  const mime = file.type as Mime;
  if (!MIMES.includes(mime) || file.size > MAX_IMAGE_BYTES) throw new Error('image');
  return { mime, data: await toBase64(file) };
}

/** Satu gambar profil (sampul, foto kepala sekolah): pratinjau, ganti, dan hapus. Mutasinya milik pemanggil. */
export function ImageSlot({
  url,
  alt,
  className,
  upload,
  remove,
  labels,
}: {
  url: string | null | undefined;
  alt: string;
  className?: string;
  upload: { mutate: (file: File) => void; isPending: boolean };
  remove: { mutate: () => void; isPending: boolean };
  labels: { upload: string; replace: string; remove: string; hint: string };
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div
        className={cn(
          'bg-muted/40 grid shrink-0 place-items-center overflow-hidden rounded-xl border',
          className ?? 'size-24',
        )}
      >
        {url ? (
          // biome-ignore lint/performance/noImgElement: gambar dari API sendiri, tak perlu optimasi Next.
          <img src={url} alt={alt} className="size-full object-cover" />
        ) : (
          <ImagePlus aria-hidden className="text-muted-foreground size-7" />
        )}
      </div>
      <div className="grid content-start gap-2">
        <p className="text-muted-foreground max-w-sm text-xs">{labels.hint}</p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept={MIMES.join(',')}
            className="sr-only"
            aria-label={labels.upload}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) upload.mutate(f);
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={upload.isPending}
            onClick={() => input.current?.click()}
          >
            <ImagePlus />
            {url ? labels.replace : labels.upload}
          </Button>
          {url && (
            <Button type="button" variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate()}>
              <Trash2 />
              {labels.remove}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export { readImage };

/** Kelola galeri foto situs: unggah banyak, ubah keterangan, geser urutan, dan hapus. */
export function GalleryManager() {
  const t = useTranslations('siteSettings');
  const te = useTranslations();
  const { school } = useSchool();
  const header = { header: schoolHeader(school.schoolId) };
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const key = ['site-photos', school.schoolId];
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const fail = (e: unknown) =>
    toast.error(e instanceof Error && e.message === 'image' ? t('imageInvalid') : te(errorKey(e)));

  const photos = useQuery({
    queryKey: key,
    queryFn: async () => unwrap(await api.GET('/v1/site/photos', { params: header })),
  });
  const items = photos.data?.items ?? [];

  const add = useMutation({
    // Berkas diunggah berurutan agar urutan galeri sama dengan urutan pilihan; berkas yang gagal tidak menghentikan sisanya.
    mutationFn: async (files: File[]) => {
      let done = 0;
      let failure: unknown = null;
      for (const file of files) {
        try {
          const body = await readImage(file);
          unwrap(await api.POST('/v1/site/photos', { params: header, body }));
          done += 1;
        } catch (e) {
          failure = e;
        }
      }
      if (failure && done === 0) throw failure;
      return { done, failed: files.length - done, failure };
    },
    onSuccess: ({ done, failed }) => {
      refresh();
      if (done > 0) toast.success(t('galleryAdded', { count: done }));
      if (failed > 0) toast.error(t('galleryAddFailed', { count: failed }));
    },
    onError: fail,
  });

  const patch = useMutation({
    mutationFn: async (v: { id: string; body: { caption?: string; sort?: number } }) =>
      unwrap(
        await api.PATCH('/v1/site/photos/{id}', { params: { ...header, path: { id: v.id } }, body: v.body }),
      ),
    onSuccess: refresh,
    onError: fail,
  });

  const move = useMutation({
    // Tukar nilai `sort` dua foto bertetangga.
    mutationFn: async ([a, b]: [(typeof items)[number], (typeof items)[number]]) => {
      unwrap(
        await api.PATCH('/v1/site/photos/{id}', {
          params: { ...header, path: { id: a.id } },
          body: { sort: b.sort },
        }),
      );
      unwrap(
        await api.PATCH('/v1/site/photos/{id}', {
          params: { ...header, path: { id: b.id } },
          body: { sort: a.sort },
        }),
      );
    },
    onSettled: refresh,
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.DELETE('/v1/site/photos/{id}', { params: { ...header, path: { id } } })),
    onSuccess: () => {
      refresh();
      toast.success(t('galleryDeleted'));
    },
    onError: fail,
  });

  const full = items.length >= MAX_PHOTOS;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={input}
          type="file"
          multiple
          accept={MIMES.join(',')}
          className="sr-only"
          aria-label={t('galleryAdd')}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []).slice(0, MAX_PHOTOS - items.length);
            e.target.value = '';
            if (files.length) add.mutate(files);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={add.isPending || full}
          onClick={() => input.current?.click()}
        >
          <ImagePlus />
          {add.isPending ? t('galleryUploading') : t('galleryAdd')}
        </Button>
        <span className="text-muted-foreground text-sm" aria-live="polite">
          {t('galleryCount', { count: items.length, max: MAX_PHOTOS })}
        </span>
        {full && <span className="text-muted-foreground text-xs">{t('galleryFull')}</span>}
      </div>

      {photos.isPending && <Skeleton className="h-32 w-full" />}
      {photos.isError && (
        <Alert variant="destructive">
          <AlertDescription>{t('galleryLoadError')}</AlertDescription>
        </Alert>
      )}
      {photos.isSuccess && items.length === 0 && (
        <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
          {t('galleryEmpty')}
        </p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((p, i) => (
          <li key={p.id} className="bg-card flex gap-3 rounded-xl border p-2.5">
            {/* biome-ignore lint/performance/noImgElement: foto dari API sendiri, tak perlu optimasi Next. */}
            <img
              src={p.url}
              alt={p.caption ?? t('photoAlt', { n: i + 1 })}
              className="size-20 shrink-0 rounded-lg object-cover"
            />
            <div className="grid min-w-0 flex-1 content-between gap-2">
              <CaptionField
                // Isian dipasang ulang bila keterangan di server berubah (mis. setelah disimpan).
                key={`${p.id}:${p.caption ?? ''}`}
                value={p.caption ?? ''}
                label={t('galleryCaption')}
                placeholder={t('galleryCaptionPlaceholder')}
                onSave={(caption) => patch.mutate({ id: p.id, body: { caption } })}
              />
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('galleryMoveUp')}
                  disabled={i === 0 || move.isPending}
                  onClick={() => move.mutate([items[i - 1]!, p])}
                >
                  <ArrowUp />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('galleryMoveDown')}
                  disabled={i === items.length - 1 || move.isPending}
                  onClick={() => move.mutate([p, items[i + 1]!])}
                >
                  <ArrowDown />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="ml-auto"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(p.id)}
                >
                  <Trash2 />
                  {t('galleryDelete')}
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Keterangan satu foto; disimpan saat kolom ditinggalkan (blur) bila berubah. */
function CaptionField({
  value,
  label,
  placeholder,
  onSave,
}: {
  value: string;
  label: string;
  placeholder: string;
  onSave: (caption: string) => void;
}) {
  const [text, setText] = useState(value);
  return (
    <Input
      aria-label={label}
      maxLength={200}
      value={text}
      placeholder={placeholder}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => text.trim() !== value && onSave(text.trim())}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}
