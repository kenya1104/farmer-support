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
  const action = searchParams.get("action");

  const isProducer = session.user.role === "producer";
  const userId = session.user.id;

  // Special action: list producers for wholesale user
  if (action === "producers" && !isProducer) {
    const producerCrops = await prisma.producerCrop.findMany({
      where: {
        crop: { organizationId: session.user.organizationId },
      },
      include: {
        producer: { select: { id: true, name: true } },
        crop: { select: { id: true, name: true } },
      },
    });

    const producers = producerCrops.map((pc) => ({
      id: pc.producer.id,
      name: pc.producer.name,
      cropId: pc.crop.id,
      cropName: pc.crop.name,
    }));

    return NextResponse.json({ producers });
  }

  // Build query for messages
  if (isProducer) {
    // Producer: messages where they are sender or recipient, plus broadcasts for their crops
    const producerCropIds = await prisma.producerCrop.findMany({
      where: { producerId: userId },
      select: { cropId: true },
    });
    const cropIds = producerCropIds.map((pc) => pc.cropId);

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId },
          { recipientId: userId },
          // Broadcasts for their crops (recipientId is null)
          {
            recipientId: null,
            cropId: { in: cropIds },
          },
        ],
      },
      include: {
        sender: { select: { id: true, name: true } },
        attachments: {
          select: { id: true, fileName: true, filePath: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const formatted = messages.map((msg) => ({
      id: msg.id,
      senderId: msg.senderId,
      senderName: msg.sender.name,
      content: msg.content,
      createdAt: msg.createdAt.toISOString(),
      isMine: msg.senderId === userId,
      attachments: msg.attachments,
    }));

    return NextResponse.json({ messages: formatted, userId });
  } else {
    // Wholesale: messages for their organization
    // If producerId is specified, filter to conversation with that producer
    const where: Record<string, unknown> = {};

    if (producerId) {
      where.OR = [
        { senderId: userId, recipientId: producerId },
        { senderId: producerId, recipientId: userId },
        // Include broadcasts from this wholesale user for the crop
        ...(cropId
          ? [{ senderId: userId, recipientId: null, cropId }]
          : []),
      ];
    } else {
      // Return all messages for the organization's crops
      where.crop = { organizationId: session.user.organizationId };
    }

    const messages = await prisma.message.findMany({
      where,
      include: {
        sender: { select: { id: true, name: true } },
        attachments: {
          select: { id: true, fileName: true, filePath: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const formatted = messages.map((msg) => ({
      id: msg.id,
      senderId: msg.senderId,
      senderName: msg.sender.name,
      content: msg.content,
      createdAt: msg.createdAt.toISOString(),
      isMine: msg.senderId === userId,
      attachments: msg.attachments,
    }));

    return NextResponse.json({ messages: formatted, userId });
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
  }

  const body = await request.json();
  const { content, recipientId, cropId, broadcast } = body;

  if (!content || !content.trim()) {
    return NextResponse.json(
      { error: "メッセージ内容は必須です" },
      { status: 400 }
    );
  }

  const message = await prisma.message.create({
    data: {
      senderId: session.user.id,
      recipientId: broadcast ? null : recipientId || null,
      cropId: cropId || null,
      content: content.trim(),
    },
    include: {
      sender: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(
    {
      message: {
        id: message.id,
        senderId: message.senderId,
        senderName: message.sender.name,
        content: message.content,
        createdAt: message.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
