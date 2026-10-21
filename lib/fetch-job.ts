import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { isPublicAddress, publicJobUrl } from './job-description';
const MAX_BYTES = 2 * 1024 * 1024;
export async function fetchJobPage(value: string): Promise<{ html: string; source: string }> {
  const signal = AbortSignal.timeout(15000);
  let url = publicJobUrl(value);
  for (let redirects = 0; redirects <= 4; redirects++) {
    signal.throwIfAborted();
    const host = url.hostname.replace(/^\[|\]$/g, '');
    const addresses = await Promise.race([
      lookup(host, { all: true, verbatim: true }),
      new Promise<never>((_, reject) => {
        if (signal.aborted) reject(new Error('The job page timed out. Paste the description instead.'));
        else signal.addEventListener('abort', () => reject(new Error('The job page timed out. Paste the description instead.')), { once: true });
      }),
    ]);
    if (!addresses.length || addresses.some(x => !isPublicAddress(x.address))) throw new Error('This link resolves to a private or unsupported network address. Use a public job posting.');
    // Pin the connection to the checked address, including after each redirect.
    const address = addresses[0];
    const result = await new Promise<{ html: string; location?: string }>((resolve, reject) => {
      const req = request(url, {
        signal,
        headers: { Accept: 'text/html,application/xhtml+xml', 'Accept-Encoding': 'identity', 'User-Agent': 'IReady-LocalDemo/1.0' },
        lookup(_hostname, options, callback) {
          if (options.all) callback(null, [address]);
          else callback(null, address.address, address.family);
        },
      }, response => {
        const status = response.statusCode || 0;
        if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
          response.destroy(); resolve({ html: '', location: response.headers.location }); return;
        }
        if (status < 200 || status >= 300) { response.destroy(); reject(new Error('This website blocked the import or the posting is unavailable. Paste the job description below.')); return; }
        if (!/text\/html|application\/xhtml\+xml/i.test(response.headers['content-type'] || '')) { response.destroy(); reject(new Error('This link is not a readable job webpage. Paste the description below.')); return; }
        if (Number(response.headers['content-length']) > MAX_BYTES) { response.destroy(); reject(new Error('This webpage is too large to import. Paste the relevant description below.')); return; }
        const chunks: Buffer[] = []; let size = 0;
        response.on('data', (chunk: Buffer) => { size += chunk.length; if (size > MAX_BYTES) { response.destroy(); reject(new Error('This webpage is too large to import. Paste the description below.')); } else chunks.push(chunk); });
        response.on('end', () => resolve({ html: Buffer.concat(chunks).toString('utf8') }));
        response.on('error', reject);
      });
      req.on('error', reject); req.end();
    });
    if (!result.location) return { html: result.html, source: url.href };
    url = publicJobUrl(new URL(result.location, url).href);
  }
  throw new Error('This website redirected too many times. Paste the job description below.');
}
