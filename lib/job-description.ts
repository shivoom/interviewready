import { load } from 'cheerio';
import ipaddr from 'ipaddr.js';
import { z } from 'zod';

const unreadable = 'No readable job description was found. This page may require sign-in or JavaScript. Paste the job description below.';
const greenhousePosting = z.object({ title: z.string(), content: z.string() });

export function greenhouseJobApi(url: URL): URL | undefined {
  if (!['boards.greenhouse.io', 'job-boards.greenhouse.io'].includes(url.hostname)) return;
  const match = /^\/([\w-]+)\/jobs\/(\d+)\/?$/.exec(url.pathname);
  if (match) return new URL(`https://boards-api.greenhouse.io/v1/boards/${match[1]}/jobs/${match[2]}`);
}

function plain(value: string) {
  const fragment = load(value);
  fragment('script,style,iframe,noscript').remove();
  fragment('br').replaceWith('\n');
  fragment('p,div,li,h1,h2,h3,h4,section').append('\n');
  return fragment.root().text().replace(/[^\S\n]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function jobResult(description: string, title: string) {
  if (description.length < 80 || /^(access denied|just a moment|sign in|enable javascript)/i.test(description)) throw new Error(unreadable);
  return { description: description.slice(0, 12000), title: title.slice(0, 200), truncated: description.length > 12000 };
}

export function extractGreenhouseJob(body: string) {
  const { title, content } = greenhousePosting.parse(JSON.parse(body));
  // Greenhouse returns entity-encoded markup in the content field.
  const html = /^\s*&lt;[a-z]/i.test(content) ? load(content, {}, false).root().text() : content;
  return jobResult(plain(html), title.trim());
}

export function publicJobUrl(value: string): URL {
  let url: URL;
  try { url = new URL(value); } catch { throw new Error('Enter a valid HTTPS job posting URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) throw new Error('Use a public HTTPS job posting link without sign-in details or custom ports.');
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host.includes('.') || /(^|\.)(localhost|local|internal|test|invalid)$/.test(host) || (ipaddr.isValid(host) && !isPublicAddress(host))) throw new Error('Use a public job posting website. Local and private addresses cannot be imported.');
  url.hash = ''; return url;
}
export function isPublicAddress(address: string): boolean {
  try { return ipaddr.process(address).range() === 'unicast'; } catch { return false; }
}
export function extractJobDescription(html: string) {
  const $ = load(html);
  function jobNodes(value: unknown, depth = 0): Record<string, unknown>[] {
    if (depth > 15 || !value || typeof value !== 'object') return [];
    if (Array.isArray(value)) return value.flatMap(x => jobNodes(x, depth + 1));
    const node = value as Record<string, unknown>;
    const type = node['@type'];
    if (type === 'JobPosting' || (Array.isArray(type) && type.includes('JobPosting'))) return [node];
    return Object.values(node).flatMap(x => jobNodes(x, depth + 1));
  }
  let description = ''; let title = '';
  $('script[type="application/ld+json"]').each((_, element) => {
    if (description) return;
    try { const nodes = jobNodes(JSON.parse($(element).text())); const job = nodes.find(x => typeof x.description === 'string' && plain(x.description).length >= 80);
      if (job) { description = plain(job.description as string); title = typeof job.title === 'string' ? plain(job.title) : ''; }
    } catch { /* Fall through to visible content when metadata is malformed. */ }
  });
  if (!description) {
    $('script,style,noscript,nav,header,footer,aside,form,iframe,svg,[hidden],[aria-hidden="true"]').remove();
    // Prefer dedicated job content over page navigation and cookie banners.
    const selectors = ['[itemprop="description"]', '#job-description', '#job_description', '.job-description', '.job_description', '[data-testid="job-description"]', '[data-automation-id="jobPostingDescription"]', '.jobsearch-jobDescriptionText', '.show-more-less-html__markup', '.posting-page .content', '#content .content', 'main', '[role="main"]', 'article'];
    for (const selector of selectors) { const element = $(selector).first(); const text = plain(element.html() || ''); if (text.length >= 120) { description = text; break; } }
    title = plain($('h1').first().text() || $('title').text());
  }
  return jobResult(description, title);
}
