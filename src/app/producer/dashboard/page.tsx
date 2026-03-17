import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function ProducerDashboard() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = session.user.id;
  const userName = session.user.name ?? "生産者";

  // Get today's date in YYYY-MM-DD
  const today = new Date().toISOString().slice(0, 10);

  // Get producer's crops with today's report status
  const producerCrops = await prisma.producerCrop.findMany({
    where: { producerId: userId },
    include: {
      crop: {
        include: {
          grades: { orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });

  // Get today's reports for this producer
  const todaysReports = await prisma.shipmentReport.findMany({
    where: {
      producerId: userId,
      reportDate: today,
      reportType: "daily",
    },
    select: { cropId: true },
  });

  const reportedCropIds = new Set(todaysReports.map((r) => r.cropId));

  return (
    <div>
      <h1 className="text-xl font-bold mb-1">こんにちは、{userName}さん</h1>
      <p className="text-sm text-gray-500 mb-6">{today}</p>

      {producerCrops.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500 text-sm">
          担当品目がまだ登録されていません。
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-600">担当品目</h2>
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
                    <h3 className="font-semibold text-base">
                      {pc.crop.name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      単位: {pc.crop.unit}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {reported ? (
                      <span className="text-xs bg-[var(--accent)] text-[var(--primary-dark)] px-2 py-1 rounded-full font-medium">
                        報告済み
                      </span>
                    ) : (
                      <span className="text-xs bg-orange-50 text-orange-600 px-2 py-1 rounded-full font-medium">
                        未報告
                      </span>
                    )}
                    <span className="text-xs text-[var(--primary)]">
                      報告する →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
