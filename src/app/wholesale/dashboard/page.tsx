import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function WholesaleDashboard() {
  const session = await auth();
  if (!session?.user?.organizationId) redirect("/login");

  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  const crops = await prisma.crop.findMany({
    where: { organizationId: session.user.organizationId },
    include: {
      producerCrops: true,
      shipmentReports: {
        where: {
          reportDate: today,
          reportType: "daily",
        },
        include: {
          items: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const cropCards = crops.map((crop) => {
    const producerCount = crop.producerCrops.length;
    const reportCount = crop.shipmentReports.length;
    const totalQuantity = crop.shipmentReports.reduce(
      (sum, report) =>
        sum + report.items.reduce((s, item) => s + item.quantity, 0),
      0
    );

    return {
      id: crop.id,
      name: crop.name,
      unit: crop.unit,
      producerCount,
      reportCount,
      totalQuantity,
    };
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">ダッシュボード</h1>
      <p className="text-sm text-gray-500 mb-6">{today}</p>

      {cropCards.length === 0 ? (
        <p className="text-gray-500">登録された品目がありません。</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cropCards.map((crop) => (
            <Link
              key={crop.id}
              href={`/wholesale/shipments/${crop.id}`}
              className="block bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md hover:border-[var(--primary-light)] transition-all"
            >
              <h2 className="text-lg font-semibold text-[var(--primary-dark)] mb-3">
                {crop.name}
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">生産者数</span>
                  <span className="font-medium">{crop.producerCount} 名</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">本日の報告数</span>
                  <span className="font-medium">
                    {crop.reportCount} / {crop.producerCount} 件
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">本日の合計数量</span>
                  <span className="font-bold text-[var(--primary)]">
                    {crop.totalQuantity} {crop.unit}
                  </span>
                </div>
              </div>
              {crop.reportCount < crop.producerCount && (
                <div className="mt-3 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                  未報告: {crop.producerCount - crop.reportCount} 名
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
