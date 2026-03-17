"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

interface GradeInfo {
  id: string;
  name: string;
  sortOrder: number;
}

interface ReportItem {
  grade: string;
  quantity: number;
}

interface ProducerReport {
  producerId: string;
  producerName: string;
  reportId: string;
  notes: string | null;
  items: ReportItem[];
}

interface ShipmentData {
  cropName: string;
  cropUnit: string;
  grades: GradeInfo[];
  reports: ProducerReport[];
}

export default function CropShipmentsPage() {
  const params = useParams();
  const cropId = params.cropId as string;

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<ShipmentData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/shipments?cropId=${cropId}&date=${date}`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [cropId, date]);

  const getQuantityForGrade = (items: ReportItem[], gradeName: string) => {
    const item = items.find((i) => i.grade === gradeName);
    return item ? item.quantity : 0;
  };

  const getRowTotal = (items: ReportItem[]) =>
    items.reduce((sum, item) => sum + item.quantity, 0);

  const getGradeTotal = (gradeName: string) => {
    if (!data) return 0;
    return data.reports.reduce(
      (sum, r) => sum + getQuantityForGrade(r.items, gradeName),
      0
    );
  };

  const getGrandTotal = () => {
    if (!data) return 0;
    return data.reports.reduce((sum, r) => sum + getRowTotal(r.items), 0);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold">
            {data?.cropName ?? "入荷確認"}
          </h1>
          {data && (
            <p className="text-sm text-gray-500">単位: {data.cropUnit}</p>
          )}
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
        />
      </div>

      {loading ? (
        <p className="text-gray-500">読み込み中...</p>
      ) : !data || data.reports.length === 0 ? (
        <p className="text-gray-500">
          この日の出荷報告はありません。
        </p>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-[var(--accent)] text-[var(--foreground)]">
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">
                  生産者名
                </th>
                {data.grades.map((g) => (
                  <th
                    key={g.id}
                    className="text-right px-4 py-3 font-semibold whitespace-nowrap"
                  >
                    {g.name}
                  </th>
                ))}
                <th className="text-right px-4 py-3 font-semibold whitespace-nowrap">
                  合計
                </th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">
                  メモ
                </th>
              </tr>
            </thead>
            <tbody>
              {data.reports.map((report) => (
                <tr
                  key={report.reportId}
                  className="border-t border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/wholesale/shipments/${cropId}/${report.producerId}`}
                      className="text-[var(--primary)] hover:underline font-medium"
                    >
                      {report.producerName}
                    </Link>
                  </td>
                  {data.grades.map((g) => (
                    <td key={g.id} className="text-right px-4 py-3">
                      {getQuantityForGrade(report.items, g.name) || "-"}
                    </td>
                  ))}
                  <td className="text-right px-4 py-3 font-semibold">
                    {getRowTotal(report.items)}
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">
                    {report.notes ?? ""}
                  </td>
                </tr>
              ))}
              {/* Totals row */}
              <tr className="border-t-2 border-[var(--primary)] bg-[var(--accent)] font-bold">
                <td className="px-4 py-3">合計</td>
                {data.grades.map((g) => (
                  <td key={g.id} className="text-right px-4 py-3">
                    {getGradeTotal(g.name)}
                  </td>
                ))}
                <td className="text-right px-4 py-3 text-[var(--primary)]">
                  {getGrandTotal()}
                </td>
                <td className="px-4 py-3"></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4">
        <Link
          href="/wholesale/dashboard"
          className="text-sm text-[var(--primary)] hover:underline"
        >
          ← ダッシュボードに戻る
        </Link>
      </div>
    </div>
  );
}
