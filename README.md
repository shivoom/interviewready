# IReady

A local-first text interview prototype for students. Built with TypeScript, React, Tailwind CSS, and Next.js App Router with server-side Node.js route handlers.

## Run locally

Requires Node.js 22.13 or newer.

```bash
cd interviewready
npm install
cp .env.example .env
npm run dev
```

Open the Local URL printed in the terminal (usually http://localhost:5173).

## Quick class demonstration

No key is required. Leave `DEMO_MODE=true` in `.env`. Click **Try a demo**, review the fictional software engineering internship profile, and click **Begin interview**. Use **Use a fictional sample answer** for each question, then continue to the feedback report. The second question follows up on the first answer and counts toward the chosen session length. Review STAR guidance, retry a question, and open **My progress**. Demo scores and feedback are fixed, clearly labeled illustrative examples, never an AI assessment. Demo questions adapt the role and sample project name; they do not semantically analyze the resume.

## Optional live AI

In `.env`, set:

```dotenv
DEMO_MODE=false
OPENAI_API_KEY=your_server_side_key
OPENAI_MODEL=gpt-4.1-mini
```

Restart the server. Select **Live AI** in setup. `/api/interview` uses the OpenAI Responses API with structured outputs and validates requests and responses. Question generation, a contextual follow-up, and final feedback are server-side. The key is never returned to the browser. Provider failures preserve answers and show a retryable error. A live failure never silently falls back to demo output.

API reference: https://developers.openai.com/api/docs/guides/structured-outputs

## Privacy and limitations

No login, payment, or database. Profile/resume and raw answers are memory-only and disappear on refresh. Only completed session summaries (role, mode, date, question text, practice scores, and feedback) are stored in browser localStorage, up to 30 sessions. Feedback and questions can contain details from the user's experience, so use **Clear saved data** to remove them. Storage errors are surfaced. Live mode sends the profile and answers to OpenAI; demo mode does not. The provider request uses `store:false`; provider policies still apply. No analytics are added.

Practice scores are not hiring predictions and are not calibrated across roles or interview types. The prototype evaluates text only. Live output may need human review. No live provider call is needed to demonstrate the complete flow.

## Checks

```bash
npx tsc --noEmit
node --import tsx tests/interview.test.mjs
npm run build
```

The original hosting and Vinext scaffolding is retained, but local commands use standard Next.js for Node.js HTTPS/DNS support; local use does not require registration or deployment. `.env` is ignored. Do not commit API keys.

## Resume files and job links

In the interview brief, **Upload resume** reads text-based PDF or DOCX files in the browser. No file is uploaded or saved. Supports files up to 5 MB and PDFs up to 20 pages; extracted text is limited to 12,000 characters with a visible notice. Scanned PDFs require pasted text; OCR and password-protected documents are not supported. Review and edit the extracted text before starting.

Paste a public HTTPS job posting URL and choose **Import** to fill the editable job description. This works without an AI key. The local `/api/job-description` endpoint prefers structured JobPosting metadata and falls back to visible job content. Sign-in-only, bot-protected, and JavaScript-only pages may require manual copy/paste. Existing text is preserved if importing fails. Imports replace the corresponding text field only after successful extraction. URLs and imported text are not saved to browser history storage by the app.

The importer uses bounded requests, a timeout, restricted protocols, public-IP checks, pinned DNS resolution, and validation of every redirect. The fetched page is parsed as data; scripts are not executed. It sends no browser cookies or resume content to the job website.

Additional extraction and network-boundary checks:

```bash
node --import tsx tests/imports.test.mjs
```

Browser tests use real fictional PDF/DOCX fixtures, verify that files are not posted to a server, check manual editing and error preservation, and complete the demo interview. The successful job-import UI test uses a controlled response; extraction and private-address restrictions are covered separately by unit tests.

```bash
npx playwright install chromium
npm run build
npx playwright test
```

For a smooth local pitch, use the production build:

```bash
npm run build
npm start
```

Open http://localhost:5173. Stop any previous development server first. Browser tests run the production build separately on port 5174.
