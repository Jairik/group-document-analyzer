import Anthropic from "@anthropic-ai/sdk";

async function parsePdf(buffer: Buffer): Promise<string> {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  const result = await parser.getText();
  return result.text;
}

async function parseDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function parseDocument(
  buffer: Buffer,
  fileType: string,
  fileName: string
): Promise<string> {
  const ext = fileType.toLowerCase();

  if (ext === "txt" || ext === "md") {
    return buffer.toString("utf-8");
  }

  if (ext === "pdf") {
    return await parsePdf(buffer);
  }

  if (ext === "docx") {
    return await parseDocx(buffer);
  }

  if (ext === "webp" || ext === "png" || ext === "jpg" || ext === "jpeg") {
    return await extractTextFromImageWithClaude(buffer, ext, fileName);
  }

  throw new Error(`Unsupported file type: ${ext}`);
}

async function extractTextFromImageWithClaude(
  buffer: Buffer,
  ext: string,
  fileName: string
): Promise<string> {
  const client = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  const mediaTypeMap: Record<string, "image/webp" | "image/png" | "image/jpeg"> = {
    webp: "image/webp",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
  };

  const mediaType = mediaTypeMap[ext] ?? "image/webp";
  const base64 = buffer.toString("base64");

  const response = await client.messages.create({
    model: "claude-opus-4-5",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mediaType,
              data: base64,
            },
          },
          {
            type: "text",
            text: `Please extract and transcribe ALL text visible in this image named "${fileName}". Return only the extracted text, preserving the structure as much as possible.`,
          },
        ],
      },
    ],
  });

  const textContent = response.content.find((c) => c.type === "text");
  return textContent?.type === "text" ? textContent.text : "";
}
