import { ChromaClient, Collection } from "chromadb";

const COLLECTION_NAME = "documents";

let client: ChromaClient | null = null;

function getClient(): ChromaClient {
  if (!client) {
    client = new ChromaClient({
      path: process.env.CHROMA_URL ?? "http://localhost:8000",
    });
  }
  return client;
}

export async function getCollection(): Promise<Collection> {
  const c = getClient();
  return await c.getOrCreateCollection({
    name: COLLECTION_NAME,
    metadata: { description: "Document chunks for RAG" },
  });
}

export async function addChunks(
  documentId: string,
  documentName: string,
  chunks: string[],
  embeddings: number[][]
): Promise<void> {
  const collection = await getCollection();
  const ids = chunks.map((_, i) => `${documentId}_chunk_${i}`);
  const metadatas = chunks.map(() => ({
    documentId,
    documentName,
  }));

  await collection.add({
    ids,
    embeddings,
    documents: chunks,
    metadatas,
  });
}

export async function deleteDocumentChunks(documentId: string): Promise<void> {
  const collection = await getCollection();
  await collection.delete({ where: { documentId } });
}

export async function queryChunks(
  queryEmbedding: number[],
  documentIds: string[],
  nResults: number = 5
): Promise<{ documents: string[][]; metadatas: Record<string, string>[][] }> {
  const collection = await getCollection();

  const whereClause =
    documentIds.length === 1
      ? { documentId: documentIds[0] }
      : { documentId: { $in: documentIds } };

  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults,
    where: whereClause,
  });

  return {
    documents: (results.documents as string[][]) ?? [[]],
    metadatas: (results.metadatas as Record<string, string>[][]) ?? [[]],
  };
}
