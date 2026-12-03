"use client";

import { useCallback, useRef, useState } from "react";
import { FileText, UploadCloud, X, AlertTriangle } from "lucide-react";

export interface PanelSource {
  text: string;
  fileName?: string;
  warning?: string;
}

interface UploadPanelProps {
  title: string;
  description: string;
  source: PanelSource | null;
  onSource: (source: PanelSource | null) => void;
  extra?: React.ReactNode;
  allowPdf?: boolean;
}

const ACCEPT = ".pdf,.docx,.txt,.md";

export default function UploadPanel({
  title,
  description,
  source,
  onSource,
  extra,
  allowPdf = true,
}: UploadPanelProps) {
  const [tab, setTab] = useState<"upload" | "paste">("upload");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const extractFile = useCallback(
    async (file: File) => {
      const ext = file.name.toLowerCase().split(".").pop();
      if (!ext || !["pdf", "docx", "txt", "md"].includes(ext)) {
        setError("Unsupported file type. Use .pdf, .docx, .txt or .md.");
        return;
      }
      if (ext === "pdf" && !allowPdf) {
        setError("PDF is not accepted for this input.");
        return;
      }
      setError(null);
      setBusy(true);
      try {
        const buffer = await file.arrayBuffer();
        const base64 = btoa(
          Array.from(new Uint8Array(buffer), (b) => String.fromCharCode(b)).join("")
        );
        // Client-side extraction for txt/md; pdf/docx are extracted server-side.
        if (ext === "txt" || ext === "md") {
          onSource({ text: new TextDecoder().decode(buffer), fileName: file.name });
        } else {
          // Send base64 to a lightweight extract endpoint so the panel can show text + warning
          const res = await fetch("/api/extract", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileData: base64, fileName: file.name }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Extraction failed.");
          onSource({
            text: data.text,
            fileName: file.name,
            warning: data.warning,
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to read file.");
      } finally {
        setBusy(false);
      }
    },
    [allowPdf, onSource]
  );

  const words = source?.text ? source.text.trim().split(/\s+/).filter(Boolean).length : 0;
  const chars = source?.text?.length ?? 0;

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">{title}</h2>
          <p className="mt-0.5 text-sm text-[#475569]">{description}</p>
        </div>
        {source && (
          <button
            type="button"
            onClick={() => onSource(null)}
            className="rounded-md p-1.5 text-[#475569] hover:bg-[#F1F5F9]"
            aria-label="Clear input"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mb-4 flex gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-sm">
        <button
          type="button"
          onClick={() => setTab("upload")}
          className={`flex-1 rounded-md px-3 py-1.5 font-medium transition-colors ${
            tab === "upload" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
          }`}
        >
          Upload File
        </button>
        <button
          type="button"
          onClick={() => setTab("paste")}
          className={`flex-1 rounded-md px-3 py-1.5 font-medium transition-colors ${
            tab === "paste" ? "bg-white text-[#0F172A] shadow-sm" : "text-[#475569]"
          }`}
        >
          Paste Text
        </button>
      </div>

      {tab === "upload" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void extractFile(file);
          }}
          onClick={() => fileRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors ${
            dragging
              ? "border-[#4F46E5] bg-[#EEF2FF]"
              : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8]"
          }`}
        >
          <UploadCloud className="mb-2 h-8 w-8 text-[#475569]" />
          <p className="text-sm font-medium text-[#0F172A]">
            {busy ? "Extracting text..." : "Drag & drop or click to browse"}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            {allowPdf ? "PDF, DOCX, TXT or MD" : "TXT, DOCX or MD"} · max 10 MB
          </p>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void extractFile(file);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        <textarea
          value={source?.text ?? ""}
          onChange={(e) =>
            onSource({ text: e.target.value, fileName: source?.fileName })
          }
          placeholder={`Paste your ${title.toLowerCase()} here...`}
          className="h-48 w-full resize-y rounded-lg border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
        />
      )}

      {error && (
        <p className="mt-3 flex items-start gap-1.5 text-sm text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      {source?.warning && !error && (
        <p className="mt-3 flex items-start gap-1.5 text-sm text-[#B45309]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {source.warning}
        </p>
      )}

      {source?.text?.trim() && (
        <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
          <div className="flex items-center gap-2 text-xs text-[#475569]">
            <FileText className="h-3.5 w-3.5" />
            <span>{source.fileName ?? "Pasted text"}</span>
          </div>
          <div className="text-xs text-[#475569]">
            {words.toLocaleString()} words · {chars.toLocaleString()} chars
          </div>
        </div>
      )}

      {extra}
    </div>
  );
}
