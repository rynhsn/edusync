const BRAND = '#0f766e';

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

const URL_RE = /https?:\/\/[^\s<>"']+/g;
const linkify = (s: string) =>
  esc(s).replace(URL_RE, (u) => `<a href="${u}" style="color:${BRAND};word-break:break-all">${u}</a>`);

const button = (url: string, label: string) =>
  `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 4px"><tr><td style="border-radius:10px;background:${BRAND}">` +
  `<a href="${esc(url)}" style="display:inline-block;padding:12px 22px;color:#ffffff;font-weight:600;text-decoration:none;border-radius:10px">${esc(label)}</a>` +
  `</td></tr></table><p style="margin:6px 0 16px;font-size:12px;color:#6b7280">Bila tombol tidak bisa diklik, salin tautan ini:<br>${linkify(url)}</p>`;

const codeBox = (code: string) =>
  `<div style="margin:8px 0 20px;padding:18px;border:2px dashed ${BRAND};border-radius:14px;background:#f0fdfa;text-align:center">` +
  `<div style="font-family:'SFMono-Regular',Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:10px;color:${BRAND}">${esc(code)}</div>` +
  '<div style="margin-top:6px;font-size:12px;color:#6b7280">Kode sekali pakai</div></div>';

/** Isi teks polos menjadi HTML: paragraf, tautan tunggal menjadi tombol, dan kode sekali pakai dalam kotak. */
function bodyFromText(text: string, code?: string) {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((para) => {
      const lines = para.split('\n');
      // Baris terakhir berupa tautan saja: tampil sebagai tombol, baris sebelumnya jadi labelnya.
      const last = lines[lines.length - 1]?.trim() ?? '';
      if (lines.length > 1 && /^https?:\/\/\S+$/.test(last)) {
        const label = lines
          .slice(0, -1)
          .join(' ')
          .replace(/[:\s]+$/, '');
        if (label.length <= 60) return button(last, label);
        return `<p style="margin:0 0 12px">${linkify(label)}:</p>${button(last, 'Buka tautan')}`;
      }
      if (code && para.includes(code)) {
        const before = para.replace(code, '').replace(/[:\s]+$/, '');
        return `<p style="margin:0 0 12px">${linkify(before)}:</p>${codeBox(code)}`;
      }
      return `<p style="margin:0 0 16px">${lines.map(linkify).join('<br>')}</p>`;
    })
    .join('');
}

/**
 * Email bermerek Edusync untuk semua pesan antrean `email.send`. Isi HTML dari pengirim (bila ada) dibungkus apa adanya;
 * selain itu dibentuk dari teks polos, yang tetap dikirim sebagai alternatif.
 */
export function renderEmail(mail: {
  subject: string;
  text: string;
  html?: string | undefined;
  code?: string | undefined;
}) {
  const body = mail.html ?? bodyFromText(mail.text, mail.code);
  return (
    '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    `<meta name="color-scheme" content="light"><title>${esc(mail.subject)}</title></head>` +
    '<body style="margin:0;padding:0;background:#f1f5f4">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f4"><tr><td align="center" style="padding:24px 12px">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e2e8f0;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;font-size:15px;line-height:1.6">' +
    `<tr><td bgcolor="${BRAND}" style="background:${BRAND};background-image:linear-gradient(135deg,#0d9488,#115e59);padding:28px 32px;text-align:center">` +
    '<div style="font-size:26px;font-weight:700;color:#ffffff;letter-spacing:.3px">Edusync</div>' +
    '<div style="margin-top:4px;font-size:13px;color:#ccfbf1">Sistem informasi sekolah</div></td></tr>' +
    `<tr><td style="padding:28px 32px 12px"><h1 style="margin:0 0 16px;font-size:19px;line-height:1.35;color:#111827">${esc(mail.subject)}</h1>${body}</td></tr>` +
    '<tr><td style="padding:16px 32px 24px;border-top:1px solid #e5e7eb;text-align:center;font-size:12px;color:#9ca3af">' +
    'Email ini dikirim otomatis oleh Edusync. Mohon tidak membalas email ini.</td></tr>' +
    '</table></td></tr></table></body></html>'
  );
}
