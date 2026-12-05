import { z } from 'zod';
import { fetchJobPage } from '@/lib/fetch-job';
import { extractGreenhouseJob, extractJobDescription, greenhouseJobApi, publicJobUrl } from '@/lib/job-description';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
export async function POST(req: Request) {
  try {
    if (Number(req.headers.get('content-length') || 0) > 4096) return Response.json({ error: 'This link is too long.' }, { status: 413, headers });
    const raw = await req.text();
    if (raw.length > 4096) return Response.json({ error: 'This link is too long.' }, { status: 413, headers });
    const { url } = z.object({ url: z.string().url().max(2048) }).parse(JSON.parse(raw));
    const posting = publicJobUrl(url);
    const greenhouseApi = greenhouseJobApi(posting);
    if (greenhouseApi) {
      const { body } = await fetchJobPage(greenhouseApi.href, 'json');
      return Response.json({ ...extractGreenhouseJob(body), source: posting.href }, { headers });
    }
    const { body, source } = await fetchJobPage(posting.href);
    return Response.json({ ...extractJobDescription(body), source }, { headers });
  } catch (e) {
    const specific = e instanceof Error && /^(Enter |Use |This |No readable|The job page)/.test(e.message);
    return Response.json({ error: specific ? (e as Error).message : 'We could not read this job page. Try a direct job posting link or paste the description below.' }, { status: 400, headers });
  }
}
