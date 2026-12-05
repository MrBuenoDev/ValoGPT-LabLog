import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { extractText, typeFromName, type ExtractResult } from "@/lib/extractor";
import type { AuditResponse, CriterionResult } from "@/types/audit";

export const runtime = "nodejs";
export const maxDuration = 120;

const MODEL = process.env.ILMU_MODEL || "ilmu-mini-v3.3";
const MAX_CHARS = 60000;

interface AuditRequest {
  rubric?: { text?: string; fileName?: string; fileData?: string };
  draft?: { text?: string; fileName?: string; fileData?: string };
}

const DEFAULT_BASE_URL = "https://api.ilmu.ai/v1";
// The ILMUcode sandbox injects ILMU_BASE_URL=https://ilmu.invalid as a placeholder;
// it must not win over the app's own .env.local value.
function resolveBaseUrl(): string | undefined {
  const url = process.env.ILMU_BASE_URL;
  if (!url || url.includes("ilmu.invalid")) return undefined;
  return url;
}

function client(): OpenAI {
  const apiKey = process.env.ILMU_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ILMU_API_KEY is not configured on the server. Set it in .env.local."
    );
  }
  return new OpenAI({
    baseURL: resolveBaseUrl() ?? DEFAULT_BASE_URL,
    apiKey,
  });
}

/**
 * Robustly extracts a JSON object from an LLM response, stripping
 * markdown code fences and leading/trailing prose if present.
 */
function parseJsonLoose(raw: string): unknown {
  let text = raw.trim();
  // Strip ```json ... ``` fences
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fence) text = fence[1].trim();
  // Try direct parse first
  try {
    return JSON.parse(text);
  } catch {
    // Fall back to first { ... last } slice
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) {
      throw new Error("No JSON object found in model response.");
    }
    return JSON.parse(text.slice(start, end + 1));
  }
}

const VALID_VERDICTS = ["Needs Revision", "Submission Ready", "Distinction Standard"] as const;

/** Maps a raw readiness score to the canonical verdict label. */
function verdictFromScore(score: number): AuditResponse["verdictLabel"] {
  if (score >= 90) return "Distinction Standard";
  if (score >= 70) return "Submission Ready";
  return "Needs Revision";
}

/**
 * LLMs frequently return near-miss fields (numeric marks instead of
 * "4 / 20 marks", off-enum verdict labels, missing arrays). Coerce the
 * parsed object into a valid AuditResponse instead of rejecting it.
 */
function normalizeAuditResponse(value: unknown): AuditResponse | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;

  const readinessScore = Math.max(
    0,
    Math.min(100, Math.round(Number(v.readinessScore) || 0))
  );

  const verdictLabel = VALID_VERDICTS.includes(v.verdictLabel as never)
    ? (v.verdictLabel as AuditResponse["verdictLabel"])
    : verdictFromScore(readinessScore);

  // totalEstimatedMarks: accept "26 / 40 marks", "26/40", numbers, or sums
  let totalEstimatedMarks = String(v.totalEstimatedMarks ?? "").trim();
  if (!/marks/i.test(totalEstimatedMarks)) {
    if (/^\d+\s*\/\s*\d+$/.test(totalEstimatedMarks)) {
      totalEstimatedMarks = `${totalEstimatedMarks.replace(/\s+/g, " ")} marks`;
    } else {
      // Sum estimated/max marks from the breakdown as a fallback
      let sumEst = 0;
      let sumMax = 0;
      let hasMarks = false;
      if (Array.isArray(v.criteriaBreakdown)) {
        for (const c of v.criteriaBreakdown as Record<string, unknown>[]) {
          const max = Number(c?.maxMarks);
          const est = Number(c?.estimatedMarks);
          if (Number.isFinite(max) && max > 0) {
            hasMarks = true;
            sumMax += max;
            if (Number.isFinite(est)) sumEst += Math.min(est, max);
          }
        }
      }
      totalEstimatedMarks = hasMarks
        ? `${sumEst} / ${sumMax} marks`
        : "Marks not specified in rubric";
    }
  }

  const criteriaBreakdown = Array.isArray(v.criteriaBreakdown)
    ? (v.criteriaBreakdown as Record<string, unknown>[]).map((c, i) => {
        const status = ["passed", "partial", "missing"].includes(String(c?.status))
          ? (c!.status as CriterionResult["status"])
          : "missing";
        const maxMarks = Number.isFinite(Number(c?.maxMarks)) && c?.maxMarks !== null
          ? Number(c?.maxMarks)
          : null;
        const rawEst = Number(c?.estimatedMarks);
        const estimatedMarks =
          Number.isFinite(rawEst) && c?.estimatedMarks !== null
            ? maxMarks !== null
              ? Math.min(Math.max(0, Math.round(rawEst)), maxMarks)
              : Math.round(rawEst)
            : null;
        return {
          id: String(c?.id ?? `c${i + 1}`),
          criterion: String(c?.criterion ?? `Criterion ${i + 1}`),
          maxMarks,
          estimatedMarks,
          status,
          evidenceQuote: String(c?.evidenceQuote ?? ""),
          gapAnalysis: String(c?.gapAnalysis ?? ""),
          actionableFix: String(c?.actionableFix ?? ""),
        } satisfies CriterionResult;
      })
    : [];

  const formattingChecklist = Array.isArray(v.formattingChecklist)
    ? (v.formattingChecklist as Record<string, unknown>[]).map((f) => ({
        item: String(f?.item ?? "Check"),
        passed: Boolean(f?.passed),
        note: String(f?.note ?? ""),
      }))
    : [];

  return {
    readinessScore,
    verdictLabel,
    totalEstimatedMarks,
    executiveSummary: String(v.executiveSummary ?? ""),
    criteriaBreakdown,
    formattingChecklist,
  };
}

async function resolveText(
  part: { text?: string; fileName?: string; fileData?: string } | undefined,
  label: string
): Promise<{ text: string; warning?: string }> {
  if (!part || (!part.text?.trim() && !part.fileData)) {
    throw new Error(`${label} is required.`);
  }
  if (part.text?.trim()) {
    return { text: part.text };
  }
  const kind = part.fileName ? typeFromName(part.fileName) : null;
  if (!kind) {
    throw new Error(`${label}: unsupported file type. Use .pdf, .docx, .txt or .md.`);
  }
  // fileData is a base64 payload uploaded from the browser
  const fileData = part.fileData ?? "";
  const buffer = Buffer.from(fileData, "base64");
  const result: ExtractResult = await extractText(buffer, kind);
  return result;
}

const SYSTEM_PROMPT = `You are an exacting university lab-report teaching assistant running a "pre-flight audit": before a student submits, you compare their draft against the marking rubric and tell them exactly what to fix.

You will receive:
1. THE RUBRIC: criteria, each possibly with maximum marks.
2. THE DRAFT: the student's lab report text.

Rules:
- Judge ONLY criteria present in the rubric.
- status is "passed" when the draft clearly satisfies the criterion, "partial" when partially satisfied, "missing" when absent or far below expectation.
- evidenceQuote MUST be a short verbatim quote (<= 25 words) from the draft, or "" if missing.
- gapAnalysis explains concisely what is lacking. actionableFix gives a concrete, specific rewrite/insertion instruction.
- estimatedMarks and maxMarks are integers or null when the rubric has no marks. Never exceed maxMarks.
- formattingChecklist: check typical formatting items that are inferable from the draft/rubric (e.g. abstract present, references section, figures/tables mentioned, headings structure, word count sanity). If not assessable, passed=false with an honest note.
- readinessScore: 0-100 holistic readiness. verdictLabel: "Needs Revision" (<70), "Submission Ready" (70-89), "Distinction Standard" (>=90).
- totalEstimatedMarks: a string like "26 / 40 marks" summing estimatedMarks where marks exist.

Respond with ONLY a single JSON object, no prose, matching exactly:
{
  "readinessScore": <integer 0-100>,
  "verdictLabel": "Needs Revision" | "Submission Ready" | "Distinction Standard",
  "totalEstimatedMarks": "<est> / <max> marks",
  "executiveSummary": "<2-4 sentence summary of readiness and the single biggest issue>",
  "criteriaBreakdown": [
    { "id": "c1", "criterion": "<rubric criterion>", "maxMarks": <int|null>, "estimatedMarks": <int|null>, "status": "passed"|"partial"|"missing", "evidenceQuote": "<verbatim quote or empty>", "gapAnalysis": "<what's lacking>", "actionableFix": "<specific fix>" }
  ],
  "formattingChecklist": [ { "item": "<check>", "passed": true|false, "note": "<why>" } ]
}`;

export async function POST(req: NextRequest) {
  let body: AuditRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let rubric: ExtractResult;
  let draft: ExtractResult;
  try {
    rubric = await resolveText(body.rubric, "Rubric");
    draft = await resolveText(body.draft, "Student draft");
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to read inputs." },
      { status: 400 }
    );
  }

  if (rubric.warning && rubric.text.length < 50) {
    return NextResponse.json(
      { error: `Rubric extraction failed: ${rubric.warning}` },
      { status: 400 }
    );
  }
  if (draft.warning && draft.text.length < 50) {
    return NextResponse.json(
      { error: `Draft extraction failed: ${draft.warning}` },
      { status: 400 }
    );
  }

  const userPrompt = `=== RUBRIC ===\n${rubric.text.slice(0, MAX_CHARS)}\n\n=== STUDENT DRAFT ===\n${draft.text.slice(0, MAX_CHARS)}`;

  try {
    const openai = client();
    const completion = await openai.chat.completions.create({
      model: MODEL,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content ?? "";
    let parsed: unknown;
    try {
      parsed = parseJsonLoose(raw);
    } catch {
      return NextResponse.json(
        { error: "The AI audit returned an unreadable response. Please try again." },
        { status: 502 }
      );
    }

    // Repair near-miss responses instead of rejecting them outright
    const normalized = normalizeAuditResponse(parsed);
    if (!normalized) {
      return NextResponse.json(
        { error: "The AI audit response did not match the expected schema. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json(normalized satisfies AuditResponse);  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error contacting the AI service.";
    return NextResponse.json({ error: `Audit failed: ${message}` }, { status: 502 });
  }
}
