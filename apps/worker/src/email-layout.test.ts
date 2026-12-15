import { describe, expect, it } from 'vitest';
import { renderEmail } from './email-layout';

describe('renderEmail', () => {
  it('kode dalam kotak, tautan jadi tombol, dan isi di-escape', () => {
    const otp = renderEmail({
      subject: 'Kode <reset>',
      text: 'Kode untuk mengatur ulang kata sandi Anda: 123456\n\nJangan bagikan.',
      code: '123456',
    });
    expect(otp).toContain('Kode &lt;reset&gt;');
    expect(otp).toContain('letter-spacing:10px');
    expect(otp).toContain('kata sandi Anda:</p>');
    const invite = renderEmail({
      subject: 'Undangan',
      text: 'Halo,\n\nTerima undangan (berlaku 7 hari):\nhttps://a.edusync.id/invite/x?y=1&z=2',
    });
    expect(invite).toContain('href="https://a.edusync.id/invite/x?y=1&amp;z=2"');
    expect(invite).toContain('>Terima undangan (berlaku 7 hari)</a>');
  });

  it('HTML dari pengirim dibungkus apa adanya', () => {
    expect(renderEmail({ subject: 'S', text: 't', html: '<p>isi</p>' })).toContain('<p>isi</p></td>');
  });
});
