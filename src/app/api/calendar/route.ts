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
  const month = searchParams.get("month"); // YYYY-MM
  const producerId = searchParams.get("producerId");

  if (!cropId || !month) {
    return NextResponse.json(
      { error: "cropIdとmonthは必須です" },
      { status: 400 }
    );
  }

  const isProducer = session.user.role === "producer";

  // Get crop info
  const crop = await prisma.crop.findUnique({
    where: { id: cropId },
    select: { name: true },
  });

  // Get total producer count for this crop
  const totalProducers = await prisma.producerCrop.count({
    where: { cropId },
  });

  // Build date range for the month
  const startDate = `${month}-01`;
  const [year, mon] = month.split("-").map(Number);
  const lastDay = new Date(year, mon, 0).getDate();
  const endDate = `${month}-${String(lastDay).padStart(2, "0")}`;

  const where: Record<string, unknown> = {
    cropId,
    hasShipment: true,
    date: {
      gte: startDate,
      lte: endDate,
    },
  };

  if (isProducer) {
    where.producerId = session.user.id;
  } else if (producerId) {
    where.producerId = producerId;
  }

  const entries = await prisma.shipmentCalendarEntry.findMany({
    where,
    include: {
      producer: { select: { id: true, name: true } },
    },
    orderBy: { date: "asc" },
  });

  // Aggregate by date for wholesale view
  const dayMap = new Map<string, number>();
  for (const entry of entries) {
    const count = dayMap.get(entry.date) ?? 0;
    dayMap.set(entry.date, count + 1);
  }

  // Build days array for all days in the month
  const days = [];
  for (let d = 1; d <= lastDay; d++) {
    const dateStr = `${month}-${String(d).padStart(2, "0")}`;
    const shippingCount = dayMap.get(dateStr) ?? 0;
    days.push({
      date: dateStr,
      shippingCount,
      totalCount: totalProducers,
    });
  }

  return NextResponse.json({
    cropName: crop?.name ?? "",
    days,
    entries,
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
  }

  const body = await request.json();
  const { cropId, date, hasShipment } = body;

  if (!cropId || !date || typeof hasShipment !== "boolean") {
    return NextResponse.json(
      { error: "必須項目が不足しています" },
      { status: 400 }
    );
  }

  const producerId = session.user.id;

  if (hasShipment) {
    const entry = await prisma.shipmentCalendarEntry.upsert({
      where: {
        producerId_cropId_date: {
          producerId,
          cropId,
          date,
        },
      },
      update: { hasShipment: true },
      create: {
        producerId,
        cropId,
        date,
        hasShipment: true,
      },
    });
    return NextResponse.json({ entry });
  } else {
    try {
      await prisma.shipmentCalendarEntry.delete({
        where: {
          producerId_cropId_date: {
            producerId,
            cropId,
            date,
          },
        },
      });
    } catch {
      // Entry doesn't exist, that's fine
    }
    return NextResponse.json({ entry: null });
  }
}
