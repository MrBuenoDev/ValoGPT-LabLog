# LabLog — Pre-Flight Rubric Auditor

Automated Lab Report & Rubric Pre-Flight Checker for university students. Built for the ILMU Hackathon.

## Features
- Upload (drag & drop) or paste a **marking rubric** and your **lab report draft** — `.pdf`, `.docx`, `.txt`, `.md` supported (`mammoth` for DOCX, `pdf-parse` for PDF).
- **Pre-Flight Audit** via the ILMU API (`/api/audit`): readiness score 0–100, verdict, estimated marks, criterion-by-criterion breakdown with evidence quotes, gap analysis and actionable fixes, plus a formatting checklist.
- **Client-side Privacy Redactor** (ON by default): masks Malaysian IC numbers, matric numbers, emails and phone numbers with `[REDACTED]` before anything leaves the browser.
- **Zero-login, zero-storage**: all processing is ephemeral and in-memory — no database, no accounts.
- One-click **"Load Sample Report & Rubric"** for instant demo.

## Getting started
```bash
npm install
cp .env.example .env.local   # fill in your ILMU credentials
npm run dev
```
Open http://localhost:3000, click **Load Sample Report & Rubric**, then **Run Pre-Flight Audit**.

## Environment variables
| Variable | Purpose |
|---|---|
| `ILMU_BASE_URL` | Base URL of the ILMU OpenAI-compatible API |
| `ILMU_API_KEY` | ILMU API key (required) |
| `ILMU_MODEL` | Model name (default `ilmu-mini-v3.3`) |

## Architecture
- `src/app/page.tsx` — main workspace (2-column uploader + audit CTA)
- `src/app/api/audit/route.ts` — ILMU chat completion with strict JSON schema + fence-stripping fallback parsing
- `src/app/api/extract/route.ts` — ephemeral PDF/DOCX text extraction for UI preview
- `src/lib/redactor.ts` — client-side PII masking
- `src/lib/extractor.ts` — server-side document extraction
- `src/types/audit.ts` — shared `AuditResponse` schema

## Docker deployment
The image uses Next.js `output: "standalone"` for a small production footprint.

```bash
# Build
docker build -t lablog:latest .

# Run (pass the key at runtime — never bake it into the image)
docker run -d -p 3000:3000 \
  -e ILMU_API_KEY=your-key-here \
  -e ILMU_BASE_URL=https://api.ilmu.ai/v1 \
  -e ILMU_MODEL=ilmu-glm-5.3 \
  lablog:latest
```

Or with Docker Compose — put `ILMU_API_KEY=...` in a `.env` file next to `compose.yaml`, then:
```bash
docker compose up -d --build
```
The app will be at http://localhost:3000.
