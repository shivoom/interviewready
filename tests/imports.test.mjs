import test from 'node:test';
import assert from 'node:assert/strict';
import { publicJobUrl, isPublicAddress, extractJobDescription } from '../lib/job-description.ts';
import { fetchJobPage } from '../lib/fetch-job.ts';

test('job import rejects local/private addresses, credentials, and unsafe protocols', () => {
  for (const address of ['127.0.0.1','10.1.2.3','172.16.0.1','192.168.0.2','169.254.169.254','::1','fc00::1','fe80::1','::ffff:127.0.0.1','0.0.0.0','100.64.0.1']) assert.equal(isPublicAddress(address), false, address);
  for (const url of ['http://example.com/job','file:///etc/passwd','https://localhost/job','https://127.1/job','https://[::1]/','https://user:password@example.com/','https://example.com:8443/job']) assert.throws(() => publicJobUrl(url), undefined, url);
  assert.equal(isPublicAddress('8.8.8.8'), true);
  assert.equal(publicJobUrl('https://example.com/jobs/123#apply').href, 'https://example.com/jobs/123');
});
test('finds a JobPosting nested in a JSON-LD graph and removes HTML/scripts', () => {
  const html = `<html><script type="application/ld+json">${JSON.stringify({'@graph':[{'@type':'Organization',name:'Example'},{'@type':'JobPosting',title:'Software Intern',description:'<h2>About the role</h2><p>Build accessible React applications with our product team. Work with TypeScript, APIs, code reviews, and automated testing.</p><script>alert(1)</script>'}]}).replaceAll('<', '\\u003c')}</script><nav>Ignore this menu</nav></html>`;
  const result = extractJobDescription(html);
  assert.equal(result.title, 'Software Intern'); assert.match(result.description, /TypeScript/); assert.doesNotMatch(result.description, /alert|Ignore this menu|<p>/); assert.equal(result.truncated, false);
});
test('reads visible job content when structured data is malformed', () => {
  const html = '<script type="application/ld+json">broken</script><nav>Menu</nav><main><h1>Design Intern</h1><h2>Responsibilities</h2><p>Collaborate with designers to research student needs, create accessible prototypes, and document findings. Share your portfolio and explain your process.</p></main><footer>Not part of the job</footer>';
  const result = extractJobDescription(html); assert.match(result.description, /accessible prototypes/); assert.doesNotMatch(result.description, /Menu|Not part/);
});
test('rejects unreadable pages and reports truncation rather than hiding it', () => {
  assert.throws(() => extractJobDescription('<main>Sign in</main>'));
  const result = extractJobDescription(`<main><h1>Engineering role</h1><p>${'Develop applications. '.repeat(1000)}</p></main>`);
  assert.equal(result.description.length, 12000); assert.equal(result.truncated, true);
});
test('network fetch refuses private targets before connecting', async () => {
  await assert.rejects(fetchJobPage('https://127.0.0.1/secrets'), /public/);
  await assert.rejects(fetchJobPage('https://[::ffff:127.0.0.1]/secrets'), /public/);
});
