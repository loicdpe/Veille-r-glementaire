import Link from "next/link";
import { getNetWorthTimeline, getAllocation } from "@/lib/networth";
import { ACCOUNT_TYPE_LABELS, formatCurrency } from "@/lib/accountTypes";
import NetWorthChart from "@/components/NetWorthChart";
import AllocationChart from "@/components/AllocationChart";
import RefreshPricesButton from "@/components/RefreshPricesButton";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [timeline, allocation] = await Promise.all([getNetWorthTimeline(), getAllocation()]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-neutral-400">Patrimoine net</p>
          <p className="text-4xl font-semibold text-white">
            {formatCurrency(allocation.netWorth)}
          </p>
        </div>
        <RefreshPricesButton />
      </div>

      {allocation.entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-800 p-10 text-center">
          <p className="mb-4 text-neutral-400">
            Aucun compte pour le moment. Ajoutez votre premier compte pour démarrer le suivi.
          </p>
          <Link
            href="/comptes/nouveau"
            className="inline-block rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-500"
          >
            Ajouter un compte
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
              <h2 className="mb-2 text-sm font-medium text-neutral-300">Évolution du patrimoine</h2>
              <NetWorthChart data={timeline} />
            </div>
            <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
              <h2 className="mb-2 text-sm font-medium text-neutral-300">Répartition des actifs</h2>
              <AllocationChart entries={allocation.entries} />
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-900">
            <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3">
              <h2 className="text-sm font-medium text-neutral-300">Comptes</h2>
              <Link href="/comptes" className="text-sm text-emerald-400 hover:text-emerald-300">
                Voir tout
              </Link>
            </div>
            <ul className="divide-y divide-neutral-800">
              {allocation.entries.map((entry) => (
                <li key={entry.accountId}>
                  <Link
                    href={`/comptes/${entry.accountId}`}
                    className="flex items-center justify-between px-5 py-3 transition hover:bg-neutral-800/50"
                  >
                    <div>
                      <p className="text-neutral-100">{entry.name}</p>
                      <p className="text-xs text-neutral-500">
                        {ACCOUNT_TYPE_LABELS[entry.type as keyof typeof ACCOUNT_TYPE_LABELS] ??
                          entry.type}
                      </p>
                    </div>
                    <p className={entry.isLiability ? "text-red-400" : "text-neutral-100"}>
                      {entry.isLiability ? "-" : ""}
                      {formatCurrency(entry.value)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
