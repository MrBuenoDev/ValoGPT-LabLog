import { NextRequest, NextResponse } from "next/server";
import { extractText, typeFromName } from "@/lib/extractor";

export const runtime = "nodejs";

interface ExtractRequest {
  fileData?: string;
  fileName?: string;
}

/** Lightweight in-memory extraction endpoint so the UI can preview extracted text. */
export async function POST(req: NextRequest) {
  let body: ExtractRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const kind = body.fileName ? typeFromName(body.fileName) : null;
  if (!kind || !body.fileData) {
    return NextResponse.json(
      { error: "Unsupported or missing file. Use .pdf, .docx, .txt or .md." },
      { status: 400 }
    );
  }
  if (body.fileData.length > 20 * 1024 * 1024) {
    return NextResponse.json({ error: "File too large (max ~10 MB)." }, { status: 413 });
  }

  try {
    const buffer = Buffer.from(body.fileData, "base64");
    const { text, warning } = await extractText(buffer, kind);
    return NextResponse.json({ text, warning });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Extraction failed." },
      { status: 422 }
    );
  }
}
