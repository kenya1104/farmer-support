import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

interface Props {
  params: Promise<{ cropId: string; producerId: string }>;
}

export default async function ProducerDetailPage({ params }: Props) {
  const { cropId, producerId } = await params;
  const session = await auth();
  if (!session?.user) redirect("/login");

  const today = new Date().toISOString().slice(0, 10);

  const [producer, crop, report] = await Promise.all([
    prisma.user.findUnique({
      where: { id: producerId },
      select: { id: true, name: true },
    }),
    prisma.crop.findUnique({
      where: { id: cropId },
      include: {
        grades: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.shipmentReport.findFirst({
      where: {
        producerId,
        cropId,
        reportDate: today,
        reportType: "daily",
      },
      include: {
        items: true,
      },
    }),
  ]);

  if (!producer || !crop) {
    return (
      <div className="text-gray-500">
        データが見つかりません。
        <Link href="/wholesale/dashboard" className="text-[var(--primary)] hover:underline ml-2">
          ダッシュボードに戻る
        </Link>
      </div>
    );
  }

  const totalQuantity = report
    ? report.items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  return (
    <div>
      <div className="mb-6">
        <Link
          href={`/wholesale/shipments/${cropId}`}
          className="text-sm text-[var(--primary)] hover:underline"
        >
          ← {crop.name}の入荷一覧に戻る
        </Link>
      </div>

      <h1 className="text-2xl font-bold mb-1">{producer.name}</h1>
      <p className="text-sm text-gray-500 mb-6">
        {crop.name} - {today}
      </p>

      {!report ? (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <p className="text-gray-500">本日の出荷報告はまだありません。</p>
        </div>
      ) : (
        <>
          {/* Grade/Quantity Table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-[var(--accent)]">
                  <th className="text-left px-4 py-3 font-semibold">等級</th>
                  <th className="text-right px-4 py-3 font-semibold">
                    数量 ({crop.unit})
                  </th>
                </tr>
              </thead>
              <tbody>
                {crop.grades.map((grade) => {
                  const item = report.items.find(
                    (i) => i.grade === grade.name
                  );
                  return (
                    <tr
                      key={grade.id}
                      className="border-t border-gray-100"
                    >
                      <td className="px-4 py-3">{grade.name}</td>
                      <td className="text-right px-4 py-3">
                        {item ? item.quantity : 0}
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-[var(--primary)] bg-[var(--accent)] font-bold">
                  <td className="px-4 py-3">合計</td>
                  <td className="text-right px-4 py-3 text-[var(--primary)]">
                    {totalQuantity}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Notes */}
          {report.notes && (
            <div className="bg-white rounded-lg border border-gray-200 p-5">
              <h2 className="text-sm font-semibold text-gray-600 mb-2">
                生産者メモ
              </h2>
              <p className="text-sm whitespace-pre-wrap">{report.notes}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
