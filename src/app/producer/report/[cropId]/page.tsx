"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";

interface Grade {
  id: string;
  name: string;
  sortOrder: number;
}

interface ReportItem {
  grade: string;
  quantity: number;
}

interface ExistingReport {
  id: string;
  notes: string | null;
  items: { id: string; grade: string; quantity: number }[];
}

export default function ReportPage() {
  const params = useParams();
  const router = useRouter();
  const cropId = params.cropId as string;

  const [cropName, setCropName] = useState("");
  const [grades, setGrades] = useState<Grade[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState<ReportItem[]>([]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [existingReport, setExistingReport] = useState<ExistingReport | null>(
    null
  );

  // Fetch grades
  useEffect(() => {
    fetch(`/api/crops/${cropId}/grades`)
      .then((res) => res.json())
      .then((json) => {
        setGrades(json.grades ?? []);
        setCropName(json.cropName ?? "");
      })
      .catch(() => {});
  }, [cropId]);

  // Fetch existing report for selected date
  const fetchExisting = useCallback(() => {
    setLoading(true);
    setSuccess(false);
    fetch(`/api/shipments?cropId=${cropId}&date=${date}`)
      .then((res) => res.json())
      .then((json) => {
        const reports = json.reports ?? [];
        if (reports.length > 0) {
          const report = reports[0];
          setExistingReport(report);
          setItems(
            report.items.map((item: { grade: string; quantity: number }) => ({
              grade: item.grade,
              quantity: item.quantity,
            }))
          );
          setNotes(report.notes ?? "");
        } else {
          setExistingReport(null);
          // Initialize with one empty row using first grade
          setItems([]);
          setNotes("");
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [cropId, date]);

  useEffect(() => {
    if (grades.length > 0) {
      fetchExisting();
    }
  }, [fetchExisting, grades]);

  // Initialize first row when grades load and no existing report
  useEffect(() => {
    if (grades.length > 0 && items.length === 0 && !existingReport) {
      setItems([{ grade: grades[0].name, quantity: 0 }]);
    }
  }, [grades, items.length, existingReport]);

  const addRow = () => {
    const usedGrades = new Set(items.map((i) => i.grade));
    const nextGrade = grades.find((g) => !usedGrades.has(g.name));
    setItems([
      ...items,
      { grade: nextGrade?.name ?? grades[0]?.name ?? "", quantity: 0 },
    ]);
  };

  const removeRow = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (
    index: number,
    field: "grade" | "quantity",
    value: string | number
  ) => {
    const newItems = [...items];
    if (field === "grade") {
      newItems[index] = { ...newItems[index], grade: value as string };
    } else {
      newItems[index] = { ...newItems[index], quantity: Number(value) };
    }
    setItems(newItems);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSuccess(false);

    const validItems = items.filter((item) => item.quantity > 0);
    if (validItems.length === 0) {
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cropId,
          reportDate: date,
          reportType: "daily",
          notes: notes.trim() || null,
          items: validItems,
        }),
      });

      if (res.ok) {
        setSuccess(true);
        setExistingReport(null);
        fetchExisting();
      }
    } catch {
      // error handling
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && grades.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-gray-500">
        読み込み中...
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={() => router.push("/dashboard")}
        className="text-sm text-[var(--primary)] mb-3 inline-block"
      >
        ← ホームに戻る
      </button>

      <h1 className="text-xl font-bold mb-4">
        {cropName || "出荷報告"}
      </h1>

      {/* Date selector */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          出荷日
        </label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
        />
      </div>

      {success && (
        <div className="bg-[var(--accent)] border border-[var(--primary-light)] text-[var(--primary-dark)] rounded-lg px-4 py-3 mb-4 text-sm">
          出荷報告を送信しました。
        </div>
      )}

      {existingReport && !success && (
        <div className="bg-blue-50 border border-blue-200 text-blue-700 rounded-lg px-4 py-3 mb-4 text-sm">
          この日付の報告は既に提出されています。更新することができます。
        </div>
      )}

      {loading ? (
        <div className="text-sm text-gray-500 py-4">読み込み中...</div>
      ) : (
        <>
          {/* Grade / Quantity rows */}
          <div className="space-y-3 mb-4">
            <label className="block text-sm font-medium text-gray-700">
              等級と数量
            </label>
            {items.map((item, index) => (
              <div key={index} className="flex gap-2 items-center">
                <select
                  value={item.grade}
                  onChange={(e) => updateItem(index, "grade", e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
                >
                  {grades.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={item.quantity}
                  onChange={(e) =>
                    updateItem(index, "quantity", e.target.value)
                  }
                  placeholder="数量"
                  className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
                />
                {items.length > 1 && (
                  <button
                    onClick={() => removeRow(index)}
                    className="text-red-400 hover:text-red-600 text-lg px-1"
                    aria-label="行を削除"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {items.length < grades.length && (
              <button
                onClick={addRow}
                className="text-sm text-[var(--primary)] hover:text-[var(--primary-dark)] font-medium"
              >
                + 等級を追加
              </button>
            )}
          </div>

          {/* Notes */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              担当者への伝言
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="伝言があれば入力してください..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
            />
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={submitting || items.every((i) => i.quantity === 0)}
            className="w-full bg-[var(--primary)] text-white py-3 rounded-lg font-medium text-sm hover:bg-[var(--primary-dark)] disabled:opacity-50 transition-colors"
          >
            {submitting
              ? "送信中..."
              : existingReport
              ? "報告を更新する"
              : "出荷報告を送信する"}
          </button>
        </>
      )}
    </div>
  );
}
