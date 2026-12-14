"use client";

import React from "react";

export interface DailyCountPoint {
  date: string;
  label: string;
  count: number;
}

export function DashboardCharts({ data }: { data: DailyCountPoint[] }) {
  const maxVal = Math.max(1, ...data.map((d) => d.count));

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-[#7084D9]/20 bg-[#131a36]/55 text-xs text-[#D6E5E5]/70">
        Belum ada data pesan masuk untuk ditampilkan pada grafik.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex h-48 items-end gap-2 sm:gap-3 rounded-2xl border border-[#7084D9]/20 bg-[#131a36]/55 p-4">
        {data.map((point) => {
          const heightPct = Math.max(6, Math.round((point.count / maxVal) * 100));
          return (
            <div
              key={point.date}
              className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end"
            >
              <span className="text-[11px] font-semibold tabular-nums text-[#F5F1AD]">
                {point.count}
              </span>
              <div
                className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-[#4154A0] via-[#7084D9] to-[#F5F1AD] transition-all duration-300 shadow-[0_0_12px_rgba(245,241,173,0.2)]"
                style={{ height: `${heightPct}%` }}
                title={`${point.label}: ${point.count} pesan`}
              />
              <span className="text-[10px] text-[#D6E5E5]/70 truncate max-w-full">
                {point.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
