// Browser-only parsers are loaded on demand; the document never goes to a server.
export async function extractResume(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  if (/\.docx$/i.test(file.name)) {
    try {
      const { default: mammoth } = await import('mammoth/mammoth.browser.js');
      return (await mammoth.extractRawText({ arrayBuffer })).value.trim();
    } catch { throw new Error('This DOCX could not be read. Check that it is a valid, unencrypted Word document, or paste your resume text.'); }
  }
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const loading = pdfjs.getDocument({ data: arrayBuffer, useWorkerFetch: false });
  try {
    const pdf = await loading.promise;
    if (pdf.numPages > 20) throw new Error('Please choose a resume with 20 pages or fewer, or paste the relevant text.');
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const content = await (await pdf.getPage(i)).getTextContent();
      pages.push(content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join(''));
      if (pages.join('\n\n').length > 12000) break;
    }
    return pages.join('\n\n').trim();
  } catch (e) {
    if (e instanceof Error && e.message.includes('20 pages')) throw e;
    throw new Error('This PDF could not be read. Use an unencrypted, text-based PDF, or paste your resume text.');
  } finally { await loading.destroy(); }
}
