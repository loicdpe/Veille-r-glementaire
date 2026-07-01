"use client";

import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { ACCOUNT_TYPE_LABELS, formatCurrency } from "@/lib/accountTypes";
import type { AllocationEntry } from "@/lib/networth";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#a855f7", "#ec4899", "#14b8a6", "#f97316"];

export default function AllocationChart({ entries }: { entries: AllocationEntry[] }) {
  const assetEntries = entries.filter((e) => !e.isLiability && e.value > 0);

  const byType = new Map<string, number>();
  for (const e of assetEntries) {
    byType.set(e.type, (byType.get(e.type) ?? 0) + e.value);
  }
  const data = [...byType.entries()].map(([type, value]) => ({
    name: ACCOUNT_TYPE_LABELS[type as keyof typeof ACCOUNT_TYPE_LABELS] ?? type,
    value,
  }));

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-neutral-500">
        Aucun actif à afficher pour le moment.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ background: "#171717", border: "1px solid #404040", borderRadius: 8 }}
          labelStyle={{ color: "#e5e5e5" }}
          formatter={(value) => formatCurrency(Number(value))}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#a3a3a3" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
