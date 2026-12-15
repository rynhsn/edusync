'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useSchool } from '@/components/app-shell';
import { useFormValidation } from '@/components/form-field-error';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { errorKey } from '@/lib/errors';
import { TEACHER_ORDER, type TeacherField, validateTeacher } from '@/lib/form-validation';
import { type Draft, TeacherFields, toBody } from '../teachers/teachers-view';

/** Kartu "Data guru" di Profil: guru yang akunnya tertaut mengubah data kepegawaiannya sendiri (kecuali NIP dan status). */
export function TeacherSelfCard() {
  const t = useTranslations('profile');
  const te = useTranslations();
  const { school } = useSchool();
  const queryClient = useQueryClient();
  const params = { header: schoolHeader(school.schoolId) };
  const key = ['me-teacher', school.schoolId];

  const mine = useQuery({
    queryKey: key,
    retry: false,
    queryFn: async () => {
      const res = await api.GET('/v1/me/teacher', { params });
      if (res.response.status === 404) return null; // akun ini bukan guru di sekolah ini
      return unwrap(res);
    },
  });

  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const r = mine.data;
    if (!r) return;
    setDraft({
      name: r.name,
      titlePrefix: r.titlePrefix ?? '',
      titleSuffix: r.titleSuffix ?? '',
      nip: r.nip ?? '',
      nuptk: r.nuptk ?? '',
      nik: r.nik ?? '',
      gender: r.gender ?? '',
      birthPlace: r.birthPlace ?? '',
      birthDate: r.birthDate ?? '',
      religion: r.religion ?? '',
      education: r.education ?? '',
      status: r.status,
      phone: r.phone ?? '',
      email: r.email ?? '',
      address: r.address ?? '',
    });
  }, [mine.data]);

  const validation = useFormValidation<TeacherField>({
    errors: draft ? validateTeacher(draft) : {},
    order: TEACHER_ORDER,
    idPrefix: 'self',
  });

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const { nip: _nip, status: _status, ...body } = toBody(d);
      return unwrap(await api.PUT('/v1/me/teacher', { params, body }));
    },
    onSuccess: (row) => {
      queryClient.setQueryData(key, row);
      toast.success(t('teacherDataSaved'));
    },
    onError: (e) => setError(te(errorKey(e))),
  });

  if (!mine.data || !draft) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-lg">{t('teacherDataTitle')}</CardTitle>
        <CardDescription>{t('teacherDataHint')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            if (validation.attempt()) save.mutate(draft);
          }}
        >
          <TeacherFields idPrefix="self" draft={draft} onChange={setDraft} v={validation} lockAdminFields />
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Button type="submit" className="w-fit" disabled={save.isPending}>
            {t('teacherDataSave')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
