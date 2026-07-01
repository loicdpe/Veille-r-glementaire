import { notFound } from "next/navigation";
import { getAccountDetail } from "@/lib/accounts";
import { ACCOUNT_TYPE_LABELS, formatCurrency, usesHoldings } from "@/lib/accountTypes";
import AccountHistoryChart from "@/components/AccountHistoryChart";
import BalanceUpdateForm from "@/components/BalanceUpdateForm";
import HoldingsPanel from "@/components/HoldingsPanel";
import DeleteAccountButton from "@/components/DeleteAccountButton";

export const dynamic = "force-dynamic";

export default async function CompteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getAccountDetail(Number(id));
  if (!detail) notFound();

  const { account, holdings, history, transactions, currentValue } = detail;
  const holdingsAccount = usesHoldings(account.type);

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-neutral-400">{ACCOUNT_TYPE_LABELS[account.type]}</p>
          <h1 className="text-2xl font-semibold text-white">{account.name}</h1>
          <p className="mt-1 text-3xl font-semibold text-emerald-400">
            {formatCurrency(currentValue, account.currency)}
          </p>
        </div>
        <DeleteAccountButton accountId={account.id} />
      </div>

      <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
        <h2 className="mb-3 text-sm font-medium text-neutral-300">Historique</h2>
        <AccountHistoryChart history={history} currency={account.currency} />
      </div>

      {holdingsAccount ? (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
          <h2 className="mb-3 text-sm font-medium text-neutral-300">Lignes</h2>
          <HoldingsPanel
            accountId={account.id}
            holdings={holdings}
            currency={account.currency}
            accountType={account.type}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
          <h2 className="mb-3 text-sm font-medium text-neutral-300">Mettre à jour le solde</h2>
          <BalanceUpdateForm accountId={account.id} />
        </div>
      )}

      {!holdingsAccount && transactions.length > 0 && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
          <h2 className="mb-3 text-sm font-medium text-neutral-300">Dernières transactions importées</h2>
          <div className="overflow-hidden rounded-xl border border-neutral-800">
            <table className="w-full text-sm">
              <thead className="bg-neutral-800/50 text-left text-xs text-neutral-400">
                <tr>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2">Description</th>
                  <th className="px-4 py-2 text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2 text-neutral-400">{t.date}</td>
                    <td className="px-4 py-2 text-neutral-100">{t.description}</td>
                    <td
                      className={`px-4 py-2 text-right ${
                        t.amount < 0 ? "text-red-400" : "text-emerald-400"
                      }`}
                    >
                      {formatCurrency(t.amount, account.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
