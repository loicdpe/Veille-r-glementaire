"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RefreshPricesButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/prices/refresh", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Échec de la mise à jour.");
      const failedCount = data.failed?.length ?? 0;
      setMessage(
        failedCount > 0
          ? `${data.updated} cours mis à jour, ${failedCount} échec(s).`
          : `${data.updated} cours mis à jour.`
      );
      router.refresh();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={handleClick}
        disabled={loading}
        className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-sm text-neutral-200 transition hover:bg-neutral-700 disabled:opacity-50"
      >
        {loading ? "Actualisation..." : "Actualiser les cours"}
      </button>
      {message && <span className="text-xs text-neutral-500">{message}</span>}
    </div>
  );
}
