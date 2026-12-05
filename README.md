# IReady

A local-first text interview prototype for students. Built with TypeScript, React, Tailwind CSS, and Next.js App Router with server-side Node.js route handlers.

## Run locally

Requires Node.js 22.13 or newer.

For the existing CachyOS setup, dependencies are already installed. Start the app with:

```bash
cd /home/shivamb/vscode/iready/interviewready
source .sites-runtime/activate
npm run dev
```

Open http://localhost:5173. Stop the server with **Ctrl+C**.

Run `source .sites-runtime/activate` in each new terminal before using `node`, `npm`, or `npx` in this project. It selects the installed project-local Node.js 22 runtime and browser-test downloads. The system Node.js currently has a `libsimdjson` library mismatch. The activation file and runtime are local to this checkout and are not included in Git.

For a fresh checkout with a working Node.js installation:

```bash
cd interviewready
npm ci
# Create .env only if it does not already exist.
test -f .env || cp .env.example .env
npm run dev
```

Open the Local URL printed in the terminal (usually http://localhost:5173).

## Quick class demonstration

No key is required. Leave `DEMO_MODE=true` in `.env`. Click **Try a demo**, review the fictional software engineering internship profile, and click **Begin interview**. Use **Use a fictional sample answer** for each question, then continue to the feedback report. The second question follows up on the first answer and counts toward the chosen session length. Review STAR guidance, retry a question, and open **My progress**. Demo scores and feedback are fixed, clearly labeled illustrative examples, never an AI assessment. Demo questions adapt the role and sample project name; they do not semantically analyze the resume.

## Phone demo for judges

For an in-room demo, connect the presentation laptop and judges’ phones to the same Wi-Fi or hotspot. With the project’s Node environment active, build and serve the demo on the laptop:

```bash
npm run build
DEMO_MODE=true npm start -- --hostname 0.0.0.0
```

In a second terminal, use the laptop’s Wi-Fi IPv4 address from its network settings. With `qrencode` installed, generate a slide-ready PNG:

```bash
npm run demo:qr -- http://<laptop-wifi-ip>:5173
```

Replace `<laptop-wifi-ip>` with the actual address before running the command. Open `outputs/iready-demo-qr.png` or put it on a slide. Scanning it opens the prefilled fictional profile. Judges can tap **Begin interview**, use the sample answers, and see the demo report. Keep the server running and test a scan from a phone on the same network. If the venue Wi-Fi blocks device-to-device connections, use a shared hotspot or a hosted HTTPS app URL. Regenerate the QR whenever the address changes.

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

No login, payment, or database. Starting an interview saves the position, job description, resume text, and interview settings in this browser. Open **My progress** → **Saved positions** → **Practice again** to reuse a profile, or choose **Use last saved resume** in the interview brief for a different position. The browser keeps up to 30 profiles and 30 completed session summaries. Raw answers disappear on refresh. Use **Clear saved data** to remove saved profiles, resume text, and session summaries. Storage errors are surfaced. Live mode sends the profile and answers to OpenAI; demo mode does not. The provider request uses `store:false`; provider policies still apply. No analytics are added.

Practice scores are not hiring predictions and are not calibrated across roles or interview types. The prototype evaluates text only. Live output may need human review. No live provider call is needed to demonstrate the complete flow.

## Checks

On the existing CachyOS setup, first run `source .sites-runtime/activate` from the project folder in your current terminal.

```bash
npx tsc --noEmit
node --import tsx tests/interview.test.mjs
npm run build
```

The original hosting and Vinext scaffolding is retained, but local commands use standard Next.js for Node.js HTTPS/DNS support; local use does not require registration or deployment. `.env` is ignored. Do not commit API keys.

## Resume files and job links

In the interview brief, **Upload resume** reads text-based PDF or DOCX files in the browser. Starting an interview saves the extracted text in this browser. Supports files up to 5 MB and PDFs up to 20 pages; extracted text is limited to 12,000 characters with a visible notice. Scanned PDFs require pasted text; OCR and password-protected documents are not supported. Review and edit the extracted text before starting.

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
# Existing CachyOS setup: run from the project folder.
source .sites-runtime/activate
npm run build
npm start
```

On other setups with a working system Node.js, omit the `source` command.

Open http://localhost:5173. Stop any previous development server first. Browser tests run the production build separately on port 5174.
