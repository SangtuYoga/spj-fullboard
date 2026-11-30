import JSZip from 'jszip';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export interface Tpl { zip: JSZip; head: string; body: string; sect: string; tail: string }

export async function loadTemplate(buf: ArrayBuffer | Uint8Array): Promise<Tpl> {
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file('word/document.xml')!.async('string');
  const b = xml.match(/<w:body>/)!;
  const bi = b.index! + b[0].length;
  const si = xml.lastIndexOf('<w:sectPr');
  const ei = xml.lastIndexOf('</w:body>');
  return { zip, head: xml.slice(0, bi), body: xml.slice(bi, si), sect: xml.slice(si, ei), tail: xml.slice(ei) };
}

export const fill = (body: string, v: Record<string, string>) =>
  body.replace(/\{\{(\w+)\}\}/g, (_, k) => esc(v[k] ?? ''));

/** Jadikan sectPr akhir sebagai pemisah bagian di paragraf terakhir, supaya data berikutnya mulai di halaman baru */
function asSectionBreak(body: string, sect: string) {
  const end = body.lastIndexOf('</w:p>');
  const st = Math.max(body.lastIndexOf('<w:p ', end), body.lastIndexOf('<w:p>', end));
  const para = body.slice(st, end);
  let np: string;
  if (para.includes('</w:pPr>')) np = para.replace(/<\/w:pPr>(?![\s\S]*<\/w:pPr>)/, sect + '</w:pPr>');
  else np = para.replace(/^<w:p\b[^>]*>/, (m) => m + '<w:pPr>' + sect + '</w:pPr>');
  return body.slice(0, st) + np + body.slice(end);
}

async function build(t: Tpl, xml: string) {
  t.zip.file('word/document.xml', xml);
  return t.zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

/** Satu file Word berisi semua pegawai (seperti hasil Mail Merge → Edit Individual Documents) */
export async function mergedDocx(t: Tpl, vals: Record<string, string>[]) {
  const parts = vals.map((v, i) => {
    const b = fill(t.body, v);
    return i < vals.length - 1 ? asSectionBreak(b, t.sect) : b + t.sect;
  });
  return build(t, t.head + parts.join('') + t.tail);
}

/** Satu file Word untuk satu pegawai */
export const singleDocx = (t: Tpl, v: Record<string, string>) =>
  build(t, t.head + fill(t.body, v) + t.sect + t.tail);
