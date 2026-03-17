import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({ url: "file:./dev.db" });
const prisma = new PrismaClient({ adapter });

async function main() {
  // 組織作成
  const wholesale = await prisma.organization.create({
    data: {
      name: "東京青果市場",
      type: "wholesale",
    },
  });

  // 青果卸ユーザー
  const wholesaleUser = await prisma.user.create({
    data: {
      name: "田中太郎",
      email: "tanaka@example.com",
      passwordHash: bcrypt.hashSync("password123", 10),
      role: "wholesale",
      organizationId: wholesale.id,
    },
  });

  // 生産者ユーザー3名
  const producer1 = await prisma.user.create({
    data: {
      name: "山田花子",
      email: "yamada@example.com",
      passwordHash: bcrypt.hashSync("password123", 10),
      role: "producer",
      organizationId: wholesale.id,
    },
  });

  const producer2 = await prisma.user.create({
    data: {
      name: "佐藤一郎",
      email: "sato@example.com",
      passwordHash: bcrypt.hashSync("password123", 10),
      role: "producer",
      organizationId: wholesale.id,
    },
  });

  const producer3 = await prisma.user.create({
    data: {
      name: "鈴木美咲",
      email: "suzuki@example.com",
      passwordHash: bcrypt.hashSync("password123", 10),
      role: "producer",
      organizationId: wholesale.id,
    },
  });

  // 作物作成
  const tomato = await prisma.crop.create({
    data: {
      name: "トマト",
      unit: "ケース",
      organizationId: wholesale.id,
      grades: {
        create: [
          { name: "秀", sortOrder: 1 },
          { name: "優", sortOrder: 2 },
          { name: "良", sortOrder: 3 },
          { name: "B", sortOrder: 4 },
          { name: "規格外", sortOrder: 5 },
        ],
      },
    },
  });

  const cucumber = await prisma.crop.create({
    data: {
      name: "きゅうり",
      unit: "ケース",
      organizationId: wholesale.id,
      grades: {
        create: [
          { name: "秀", sortOrder: 1 },
          { name: "優", sortOrder: 2 },
          { name: "良", sortOrder: 3 },
          { name: "B", sortOrder: 4 },
        ],
      },
    },
  });

  const eggplant = await prisma.crop.create({
    data: {
      name: "なす",
      unit: "kg",
      organizationId: wholesale.id,
      grades: {
        create: [
          { name: "秀", sortOrder: 1 },
          { name: "優", sortOrder: 2 },
          { name: "良", sortOrder: 3 },
        ],
      },
    },
  });

  // 生産者と作物の紐付け
  await prisma.producerCrop.createMany({
    data: [
      { producerId: producer1.id, cropId: tomato.id },
      { producerId: producer1.id, cropId: cucumber.id },
      { producerId: producer2.id, cropId: tomato.id },
      { producerId: producer2.id, cropId: eggplant.id },
      { producerId: producer3.id, cropId: cucumber.id },
      { producerId: producer3.id, cropId: eggplant.id },
    ],
  });

  // サンプル出荷報告
  const today = new Date();
  const dateStr = today.toISOString().split("T")[0];

  await prisma.shipmentReport.create({
    data: {
      producerId: producer1.id,
      cropId: tomato.id,
      reportDate: dateStr,
      reportType: "daily",
      notes: "本日は天気が良く品質良好です",
      items: {
        create: [
          { grade: "秀", quantity: 20 },
          { grade: "優", quantity: 35 },
          { grade: "良", quantity: 15 },
        ],
      },
    },
  });

  await prisma.shipmentReport.create({
    data: {
      producerId: producer2.id,
      cropId: tomato.id,
      reportDate: dateStr,
      reportType: "daily",
      items: {
        create: [
          { grade: "秀", quantity: 10 },
          { grade: "優", quantity: 25 },
          { grade: "B", quantity: 8 },
        ],
      },
    },
  });

  // サンプルメッセージ
  await prisma.message.create({
    data: {
      senderId: wholesaleUser.id,
      cropId: tomato.id,
      content: "明日のトマトの相場が上がる見込みです。出荷量を増やせる方はご連絡ください。",
    },
  });

  await prisma.message.create({
    data: {
      senderId: producer1.id,
      recipientId: wholesaleUser.id,
      cropId: tomato.id,
      content: "承知しました。明日は10ケース追加で出荷できます。",
    },
  });

  // サンプルカレンダー
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const ds = d.toISOString().split("T")[0];
    await prisma.shipmentCalendarEntry.create({
      data: {
        producerId: producer1.id,
        cropId: tomato.id,
        date: ds,
        hasShipment: i !== 0 && i !== 6,
      },
    });
  }

  console.log("シードデータを作成しました");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
