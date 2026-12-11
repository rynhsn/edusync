import { interimLayoutSchema } from '@edusync/contracts';
import { z } from 'zod';

export const INTERIM_MAX_COLUMNS = 6;

// Tanpa transform: skema ini juga dipakai untuk respons (zod tidak bisa meng-encode transform). Kosong sama dengan null.
const optionalText = (max: number) => z.string().trim().max(max).nullable();

/** Templat rapor sementara per sekolah (kolom `report_setting.interim_template`). */
export const interimTemplateSchema = z.object({
  columns: z
    .array(
      z.object({
        componentId: z.uuid(),
        heading: optionalText(40).describe('Judul kolom; kosong atau null = nama komponen'),
      }),
    )
    .min(1)
    .max(INTERIM_MAX_COLUMNS)
    .refine((c) => new Set(c.map((x) => x.componentId)).size === c.length, {
      message: 'Komponen tidak boleh dipakai dua kali.',
    })
    .describe('Kolom nilai berurutan, 1-6; tiap kolom = satu komponen penilaian'),
  titles: z
    .tuple([z.string().trim().max(120), z.string().trim().max(120), z.string().trim().max(120)])
    .describe('Tiga baris judul; mendukung {tahun} dan {semester}'),
  showGroupHeadings: z.boolean().describe('Tampilkan judul kelompok mapel'),
  signatures: z
    .object({ homeroom: z.boolean(), principal: z.boolean(), parent: z.boolean() })
    .optional()
    .describe('Bentuk lama, hanya dibaca bila `layout` belum ada; pakai `layout.signatures`'),
  place: optionalText(80).describe('Tempat pada baris tanda tangan; kosong = kota pengaturan rapor'),
  layout: interimLayoutSchema
    .optional()
    .describe('Tata letak dari designer; dihilangkan saat menyimpan = bawaan. Respons selalu mengisinya'),
});
export type InterimTemplate = z.infer<typeof interimTemplateSchema>;

/** Isi {tahun} dan {semester} pada baris judul. */
export const fillTitle = (title: string, year: string, semesterName: string) =>
  title.replaceAll('{tahun}', year).replaceAll('{semester}', semesterName);
