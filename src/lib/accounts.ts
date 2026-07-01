import { db } from "@/db/client";
import { accounts, holdings, snapshots, transactions } from "@/db/schema";
import { eq, asc, desc } from "drizzle-orm";

export async function getAccountDetail(accountId: number) {
  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId));
  if (!account) return null;

  const accountHoldings = await db
    .select()
    .from(holdings)
    .where(eq(holdings.accountId, accountId));
  const history = await db
    .select()
    .from(snapshots)
    .where(eq(snapshots.accountId, accountId))
    .orderBy(asc(snapshots.date));
  const recentTransactions = await db
    .select()
    .from(transactions)
    .where(eq(transactions.accountId, accountId))
    .orderBy(desc(transactions.date))
    .limit(25);

  const currentValue =
    account.type === "BROKERAGE" || account.type === "CRYPTO"
      ? accountHoldings.reduce((sum, h) => sum + h.quantity * (h.lastPrice ?? 0), 0)
      : (history.at(-1)?.value ?? 0);

  return {
    account,
    holdings: accountHoldings,
    history,
    transactions: recentTransactions,
    currentValue,
  };
}
