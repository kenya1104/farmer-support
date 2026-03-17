"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface DayData {
  date: string;
  shippingCount: number;
  totalCount: number;
}

interface CalendarData {
  cropName: string;
  days: DayData[];
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

export default function CalendarPage() {
  const params = useParams();
  const cropId = params.cropId as string;

  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [data, setData] = useState<CalendarData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/calendar?cropId=${cropId}&month=${month}`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [cropId, month]);

  const changeMonth = (delta: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setMonth(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    );
  };

  // Build calendar grid
  const [year, mon] = month.split("-").map(Number);
  const firstDay = new Date(year, mon - 1, 1).getDay();
  const daysInMonth = new Date(year, mon, 0).getDate();

  const dayMap = new Map<string, DayData>();
  data?.days.forEach((d) => dayMap.set(d.date, d));

  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);

  const getCellColor = (dayNum: number) => {
    const dateStr = `${month}-${String(dayNum).padStart(2, "0")}`;
    const info = dayMap.get(dateStr);
    if (!info || info.totalCount === 0) return "bg-gray-100 text-gray-400";
    if (info.shippingCount === 0) return "bg-gray-200 text-gray-600";
    if (info.shippingCount === info.totalCount)
      return "bg-[var(--primary)] text-white";
    return "bg-yellow-300 text-yellow-900";
  };

  const getCellLabel = (dayNum: number) => {
    const dateStr = `${month}-${String(dayNum).padStart(2, "0")}`;
    const info = dayMap.get(dateStr);
    if (!info || info.totalCount === 0) return "";
    return `${info.shippingCount}/${info.totalCount}`;
  };

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/wholesale/dashboard"
          className="text-sm text-[var(--primary)] hover:underline"
        >
          ← ダッシュボードに戻る
        </Link>
      </div>

      <h1 className="text-2xl font-bold mb-4">
        {data?.cropName ?? "カレンダー"}
      </h1>

      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4 bg-white rounded-lg border border-gray-200 px-4 py-3">
        <button
          onClick={() => changeMonth(-1)}
          className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
        >
          前月
        </button>
        <span className="font-semibold">
          {year}年{mon}月
        </span>
        <button
          onClick={() => changeMonth(1)}
          className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
        >
          翌月
        </button>
      </div>

      {loading ? (
        <p className="text-gray-500">読み込み中...</p>
      ) : (
        <>
          {/* Legend */}
          <div className="flex gap-4 mb-4 text-xs text-gray-600">
            <div className="flex items-center gap-1">
              <span className="w-4 h-4 rounded bg-[var(--primary)] inline-block" />
              全員出荷
            </div>
            <div className="flex items-center gap-1">
              <span className="w-4 h-4 rounded bg-yellow-300 inline-block" />
              一部出荷
            </div>
            <div className="flex items-center gap-1">
              <span className="w-4 h-4 rounded bg-gray-200 inline-block" />
              出荷なし
            </div>
          </div>

          {/* Calendar grid */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="grid grid-cols-7">
              {WEEKDAYS.map((day, i) => (
                <div
                  key={day}
                  className={`text-center text-xs font-semibold py-2 border-b border-gray-200 ${
                    i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-gray-600"
                  }`}
                >
                  {day}
                </div>
              ))}
              {calendarCells.map((dayNum, idx) => (
                <div
                  key={idx}
                  className="aspect-square border-b border-r border-gray-100 p-1 flex flex-col items-center justify-center"
                >
                  {dayNum !== null && (
                    <>
                      <span className="text-xs text-gray-500 mb-1">
                        {dayNum}
                      </span>
                      <span
                        className={`text-[10px] sm:text-xs px-1.5 py-0.5 rounded ${getCellColor(dayNum)}`}
                      >
                        {getCellLabel(dayNum)}
                      </span>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
