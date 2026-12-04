"use client";

import { useMemo, useState } from "react";
import {
  FlaskConical,
  ScrollText,
  FileEdit,
  ShieldCheck,
  Play,
  Loader2,
  AlertTriangle,
  Sparkles,
  Lock,
} from "lucide-react";
import UploadPanel, { type PanelSource } from "@/components/UploadPanel";
import ResultsDashboard from "@/components/ResultsDashboard";
import { redactPersonalInfo } from "@/lib/redactor";
import { SAMPLE_RUBRIC, SAMPLE_DRAFT } from "@/lib/sampleData";
import type { AuditResponse } from "@/types/audit";

const AUDIT_STAGES = [
  "Extracting text...",
  "Mapping rubric criteria...",
  "Generating actionable fixes...",
];

export default function Home() {
  const [rubric, setRubric] = useState<PanelSource | null>(null);
  const [draft, setDraft] = useState<PanelSource | null>(null);
  const [redactOn, setRedactOn] = useState(true);
  const [status, setStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [stage, setStage] = useState(0);
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [redactedCount, setRedactedCount] = useState(0);

  const canRun = Boolean(rubric?.text.trim() && draft?.text.trim() && status !== "running");

  function loadSample() {
    setRubric({ text: SAMPLE_RUBRIC, fileName: "sample-rubric.txt" });
    setDraft({ text: SAMPLE_DRAFT, fileName: "sample-draft.txt" });
    setAudit(null);
    setStatus("idle");
    setError(null);
    setRedactedCount(0);
  }

  async function runAudit() {
    if (!rubric?.text.trim() || !draft?.text.trim()) return;
    setStatus("running");
    setError(null);
    setAudit(null);
    setStage(0);

    const stageTimer = setInterval(() => {
      setStage((s) => Math.min(s + 1, AUDIT_STAGES.length - 1));
    }, 2500);

    try {
      let draftText = draft.text;
      let count = 0;
      if (redactOn) {
        const result = redactPersonalInfo(draftText);
        draftText = result.text;
        count = result.count;
      }
      setRedactedCount(count);

      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rubric: { text: rubric.text, fileName: rubric.fileName },
          draft: { text: draftText, fileName: draft.fileName },
        }),
      });
      // The API always returns JSON, but a crashed/mis-built server can return
      // an HTML error page — parse defensively so we show a useful message.
      const raw = await res.text();
      let data: unknown;
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(
          `Server error (HTTP ${res.status}). The audit API did not return JSON — is the server running a valid build?`
        );
      }
      if (!res.ok) {
        const errMsg =
          typeof data === "object" && data !== null && "error" in data
            ? String((data as { error: unknown }).error)
            : `Audit failed (HTTP ${res.status}).`;
        throw new Error(errMsg);
      }
      setAudit(data as AuditResponse);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit failed.");
      setStatus("error");
    } finally {
      clearInterval(stageTimer);
    }
  }

  const badge = useMemo(
    () => (
      <span className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#475569]">
        Pre-Flight Rubric Auditor
      </span>
    ),
    []
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4F46E5]">
              <FlaskConical className="h-5 w-5 text-white" />
            </span>
            <span className="text-lg font-bold tracking-tight text-[#0F172A]">LabLog</span>
            {badge}
          </div>
          <button type="button" onClick={loadSample} className="btn-secondary">
            <Sparkles className="h-4 w-4" />
            Load Sample Report &amp; Rubric
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Trust banner */}
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-[#475569]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#4F46E5]" />
          In-memory analysis only — your assignment draft and rubric are never stored on our servers.
        </div>

        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Check your lab report before you submit
          </h1>
          <p className="mt-1 text-[#475569]">
            Upload your marking rubric and your draft — get a criterion-by-criterion readiness audit in seconds.
          </p>
        </div>

        {/* Two-column workspace */}
        <div className="grid gap-6 lg:grid-cols-2">
          <UploadPanel
            title="Assignment Rubric"
            description="The marking scheme from your lecturer."
            source={rubric}
            onSource={(s) => {
              setRubric(s);
              setAudit(null);
              setStatus("idle");
            }}
          />
          <UploadPanel
            title="Student Draft"
            description="Your lab report draft, ready for review."
            source={draft}
            onSource={(s) => {
              setDraft(s);
              setAudit(null);
              setStatus("idle");
            }}
            extra={
              <label className="mt-4 flex cursor-pointer items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-medium text-[#0F172A]">
                  <Lock className="h-4 w-4 text-[#4F46E5]" />
                  Auto-Redact Personal Info
                </span>
                <span className="flex items-center gap-2">
                  {redactOn && redactedCount > 0 && (
                    <span className="text-xs text-[#475569]">
                      {redactedCount} item{redactedCount === 1 ? "" : "s"} redacted
                    </span>
                  )}
                  <span
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      redactOn ? "bg-[#4F46E5]" : "bg-[#CBD5E1]"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                        redactOn ? "translate-x-[18px]" : "translate-x-[3px]"
                      }`}
                    />
                  </span>
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={redactOn}
                    onChange={(e) => setRedactOn(e.target.checked)}
                  />
                </span>
              </label>
            }
          />
        </div>

        {/* CTA */}
        <button
          type="button"
          onClick={runAudit}
          disabled={!canRun}
          className="btn-primary mt-6 w-full py-3 text-base"
        >
          {status === "running" ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              {AUDIT_STAGES[stage]}
            </>
          ) : (
            <>
              <Play className="h-5 w-5" />
              Run Pre-Flight Audit
            </>
          )}
        </button>

        {!rubric?.text.trim() || !draft?.text.trim() ? (
          <p className="mt-3 text-center text-sm text-[#94A3B8]">
            Add both a rubric and a draft to enable the audit.
          </p>
        ) : null}

        {error && (
          <div className="mt-6 flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Results */}
        {audit && (
          <div className="mt-8">
            <ResultsDashboard audit={audit} />
          </div>
        )}

        <footer className="mt-12 flex items-center justify-center gap-2 text-xs text-[#94A3B8]">
          <ScrollText className="h-3.5 w-3.5" />
          <FileEdit className="h-3.5 w-3.5" />
          LabLog · Built for the ILMU Hackathon · No accounts, no storage, no tracking
        </footer>
      </main>
    </div>
  );
}
