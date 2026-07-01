import { getAllAccountsWithLatestValue } from "@/lib/networth";
import { usesHoldings } from "@/lib/accountTypes";
import ImportWizard from "@/components/ImportWizard";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const accounts = await getAllAccountsWithLatestValue();
  const importableAccounts = accounts
    .filter((a) => !usesHoldings(a.type))
    .map((a) => ({ id: a.id, name: a.name, currency: a.currency }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">Import CSV</h1>
      <p className="text-sm text-neutral-400">
        Importez un export CSV de relevé bancaire (compte courant, épargne...) pour créer les
        transactions correspondantes. Fonctionne avec la plupart des formats (virgule ou
        point-virgule, dates FR ou ISO, montants avec virgule décimale).
      </p>
      <ImportWizard accounts={importableAccounts} />
    </div>
  );
}
