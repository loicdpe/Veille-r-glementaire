"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Account = { id: number; name: string; currency: string };

type PreviewResponse = {
  delimiter: string;
  headers: string[];
  preview: string[][];
  totalRows: number;
};

type ImportResult = { imported: number; errors: string[] };

export default function ImportWizard({ accounts }: { accounts: Account[] }) {
  const router = useRouter();
  const [accountId, setAccountId] = useState<number | "">(accounts[0]?.id ?? "");
  const [csvText, setCsvText] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [hasHeader, setHasHeader] = useState(true);
  const [dateCol, setDateCol] = useState("");
  const [descriptionCol, setDescriptionCol] = useState("");
  const [amountCol, setAmountCol] = useState("");
  const [balanceCol, setBalanceCol] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  if (accounts.length === 0) {
    return (
      <p className="rounded-lg bg-neutral-900 p-4 text-sm text-neutral-400">
        Créez d&apos;abord un compte de type compte courant/épargne (non bourse/crypto) pour
        pouvoir y importer un relevé.
      </p>
    );
  }

  async function handleFile(file: File) {
    setError(null);
    setResult(null);
    const text = await file.text();
    setCsvText(text);
    setFileName(file.name);

    try {
      const res = await fetch("/api/import/csv/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur d'analyse du fichier.");
      setPreview(data);
      // Devine automatiquement les colonnes courantes.
      const lowerHeaders = data.headers.map((h: string) => h.toLowerCase());
      const guess = (needles: string[]) =>
        lowerHeaders.findIndex((h: string) => needles.some((n) => h.includes(n)));
      const guessedDate = guess(["date"]);
      const guessedDescription = guess(["libell", "description", "label", "détail"]);
      const guessedAmount = guess(["montant", "amount", "débit", "credit", "crédit"]);
      const guessedBalance = guess(["solde", "balance"]);
      if (guessedDate >= 0) setDateCol(String(guessedDate));
      if (guessedDescription >= 0) setDescriptionCol(String(guessedDescription));
      if (guessedAmount >= 0) setAmountCol(String(guessedAmount));
      if (guessedBalance >= 0) setBalanceCol(String(guessedBalance));
    } catch (err) {
      setError((err as Error).message);
      setPreview(null);
    }
  }

  async function handleImport() {
    if (!csvText || !preview || accountId === "") return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/import/csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          csvText,
          delimiter: preview.delimiter,
          hasHeader,
          mapping: {
            date: dateCol,
            description: descriptionCol,
            amount: amountCol,
            balance: balanceCol,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur d'import.");
      setResult(data);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const columnOptions = preview?.headers.map((h, i) => ({ index: i, label: `${i}: ${h}` })) ?? [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-neutral-300">Compte cible</label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(Number(e.target.value))}
            className="w-full max-w-xs rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm text-neutral-300">Fichier CSV</label>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
            className="block w-full text-sm text-neutral-300 file:mr-4 file:rounded-lg file:border-0 file:bg-neutral-800 file:px-3 file:py-2 file:text-sm file:text-neutral-200 hover:file:bg-neutral-700"
          />
          {fileName && <p className="mt-1 text-xs text-neutral-500">{fileName}</p>}
        </div>

        {error && <p className="rounded-lg bg-red-950 px-3 py-2 text-sm text-red-300">{error}</p>}
      </div>

      {preview && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-neutral-300">
              Aperçu ({preview.totalRows} lignes détectées, séparateur &quot;{preview.delimiter}&quot;)
            </h2>
            <label className="flex items-center gap-2 text-sm text-neutral-400">
              <input
                type="checkbox"
                checked={hasHeader}
                onChange={(e) => setHasHeader(e.target.checked)}
              />
              La 1ère ligne contient les en-têtes
            </label>
          </div>

          <div className="overflow-x-auto rounded-xl border border-neutral-800">
            <table className="w-full text-xs">
              <thead className="bg-neutral-800/50 text-neutral-400">
                <tr>
                  {preview.headers.map((h, i) => (
                    <th key={i} className="px-3 py-2 text-left">
                      {i}: {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {preview.preview.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-neutral-300">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <ColumnSelect label="Date" value={dateCol} onChange={setDateCol} options={columnOptions} />
            <ColumnSelect
              label="Description"
              value={descriptionCol}
              onChange={setDescriptionCol}
              options={columnOptions}
            />
            <ColumnSelect
              label="Montant"
              value={amountCol}
              onChange={setAmountCol}
              options={columnOptions}
            />
            <ColumnSelect
              label="Solde (optionnel)"
              value={balanceCol}
              onChange={setBalanceCol}
              options={columnOptions}
              optional
            />
          </div>

          <button
            onClick={handleImport}
            disabled={loading || dateCol === "" || descriptionCol === "" || amountCol === ""}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {loading ? "Import..." : "Importer"}
          </button>
        </div>
      )}

      {result && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
          <p className="text-emerald-400">{result.imported} transaction(s) importée(s).</p>
          {result.errors.length > 0 && (
            <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs text-red-400">
              {result.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function ColumnSelect({
  label,
  value,
  onChange,
  options,
  optional,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { index: number; label: string }[];
  optional?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-neutral-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-2 py-1.5 text-sm text-white outline-none focus:border-emerald-500"
      >
        {optional && <option value="">—</option>}
        {!optional && value === "" && <option value="">Choisir...</option>}
        {options.map((o) => (
          <option key={o.index} value={o.index}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
