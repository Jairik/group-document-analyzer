import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const documents = await prisma.document.findMany({
    orderBy: { uploadedAt: "desc" },
  });
  return NextResponse.json(documents);
}
