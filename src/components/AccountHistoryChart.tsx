"use client";

import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { formatCurrency } from "@/lib/accountTypes";

export default function AccountHistoryChart({
  history,
  currency,
}: {
  history: { date: string; value: number }[];
  currency: string;
}) {
  if (history.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-neutral-500">
        Pas encore d&apos;historique.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={history} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
        <XAxis dataKey="date" stroke="#737373" fontSize={12} tickMargin={8} />
        <YAxis
          stroke="#737373"
          fontSize={12}
          tickFormatter={(v) => formatCurrency(v, currency)}
          width={80}
        />
        <Tooltip
          contentStyle={{ background: "#171717", border: "1px solid #404040", borderRadius: 8 }}
          labelStyle={{ color: "#e5e5e5" }}
          formatter={(value) => formatCurrency(Number(value), currency)}
        />
        <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
