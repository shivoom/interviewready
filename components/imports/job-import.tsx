'use client';
import { useState } from 'react';
import { Link2, LoaderCircle, ArrowDownToLine } from 'lucide-react';
import { z } from 'zod';
const resultSchema = z.object({ description: z.string().min(1), title: z.string(), source: z.string(), truncated: z.boolean() });
const importFailed = 'We could not import this page. Try again or paste the job description below.';
export function JobImport({ onText, onBusy }: { onText: (text: string) => void; onBusy: (busy: boolean) => void }) {
  const [url, setUrl] = useState(''); const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(''); const [error, setError] = useState('');
  async function load() {
    if (busy) return;
    setError(''); setMessage('');
    let normalized: URL;
    try { normalized = new URL(url.trim()); if (normalized.protocol !== 'https:') throw new Error(); }
    catch { setError('Paste a complete HTTPS job posting link, such as https://company.com/careers/role.'); return; }
    setBusy(true); onBusy(true);
    try {
      const response = await fetch('/api/job-description', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: normalized.href }), signal: AbortSignal.timeout(20000) });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) { const parsed = z.object({ error: z.string() }).safeParse(body); throw new Error(parsed.success ? parsed.data.error : importFailed); }
      const parsed = resultSchema.safeParse(body);
      if (!parsed.success) throw new Error(importFailed);
      const result = parsed.data;
      const hostname = new URL(result.source).hostname;
      onText(result.description);
      setMessage(`Imported from ${hostname}${result.title ? ` · ${result.title}` : ''}. ${result.truncated ? 'The first 12,000 characters were included. ' : ''}Review and edit the description below.`);
    } catch (e) { setError(e instanceof Error && e.name === 'TimeoutError' ? 'The page took too long to respond. Try again or paste the description below.' : e instanceof Error && e.name === 'Error' ? e.message : importFailed); }
    finally { setBusy(false); onBusy(false); }
  }
  return <div className="import-box job-import">
    <label htmlFor="job-url"><Link2 size={16} /> Import from a job posting</label>
    <div className="url-import-row"><input type="text" inputMode="url" id="job-url" placeholder="https://company.com/careers/your-role" maxLength={2048} value={url} disabled={busy} onChange={e => setUrl(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void load(); } }} /><button type="button" className="button secondary" onClick={load} disabled={busy || !url.trim()}>{busy ? <LoaderCircle size={15} className="spin" /> : <ArrowDownToLine size={15} />}{busy ? 'Importing…' : 'Import'}</button></div>
    <p className="import-help">We’ll fetch this public page from your local server. Importing replaces the description below; you can edit it anytime. Some sites require sign-in or block imports—paste the text instead.</p>
    {message && <p className="import-status" role="status">{message}</p>}{error && <p className="import-error" role="alert">{error} Your existing description is unchanged.</p>}
  </div>;
}
