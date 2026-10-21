import { expect, test } from '@playwright/test';
import path from 'node:path';

test.beforeEach(async ({page}) => {
  const modeResponse = page.waitForResponse(response => response.url().endsWith('/api/interview'));
  await page.goto('/');
  await expect(page).toHaveTitle(/IReady/);
  await modeResponse;
  await page.getByRole('button', { name: 'Try a demo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Let’s make this interview yours.' })).toBeVisible();
});
for (const extension of ['pdf', 'docx']) {
  test(`imports a real ${extension.toUpperCase()} in the browser and allows editing`, async ({page}) => {
    const requests: string[] = [];
    page.on('request', request => { if (request.method() === 'POST') requests.push(request.url()); });
    await page.locator('#resume-file').setInputFiles(path.resolve(`tests/fixtures/sample-resume.${extension}`));
    await expect(page.getByRole('status')).toContainText('imported.', { timeout: 30000 });
    await expect(page.locator('#experience')).toHaveValue(/Alex Chen/);
    await expect(page.locator('#experience')).toHaveValue(/CampusSwap/);
    await page.locator('#experience').fill('My edited resume summary');
    await expect(page.locator('#experience')).toHaveValue('My edited resume summary');
    expect(requests).toEqual([]);
  });
}
test('failed file extraction preserves the existing resume', async ({page}) => {
  await page.locator('#experience').fill('Keep this experience');
  await page.locator('#resume-file').setInputFiles({name:'broken.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:Buffer.from('not a zip')});
  await expect(page.locator('.import-error')).toContainText('could not be read');
  await expect(page.locator('#experience')).toHaveValue('Keep this experience');
});
test('imports job content into a manually editable description and completes the demo', async ({page}) => {
  await page.route('**/api/job-description', async route => {
    expect(route.request().postDataJSON()).toEqual({url:'https://example.com/careers/intern'});
    await route.fulfill({json:{description:'Build accessible applications with React and TypeScript. Collaborate with the team and review code.',title:'Software Intern',source:'https://example.com/careers/intern',truncated:false}});
  });
  await page.locator('#job-url').fill('https://example.com/careers/intern');
  await page.getByRole('button',{name:'Import',exact:true}).click();
  await expect(page.locator('#job')).toHaveValue(/Build accessible applications/);
  await page.locator('#job').fill('Edited job description for my application');
  await page.getByRole('button',{name:'Begin interview'}).click();
  for (let i=0;i<3;i++) {
    await expect(page.getByText(`Question ${i+1} of 3`,{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Use a fictional sample answer'}).click();
    await page.getByRole('button',{name:i===2?'Finish & see feedback':'Next question',exact:true}).click();
  }
  await expect(page.getByRole('heading',{name:'Practice done. Progress started.'})).toBeVisible();
  const storage = await page.evaluate(() => localStorage.getItem('interviewready.sessions.v1'));
  expect(storage).not.toContain('Edited job description');
  expect(storage).not.toContain('https://example.com');
});
test('a blocked URL preserves manual text and does not prevent starting manually', async ({page, request}) => {
  const response = await request.post('/api/job-description',{data:{url:'https://127.0.0.1/private'}});
  expect(response.status()).toBe(400);
  await page.locator('#job').fill('Keep my manual description');
  await page.locator('#job-url').fill('not a valid link');
  await page.getByRole('button',{name:'Import',exact:true}).click();
  await expect(page.locator('.import-error')).toContainText('complete HTTPS');
  await expect(page.locator('#job')).toHaveValue('Keep my manual description');
  await page.getByRole('button',{name:'Begin interview'}).click();
  await expect(page.getByText('Question 1 of 3',{exact:true})).toBeVisible();
});
