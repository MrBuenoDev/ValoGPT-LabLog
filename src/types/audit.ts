export interface CriterionResult {
  id: string;
  criterion: string;
  maxMarks: number | null;
  estimatedMarks: number | null;
  status: "passed" | "partial" | "missing";
  evidenceQuote: string;
  gapAnalysis: string;
  actionableFix: string;
}

export interface FormattingCheck {
  item: string;
  passed: boolean;
  note: string;
}

export interface AuditResponse {
  readinessScore: number; // 0 to 100
  verdictLabel: "Needs Revision" | "Submission Ready" | "Distinction Standard";
  totalEstimatedMarks: string; // e.g., "26 / 40 marks"
  executiveSummary: string;
  criteriaBreakdown: CriterionResult[];
  formattingChecklist: FormattingCheck[];
}
