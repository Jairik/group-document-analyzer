import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { parseDocument } from "@/lib/parsers";
import { chunkText, generateEmbeddings } from "@/lib/embeddings";
import { addChunks } from "@/lib/chroma";
import Anthropic from "@anthropic-ai/sdk";

const ALLOWED_EXTENSIONS = new Set(["pdf", "txt", "md", "docx", "webp"]);
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

function getExtension(filename: string): string {
  const parts = filename.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

async function summarizeWithClaude(text: string): Promise<string> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  // Limit text to ~15k tokens (roughly 60k chars) to avoid context limits
  const truncated = text.length > 60000 ? text.slice(0, 60000) + "..." : text;

  const response = await client.messages.create({
    model: "claude-opus-4-5",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Please provide a concise summary (3-5 paragraphs) of the following document. Focus on the main topics, key findings, and important details.\n\nDocument content:\n\n${truncated}`,
      },
    ],
  });

  const textContent = response.content.find((c) => c.type === "text");
  return textContent?.type === "text"
    ? textContent.text
    : "Summary unavailable.";
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File too large (max 50 MB)" },
      { status: 400 }
    );
  }

  const ext = getExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type: .${ext}. Allowed: pdf, txt, md, docx, webp` },
      { status: 400 }
    );
  }

  // Create initial DB record
  const document = await prisma.document.create({
    data: {
      name: file.name,
      fileType: ext,
      status: "processing",
    },
  });

  // Process in background (fire-and-forget with status tracking)
  processDocument(document.id, file, ext).catch((err) => {
    console.error(`Failed to process document ${document.id}:`, err);
    prisma.document
      .update({
        where: { id: document.id },
        data: { status: "error", errorMsg: String(err) },
      })
      .catch(console.error);
  });

  return NextResponse.json(document);
}

async function processDocument(
  documentId: string,
  file: File,
  ext: string
): Promise<void> {
  // 1. Parse
  const buffer = Buffer.from(await file.arrayBuffer());
  const text = await parseDocument(buffer, ext, file.name);

  // 2. Summarize
  const summary = await summarizeWithClaude(text);

  // Update DB with summary
  await prisma.document.update({
    where: { id: documentId },
    data: { summary },
  });

  // 3. Chunk + Embed + Store in ChromaDB
  const chunks = chunkText(text, 500, 50);
  if (chunks.length > 0) {
    const embeddings = await generateEmbeddings(chunks);
    try {
      await addChunks(documentId, file.name, chunks, embeddings);
    } catch (err) {
      console.warn("ChromaDB unavailable, skipping vector storage:", err);
    }
  }

  // 4. Mark as ready
  await prisma.document.update({
    where: { id: documentId },
    data: { status: "ready" },
  });
}
