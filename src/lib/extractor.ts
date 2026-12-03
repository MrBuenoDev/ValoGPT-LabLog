import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export const ACCEPTED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "text/plain": "txt",
  "text/markdown": "md",
};

export function typeFromName(name: string): "pdf" | "docx" | "txt" | "md" | null {
  const ext = name.toLowerCase().split(".").pop();
  if (ext === "pdf") return "pdf";
  if (ext === "docx") return "docx";
  if (ext === "txt") return "txt";
  if (ext === "md") return "md";
  return null;
}

export interface ExtractResult {
  text: string;
  warning?: string;
}

export async function extractText(buffer: Buffer, kind: string): Promise<ExtractResult> {
  switch (kind) {
    case "pdf":
      return extractPdf(buffer);
    case "docx":
      return extractDocx(buffer);
    case "txt":
    case "md":
      return { text: buffer.toString("utf-8") };
    default:
      throw new Error("Unsupported file type. Please upload .pdf, .docx, .txt or .md.");
  }
}

async function extractPdf(buffer: Buffer): Promise<ExtractResult> {
  try {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    const result = await parser.getText();
    await parser.destroy();
    const text = result.text?.trim() ?? "";
    if (text.length < 50) {
      return {
        text,
        warning:
          "Very little text was extracted (fewer than 50 characters). This PDF may be scanned or image-only — please paste the text directly or use a text-based document.",
      };
    }
    return { text };
  } catch (err) {
    throw new Error(
      `Failed to parse PDF: ${err instanceof Error ? err.message : "unknown error"}`
    );
  }
}

async function extractDocx(buffer: Buffer): Promise<ExtractResult> {
  try {
    const { value } = await mammoth.extractRawText({ buffer });
    const text = value?.trim() ?? "";
    if (text.length < 50) {
      return {
        text,
        warning:
          "Very little text was extracted. The document may be mostly images or empty.",
      };
    }
    return { text };
  } catch (err) {
    throw new Error(
      `Failed to parse DOCX: ${err instanceof Error ? err.message : "unknown error"}`
    );
  }
}
