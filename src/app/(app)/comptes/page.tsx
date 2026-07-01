import Link from "next/link";
import { getAllAccountsWithLatestValue } from "@/lib/networth";
import { ACCOUNT_TYPE_LABELS, formatCurrency, isLiability } from "@/lib/accountTypes";

export const dynamic = "force-dynamic";

export default async function ComptesPage() {
  const accounts = await getAllAccountsWithLatestValue();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white">Comptes</h1>
        <Link
          href="/comptes/nouveau"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
        >
          Nouveau compte
        </Link>
      </div>

      {accounts.length === 0 ? (
        <p className="text-neutral-400">Aucun compte pour le moment.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900">
          <ul className="divide-y divide-neutral-800">
            {accounts.map((account) => (
              <li key={account.id}>
                <Link
                  href={`/comptes/${account.id}`}
                  className="flex items-center justify-between px-5 py-4 transition hover:bg-neutral-800/50"
                >
                  <div>
                    <p className="text-neutral-100">{account.name}</p>
                    <p className="text-xs text-neutral-500">
                      {ACCOUNT_TYPE_LABELS[account.type]} · {account.currency}
                    </p>
                  </div>
                  <p className={isLiability(account.type) ? "text-red-400" : "text-neutral-100"}>
                    {isLiability(account.type) ? "-" : ""}
                    {formatCurrency(account.currentValue, account.currency)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
