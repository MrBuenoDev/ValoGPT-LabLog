"use client";

import {
  CheckCircle2,
  CircleSlash,
  CircleAlert,
  Gauge,
  ListChecks,
  Lightbulb,
} from "lucide-react";
import type { AuditResponse, CriterionResult } from "@/types/audit";

const STATUS_STYLES: Record<
  CriterionResult["status"],
  { badge: string; icon: React.ReactNode; label: string }
> = {
  passed: {
    badge: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    icon: <CheckCircle2 className="h-4 w-4 text-[#059669]" />,
    label: "Passed",
  },
  partial: {
    badge: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    icon: <CircleAlert className="h-4 w-4 text-[#D97706]" />,
    label: "Partial",
  },
  missing: {
    badge: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
    icon: <CircleSlash className="h-4 w-4 text-[#DC2626]" />,
    label: "Missing",
  },
};

const VERDICT_STYLES: Record<AuditResponse["verdictLabel"], string> = {
  "Needs Revision": "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
  "Submission Ready": "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
  "Distinction Standard": "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
};

function scoreColor(score: number): string {
  if (score >= 90) return "#059669";
  if (score >= 70) return "#1D4ED8";
  return "#DC2626";
}

export default function ResultsDashboard({ audit }: { audit: AuditResponse }) {
  const { readinessScore, verdictLabel, totalEstimatedMarks, executiveSummary, criteriaBreakdown, formattingChecklist } =
    audit;

  return (
    <div className="space-y-6">
      {/* Summary row */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="card flex items-center gap-4 p-5">
          <Gauge className="h-9 w-9 text-[#4F46E5]" />
          <div>
            <p className="text-sm text-[#475569]">Readiness Score</p>
            <p className="text-2xl font-bold" style={{ color: scoreColor(readinessScore) }}>
              {readinessScore}/100
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-5">
          <div>
            <p className="mb-1 text-sm text-[#475569]">Verdict</p>
            <span
              className={`inline-block rounded-full border px-3 py-1 text-sm font-semibold ${VERDICT_STYLES[verdictLabel]}`}
            >
              {verdictLabel}
            </span>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-5">
          <ListChecks className="h-9 w-9 text-[#4F46E5]" />
          <div>
            <p className="text-sm text-[#475569]">Estimated Marks</p>
            <p className="text-xl font-bold text-[#0F172A]">{totalEstimatedMarks}</p>
          </div>
        </div>
      </div>

      {/* Executive summary */}
      <div className="card p-5">
        <h3 className="mb-2 text-base font-semibold text-[#0F172A]">Executive Summary</h3>
        <p className="text-sm leading-relaxed text-[#475569]">{executiveSummary}</p>
      </div>

      {/* Criteria breakdown */}
      <div className="card p-5">
        <h3 className="mb-4 text-base font-semibold text-[#0F172A]">
          Criteria Breakdown ({criteriaBreakdown.length})
        </h3>
        <div className="space-y-4">
          {criteriaBreakdown.map((c) => {
            const style = STATUS_STYLES[c.status];
            return (
              <div key={c.id} className="rounded-lg border border-[#E2E8F0] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {style.icon}
                    <span className="font-medium text-[#0F172A]">{c.criterion}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.maxMarks !== null && (
                      <span className="text-sm font-medium text-[#475569]">
                        {c.estimatedMarks !== null ? `${c.estimatedMarks}` : "—"}/{c.maxMarks} marks
                      </span>
                    )}
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
                    >
                      {style.label}
                    </span>
                  </div>
                </div>
                {c.evidenceQuote && (
                  <blockquote className="mt-3 border-l-2 border-[#CBD5E1] pl-3 text-sm italic text-[#475569]">
                    “{c.evidenceQuote}”
                  </blockquote>
                )}
                <p className="mt-3 text-sm text-[#475569]">
                  <span className="font-medium text-[#0F172A]">Gap:</span> {c.gapAnalysis}
                </p>
                <p className="mt-2 flex items-start gap-1.5 text-sm text-[#0F172A]">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
                  <span>
                    <span className="font-medium">Fix:</span> {c.actionableFix}
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Formatting checklist */}
      <div className="card p-5">
        <h3 className="mb-4 text-base font-semibold text-[#0F172A]">Formatting Checklist</h3>
        <ul className="divide-y divide-[#E2E8F0]">
          {formattingChecklist.map((f, i) => (
            <li key={i} className="flex items-start gap-3 py-3">
              {f.passed ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
              ) : (
                <CircleSlash className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              )}
              <div>
                <p className="text-sm font-medium text-[#0F172A]">{f.item}</p>
                <p className="mt-0.5 text-sm text-[#475569]">{f.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
