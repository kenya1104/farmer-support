import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  const organizations = await prisma.organization.findMany({
    select: { id: true, name: true, type: true },
  });
  return NextResponse.json(organizations);
}
