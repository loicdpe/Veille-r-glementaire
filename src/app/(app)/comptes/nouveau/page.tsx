"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ACCOUNT_TYPES } from "@/db/schema";
import { ACCOUNT_TYPE_LABELS, usesHoldings } from "@/lib/accountTypes";

export default function NouveauComptePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<(typeof ACCOUNT_TYPES)[number]>("CHECKING");
  const [currency, setCurrency] = useState("EUR");
  const [initialValue, setInitialValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type,
          currency,
          initialValue: initialValue ? Number(initialValue.replace(",", ".")) : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur lors de la création.");
      router.push(`/comptes/${data.id}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold text-white">Nouveau compte</h1>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900 p-6">
        {error && (
          <p className="rounded-lg bg-red-950 px-3 py-2 text-sm text-red-300">{error}</p>
        )}

        <div>
          <label className="mb-1 block text-sm text-neutral-300">Nom</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Ex: Livret A, Compte courant Boursorama..."
            className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-neutral-300">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as (typeof ACCOUNT_TYPES)[number])}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
          >
            {ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>
                {ACCOUNT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm text-neutral-300">Devise</label>
          <input
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            maxLength={3}
            className="w-24 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
          />
        </div>

        {!usesHoldings(type) && (
          <div>
            <label className="mb-1 block text-sm text-neutral-300">
              Solde actuel {type === "LOAN" || type === "OTHER_LIABILITY" ? "(montant restant dû, positif)" : ""}
            </label>
            <input
              value={initialValue}
              onChange={(e) => setInitialValue(e.target.value)}
              inputMode="decimal"
              placeholder="0"
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
            />
          </div>
        )}

        {usesHoldings(type) && (
          <p className="text-xs text-neutral-500">
            Vous pourrez ajouter des lignes (actions/ETF/crypto) une fois le compte créé — leur
            valeur sera calculée automatiquement à partir des cours.
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-emerald-600 px-3 py-2 font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
        >
          {loading ? "Création..." : "Créer le compte"}
        </button>
      </form>
    </div>
  );
}
