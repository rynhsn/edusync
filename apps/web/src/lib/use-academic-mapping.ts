'use client';

import { useQuery } from '@tanstack/react-query';
import { useSchool } from '@/components/app-shell';
import type { AcademicMapping } from '@/lib/academic-mapping';
import { api, schoolHeader, unwrap } from '@/lib/api';

/**
 * Pemetaan kelas–tingkat–jurusan–mapel satu tahun ajaran untuk saling menyaring pilihan. Tanpa `academicYearId`
 * tahun ajaran aktif dipakai. `data` undefined selama memuat atau tanpa izin `class:read`; fungsi di
 * `academic-mapping.ts` lalu tidak menyaring.
 */
export function useAcademicMapping(academicYearId?: string | null) {
  const { school, can } = useSchool();
  const header = { header: schoolHeader(school.schoolId) };
  const allowed = can('class:read');
  const years = useQuery({
    queryKey: ['academic-years', school.schoolId],
    enabled: allowed && !academicYearId,
    queryFn: async () => unwrap(await api.GET('/v1/academic-years', { params: header })),
    staleTime: 60_000,
  });
  const yearId = academicYearId || years.data?.find((y) => y.isActive)?.id;
  return useQuery<AcademicMapping>({
    queryKey: ['academic-mapping', school.schoolId, yearId],
    enabled: allowed && !!yearId,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/academic-years/{id}/mapping', {
          params: { ...header, path: { id: yearId as string } },
        }),
      ),
    staleTime: 30_000,
  });
}
