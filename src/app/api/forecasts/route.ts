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
  const producerId = searchParams.get("producerId");

  const isProducer = session.user.role === "producer";

  // Calculate next 7 days date range
  const today = new Date();
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }

  const where: Record<string, unknown> = {
    forecastDate: { in: dates },
  };

  if (cropId) where.cropId = cropId;

  if (isProducer) {
    where.producerId = session.user.id;
  } else if (producerId) {
    where.producerId = producerId;
  }

  const forecasts = await prisma.weeklyForecast.findMany({
    where,
    include: {
      producer: { select: { id: true, name: true } },
      crop: { select: { id: true, name: true, unit: true } },
    },
    orderBy: { forecastDate: "asc" },
  });

  return NextResponse.json({ forecasts, dates });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
  }

  const body = await request.json();
  const { cropId, forecasts } = body;

  if (!cropId || !forecasts || !Array.isArray(forecasts)) {
    return NextResponse.json(
      { error: "必須項目が不足しています" },
      { status: 400 }
    );
  }

  const producerId = session.user.id;

  const results = await prisma.$transaction(
    forecasts.map(
      (f: { forecastDate: string; quantity: number }) =>
        prisma.weeklyForecast.upsert({
          where: {
            producerId_cropId_forecastDate: {
              producerId,
              cropId,
              forecastDate: f.forecastDate,
            },
          },
          update: { quantity: f.quantity },
          create: {
            producerId,
            cropId,
            forecastDate: f.forecastDate,
            quantity: f.quantity,
          },
        })
    )
  );

  return NextResponse.json({ forecasts: results });
}
