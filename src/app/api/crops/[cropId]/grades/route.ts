import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ cropId: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
  }

  const { cropId } = await params;

  const crop = await prisma.crop.findUnique({
    where: { id: cropId },
    select: { name: true, unit: true },
  });

  if (!crop) {
    return NextResponse.json(
      { error: "品目が見つかりません" },
      { status: 404 }
    );
  }

  const grades = await prisma.cropGrade.findMany({
    where: { cropId },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({
    cropName: crop.name,
    unit: crop.unit,
    grades,
  });
}
