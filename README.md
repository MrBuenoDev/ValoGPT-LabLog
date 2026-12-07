# LabLog — Automated Lab Report & Rubric Pre-Flight Auditor

**Built for ILMUcode: Jom Bina Hackathon (by YTL AI Labs)**  
**Live Application:** [https://valogpt-lablog.vercel.app](https://valogpt-lablog.vercel.app)

**LabLog** is a zero-login, privacy-first pre-flight auditing tool for Malaysian university students. Before submitting lab reports, Software Requirements Specifications (SRS), or technical coursework, students upload their lecturer's marking rubric alongside their draft to uncover missing criteria, formatting gaps, and actionable fixes—preventing avoidable mark deductions.

> **Privacy & PDPA Compliance (Section 16.2):** LabLog processes all documents **ephemerally in memory**. No user accounts, no database storage, no file retention, and built-in client-side PII redaction before any text reaches the ILMU API.

---

## Why LabLog? (The Real-World Problem)

University students routinely lose 10–25% of their assignment marks not from lack of technical effort, but from overlooking granular rubric criteria (e.g., missing requirement IDs, unreferenced architecture diagrams, omitted test verification logs, or non-standard IEEE citations). Manual cross-checking against multi-page rubric PDFs is tedious and error-prone under tight submission deadlines.

**LabLog solves this in under 15 seconds:**
1. **Upload Rubric & Draft:** Supports `.pdf`, `.docx`, `.txt`, `.md`, or direct text paste.
2. **Client-Side PII Redaction:** Automatically masks Malaysian IC numbers, student matric IDs, emails, and phone numbers in the browser before transmission.
3. **Structured Rubric Audit:** Powered by **ILMU**, LabLog maps every rubric criterion against the draft, extracts verbatim evidence quotes, diagnoses gaps, and generates copy-pasteable fixes.
4. **Iterative Score Tracking:** Students revise their draft and re-audit in the same session to verify measurable readiness gains before final submission.

---

## Key Features

- **1-Click Judge & Reviewer Demo (`Load Sample Report & Rubric`):** Pre-loaded with a realistic 40-mark Software Engineering Lab Report / SRS rubric and sample draft so reviewers can test the end-to-end audit immediately without hunting for files.
- **Readiness Score & Verdict Engine:** Calculates a `0–100%` readiness score (`Needs Revision`, `Submission Ready`, or `Distinction Standard`) alongside estimated marks (e.g., `26 / 40 marks`).
- **Before & After Re-Audit Delta Tracker:** Retains previous session scores in React state so students see exact percentage improvements after applying fixes.
- **Criterion-by-Criterion Breakdown:** Filterable cards (`All`, `Missing`, `Partial`, `Passed`) displaying verbatim draft evidence, gap analysis, and copyable remediation steps.
- **Structural & Formatting Pre-Flight Checklist:** Verifies cover metadata, section numbering, figure/table captions, reference formatting, and structural completeness.
- **Export & Print-Ready Checklist:** One-click Markdown task-list export (`- [ ] ...`) and clean `@media print` CSS for saving a PDF revision guide.
- **Scanned PDF Detection:** Automatically detects image-only/scanned PDFs (`< 50` extractable characters) and prompts the user to paste text rather than failing silently.

---

## Privacy-First Architecture (Client-Side PII Redactor)

To comply with Malaysia's Personal Data Protection Act (PDPA) and Hackathon Section 16.2 rules against collecting sensitive personal data, LabLog enforces **Browser-First Redaction** (`src/lib/redactor.ts`) prior to calling `/api/audit`:

- **Malaysian NRIC Numbers:** `850101-01-1234` → `[REDACTED]`
- **University Matric Numbers:** e.g., `A185432` / `98765` → `[REDACTED]`
- **Email Addresses & Phone Numbers (`+60` / `01x`):** → `[REDACTED]`

A live counter displays the exact number of masked identifiers, with a toggle switch enabled by default.

---

## System Architecture

```text
src/
├── app/
│   ├── page.tsx                  # Main 2-column workspace, sample loader & state management
│   ├── api/
│   │   ├── audit/route.ts        # ILMU chat completion → normalized AuditResponse JSON
│   │   └── extract/route.ts      # Ephemeral server-side PDF/DOCX text extraction
├── components/
│   ├── UploadPanel.tsx           # Drag-and-drop uploader, paste-text fallback & PII counter
│   └── ResultsDashboard.tsx      # Readiness gauge, score delta, filterable cards & checklist
├── lib/
│   ├── redactor.ts               # Client-side regex PII scrubber
│   ├── extractor.ts              # Document parsing via pdf-parse & mammoth
│   └── sampleData.ts             # Built-in 40-mark SE Lab Report rubric & draft
└── types/
    └── audit.ts                  # Strict TypeScript interfaces for AuditResponse
```

---

## 👥 Team

**Team Syntax & Solusi** — built for ILMUcode: Jom Bina Hackathon.

| Member | Role | Contribution |
|---|---|---|
| **Fernandez Rugu** | Team Lead & Full-Stack Developer | Product vision, audit API with ILMU integration, strict JSON schema design, deployment (Vercel + Docker) |
| **Annie Juliah** | AI & Quality Engineer | Prompt engineering for rubric analysis, LLM response normalization, privacy redactor, testing |
| **Daniel Naseem Iman bin Zamizan** | Research & Architecture Lead | System architecture design, rubric research & sample data, technical documentation, demo preparation |

---

*LabLog · No accounts, no storage, no tracking.*
