import { HostRedirect } from '@/components/marketing/header-client';
import { MarketingShell } from '@/components/marketing/shell';

/** Halaman pemasaran (fitur, harga, tentang, kontak, bantuan): hanya untuk alamat utama. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <MarketingShell>
      <HostRedirect />
      {children}
    </MarketingShell>
  );
}
