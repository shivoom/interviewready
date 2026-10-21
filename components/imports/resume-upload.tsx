'use client';
import { useRef, useState } from 'react';
import { FileText, LoaderCircle, Upload } from 'lucide-react';

export function ResumeUpload({ onText, onBusy }: { onText: (text: string) => void; onBusy: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function read(file: File) {
    setError(''); setMessage('');
    if (!/\.(pdf|docx)$/i.test(file.name)) { setError('Choose a PDF or DOCX file. Older .doc files are not supported.'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Choose a resume smaller than 5 MB.'); return; }
    if (!file.size) { setError('This file is empty. Choose another file.'); return; }
    setBusy(true); onBusy(true);
    try {
      const { extractResume } = await import('@/lib/resume');
      const text = await extractResume(file);
      if (!text.trim()) throw new Error('No readable text found. For scanned PDFs, paste your resume text instead.');
      onText(text.slice(0, 12000));
      setMessage(`${file.name} imported. ${text.length > 12000 ? 'The first 12,000 characters were included. ' : ''}Review and edit the text below before starting.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'We could not read this file. Try another file or paste your resume text.');
    } finally { setBusy(false); onBusy(false); if (input.current) input.current.value = ''; }
  }
  return <div className="import-box">
    <div className="import-heading"><FileText size={18} /><div><strong>Already have a resume?</strong><p>Import a PDF or DOCX, then edit the text below.</p></div></div>
    <input ref={input} id="resume-file" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" disabled={busy} aria-label="Upload a PDF or DOCX resume" onChange={e => { const file = e.target.files?.[0]; if (file) void read(file); }} />
    <button type="button" className="button secondary import-button" disabled={busy} onClick={() => input.current?.click()}>{busy ? <LoaderCircle size={15} className="spin" /> : <Upload size={15} />}{busy ? 'Reading your resume…' : 'Upload resume'}</button>
    <p className="import-help">PDF or DOCX · up to 5 MB · PDFs up to 20 pages. Files are read in your browser and are never uploaded. Importing replaces the resume text below.</p>
    {message && <p className="import-status" role="status">{message}</p>}{error && <p className="import-error" role="alert">{error} Your existing text is unchanged.</p>}
  </div>;
}
