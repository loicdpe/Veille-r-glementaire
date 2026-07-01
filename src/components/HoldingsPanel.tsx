"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { HOLDING_ASSET_TYPES, type HoldingAssetType } from "@/db/schema";
import { formatCurrency } from "@/lib/accountTypes";

type Holding = {
  id: number;
  assetType: HoldingAssetType;
  symbol: string;
  name: string | null;
  quantity: number;
  lastPrice: number | null;
  lastPriceAt: string | null;
};

const ASSET_TYPE_LABELS: Record<HoldingAssetType, string> = {
  STOCK: "Action",
  ETF: "ETF",
  CRYPTO: "Crypto",
};

export default function HoldingsPanel({
  accountId,
  holdings,
  currency,
  accountType,
}: {
  accountId: number;
  holdings: Holding[];
  currency: string;
  accountType: string;
}) {
  const router = useRouter();
  const [assetType, setAssetType] = useState<HoldingAssetType>(
    accountType === "CRYPTO" ? "CRYPTO" : "STOCK"
  );
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/accounts/${accountId}/holdings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetType,
          symbol,
          name: name || undefined,
          quantity: Number(quantity.replace(",", ".")),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur.");
      setSymbol("");
      setName("");
      setQuantity("");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(holdingId: number) {
    if (!confirm("Supprimer cette ligne ?")) return;
    await fetch(`/api/accounts/${accountId}/holdings/${holdingId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {holdings.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-neutral-800">
          <table className="w-full text-sm">
            <thead className="bg-neutral-800/50 text-left text-xs text-neutral-400">
              <tr>
                <th className="px-4 py-2">Symbole</th>
                <th className="px-4 py-2">Nom</th>
                <th className="px-4 py-2 text-right">Quantité</th>
                <th className="px-4 py-2 text-right">Cours</th>
                <th className="px-4 py-2 text-right">Valeur</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {holdings.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-2 text-neutral-100">{h.symbol}</td>
                  <td className="px-4 py-2 text-neutral-400">{h.name ?? "—"}</td>
                  <td className="px-4 py-2 text-right text-neutral-100">{h.quantity}</td>
                  <td className="px-4 py-2 text-right text-neutral-100">
                    {h.lastPrice !== null ? formatCurrency(h.lastPrice, currency) : "—"}
                  </td>
                  <td className="px-4 py-2 text-right text-neutral-100">
                    {formatCurrency(h.quantity * (h.lastPrice ?? 0), currency)}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => handleDelete(h.id)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs text-neutral-400">Type</label>
          <select
            value={assetType}
            onChange={(e) => setAssetType(e.target.value as HoldingAssetType)}
            className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-white outline-none focus:border-emerald-500"
          >
            {HOLDING_ASSET_TYPES.map((t) => (
              <option key={t} value={t}>
                {ASSET_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-neutral-400">
            {assetType === "CRYPTO" ? "Identifiant CoinGecko" : "Ticker Yahoo Finance"}
          </label>
          <input
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            required
            placeholder={assetType === "CRYPTO" ? "bitcoin" : "AAPL"}
            className="w-36 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-white outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-neutral-400">Nom (optionnel)</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-40 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-white outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-neutral-400">Quantité</label>
          <input
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            inputMode="decimal"
            required
            className="w-28 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-white outline-none focus:border-emerald-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
        >
          {loading ? "..." : "Ajouter"}
        </button>
        {error && <span className="text-xs text-red-400">{error}</span>}
      </form>
      <p className="text-xs text-neutral-500">
        Astuce : pour la crypto, utilisez l&apos;identifiant CoinGecko (ex: &quot;bitcoin&quot;,
        &quot;ethereum&quot;). Pour les actions/ETF, utilisez le ticker Yahoo Finance (ex:
        &quot;AAPL&quot;, &quot;CW8.PA&quot;). Cliquez sur &quot;Actualiser les cours&quot; depuis le
        tableau de bord pour mettre à jour les valeurs.
      </p>
    </div>
  );
}
