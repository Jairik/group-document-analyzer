// eslint-disable-next-line @typescript-eslint/no-explicit-any
let embedder: any = null;

async function getEmbedder() {
  if (!embedder) {
    const { pipeline } = await import("@huggingface/transformers");
    embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
      device: "cpu",
    });
  }
  return embedder;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const embedderInstance = await getEmbedder();
  const output = await embedderInstance(text, {
    pooling: "mean",
    normalize: true,
  });
  // output.data is a Float32Array
  return Array.from(output.data as Float32Array);
}

export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  const embeddings: number[][] = [];
  for (const text of texts) {
    embeddings.push(await generateEmbedding(text));
  }
  return embeddings;
}

export function chunkText(
  text: string,
  chunkSize: number = 500,
  chunkOverlap: number = 50
): string[] {
  const chunks: string[] = [];
  const sentences = text.split(/(?<=[.!?])\s+/);
  let current = "";

  for (const sentence of sentences) {
    if ((current + " " + sentence).trim().length <= chunkSize) {
      current = (current + " " + sentence).trim();
    } else {
      if (current) {
        chunks.push(current);
        // overlap: keep last part
        const words = current.split(" ");
        current =
          words.slice(Math.max(0, words.length - chunkOverlap)).join(" ") +
          " " +
          sentence;
        current = current.trim();
      } else {
        // sentence itself is longer than chunkSize, split by chars
        for (let i = 0; i < sentence.length; i += chunkSize - chunkOverlap) {
          chunks.push(sentence.slice(i, i + chunkSize));
        }
        current = "";
      }
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks.filter((c) => c.length > 0);
}
