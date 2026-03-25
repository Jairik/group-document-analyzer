import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { deleteDocumentChunks } from "@/lib/chroma";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // Remove from ChromaDB
    try {
      await deleteDocumentChunks(id);
    } catch {
      // ChromaDB might not be running; log and continue
      console.warn(`Could not delete chunks for document ${id} from ChromaDB`);
    }

    // Remove from SQLite
    await prisma.document.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting document:", error);
    return NextResponse.json({ error: "Failed to delete document" }, { status: 500 });
  }
}
