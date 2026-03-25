import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { generateEmbedding } from "@/lib/embeddings";
import { queryChunks } from "@/lib/chroma";

const MAX_CONTEXT_CHUNKS = 5;

export async function POST(request: NextRequest) {
  const { question, documentIds } = await request.json();

  if (!question?.trim()) {
    return new Response(JSON.stringify({ error: "Question is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!documentIds?.length) {
    return new Response(
      JSON.stringify({ error: "Please select at least one document" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  let contextChunks: string[] = [];
  let chunkMetas: Record<string, string>[] = [];

  // Retrieve relevant chunks from ChromaDB
  try {
    const queryEmbedding = await generateEmbedding(question);
    const results = await queryChunks(
      queryEmbedding,
      documentIds,
      MAX_CONTEXT_CHUNKS
    );
    contextChunks = results.documents[0] ?? [];
    chunkMetas = results.metadatas[0] ?? [];
  } catch (err) {
    console.warn("ChromaDB query failed, proceeding without context:", err);
  }

  // Build context string
  const contextParts = contextChunks.map((chunk, i) => {
    const meta = chunkMetas[i];
    const docName = meta?.documentName ?? "Unknown";
    return `[${docName}]: ${chunk}`;
  });
  const context =
    contextParts.length > 0
      ? contextParts.join("\n\n---\n\n")
      : "No relevant context found in the selected documents.";

  const systemPrompt = `You are a helpful research assistant that answers questions based on provided document excerpts.

IMPORTANT INSTRUCTIONS:
1. Base your answers ONLY on the provided document excerpts below.
2. You MUST cite your sources using the format "According to [Document_Name]..." or "[Document_Name] states that..."
3. If the provided context does not contain enough information to answer the question, clearly state that.
4. Be precise and accurate. Do not fabricate information.
5. When multiple documents are relevant, cite each one.

Document excerpts:
${context}`;

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const stream = client.messages.stream({
          model: "claude-opus-4-5",
          max_tokens: 2048,
          system: systemPrompt,
          messages: [{ role: "user", content: question }],
        });

        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            const data = JSON.stringify({ text: event.delta.text });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }
        }

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
