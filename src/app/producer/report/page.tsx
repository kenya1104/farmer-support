import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function ReportIndexPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const today = new Date().toISOString().slice(0, 10);

  const producerCrops = await prisma.producerCrop.findMany({
    where: { producerId: session.user.id },
    include: { crop: true },
  });

  const todaysReports = await prisma.shipmentReport.findMany({
    where: {
      producerId: session.user.id,
      reportDate: today,
      reportType: "daily",
    },
    select: { cropId: true },
  });

  const reportedCropIds = new Set(todaysReports.map((r) => r.cropId));

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">出荷報告</h1>
      <p className="text-sm text-gray-500 mb-4">品目を選択してください</p>
      <div className="space-y-3">
        {producerCrops.map((pc) => {
          const reported = reportedCropIds.has(pc.cropId);
          return (
            <Link
              key={pc.id}
              href={`/producer/report/${pc.cropId}`}
              className="block bg-white rounded-lg border border-gray-200 p-4 hover:border-[var(--primary-light)] hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{pc.crop.name}</h3>
                  <p className="text-xs text-gray-500">単位: {pc.crop.unit}</p>
                </div>
                {reported ? (
                  <span className="text-xs bg-[var(--accent)] text-[var(--primary-dark)] px-2 py-1 rounded-full font-medium">
                    報告済み
                  </span>
                ) : (
                  <span className="text-xs bg-orange-50 text-orange-600 px-2 py-1 rounded-full font-medium">
                    未報告
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
