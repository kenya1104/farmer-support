import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const cropId = searchParams.get("cropId");
  const date = searchParams.get("date");
  const producerId = searchParams.get("producerId");

  const isProducer = session.user.role === "producer";

  const where: Record<string, unknown> = {};

  if (cropId) where.cropId = cropId;
  if (date) where.reportDate = date;

  if (isProducer) {
    // Producers can only see their own reports
    where.producerId = session.user.id;
  } else if (producerId) {
    where.producerId = producerId;
  }

  const reports = await prisma.shipmentReport.findMany({
    where,
    include: {
      items: true,
      producer: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Include crop grades if cropId is provided
  let grades: { id: string; name: string; sortOrder: number }[] = [];
  if (cropId) {
    grades = await prisma.cropGrade.findMany({
      where: { cropId },
      orderBy: { sortOrder: "asc" },
    });
  }

  return NextResponse.json({ reports, grades });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
  }

  const body = await request.json();
  const { cropId, reportDate, reportType, notes, items } = body;

  if (!cropId || !reportDate || !reportType || !items) {
    return NextResponse.json(
      { error: "必須項目が不足しています" },
      { status: 400 }
    );
  }

  const producerId = session.user.id;

  // Check if report already exists
  const existing = await prisma.shipmentReport.findUnique({
    where: {
      producerId_cropId_reportDate_reportType: {
        producerId,
        cropId,
        reportDate,
        reportType,
      },
    },
  });

  if (existing) {
    // Update: delete existing items and create new ones in transaction
    const report = await prisma.$transaction(async (tx) => {
      await tx.shipmentReportItem.deleteMany({
        where: { reportId: existing.id },
      });

      const updated = await tx.shipmentReport.update({
        where: { id: existing.id },
        data: {
          notes,
          items: {
            create: items.map(
              (item: { grade: string; quantity: number }) => ({
                grade: item.grade,
                quantity: item.quantity,
              })
            ),
          },
        },
        include: { items: true },
      });

      return updated;
    });

    return NextResponse.json({ report });
  } else {
    // Create new report
    const report = await prisma.shipmentReport.create({
      data: {
        producerId,
        cropId,
        reportDate,
        reportType,
        notes,
        items: {
          create: items.map(
            (item: { grade: string; quantity: number }) => ({
              grade: item.grade,
              quantity: item.quantity,
            })
          ),
        },
      },
      include: { items: true },
    });

    return NextResponse.json({ report }, { status: 201 });
  }
}
