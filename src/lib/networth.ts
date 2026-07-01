import { db } from "@/db/client";
import { accounts, snapshots } from "@/db/schema";
import { isLiability } from "@/lib/accountTypes";
import { asc } from "drizzle-orm";

export type NetWorthPoint = {
  date: string;
  netWorth: number;
  assets: number;
  liabilities: number;
};

export type AllocationEntry = {
  accountId: number;
  name: string;
  type: string;
  value: number;
  isLiability: boolean;
  lastUpdated: string | null;
};

export async function getAllAccountsWithLatestValue() {
  const allAccounts = await db.select().from(accounts);
  const allSnapshots = await db.select().from(snapshots).orderBy(asc(snapshots.date));

  const latestByAccount = new Map<number, { date: string; value: number }>();
  for (const s of allSnapshots) {
    // orderBy asc -> later rows overwrite earlier ones, leaving the latest per account.
    latestByAccount.set(s.accountId, { date: s.date, value: s.value });
  }

  return allAccounts.map((a) => ({
    ...a,
    currentValue: latestByAccount.get(a.id)?.value ?? 0,
    lastUpdated: latestByAccount.get(a.id)?.date ?? null,
  }));
}

export async function getNetWorthTimeline(): Promise<NetWorthPoint[]> {
  const allAccounts = await db.select().from(accounts);
  const allSnapshots = await db.select().from(snapshots).orderBy(asc(snapshots.date));

  if (allSnapshots.length === 0) return [];

  const accountTypeMap = new Map(allAccounts.map((a) => [a.id, a.type]));

  const byAccount = new Map<number, { date: string; value: number }[]>();
  for (const s of allSnapshots) {
    const arr = byAccount.get(s.accountId) ?? [];
    arr.push({ date: s.date, value: s.value });
    byAccount.set(s.accountId, arr);
  }

  const allDates = [...new Set(allSnapshots.map((s) => s.date))].sort();

  const cursors = new Map<number, number>();
  const currentValues = new Map<number, number>();
  const points: NetWorthPoint[] = [];

  for (const date of allDates) {
    for (const [accountId, list] of byAccount) {
      let idx = cursors.get(accountId) ?? -1;
      while (idx + 1 < list.length && list[idx + 1].date <= date) {
        idx++;
      }
      if (idx >= 0) {
        currentValues.set(accountId, list[idx].value);
        cursors.set(accountId, idx);
      }
    }

    let assets = 0;
    let liabilities = 0;
    for (const [accountId, value] of currentValues) {
      const type = accountTypeMap.get(accountId);
      if (!type) continue;
      if (isLiability(type)) liabilities += value;
      else assets += value;
    }

    points.push({ date, netWorth: assets - liabilities, assets, liabilities });
  }

  return points;
}

export async function getAllocation(): Promise<{
  entries: AllocationEntry[];
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
}> {
  const withValues = await getAllAccountsWithLatestValue();
  const entries: AllocationEntry[] = withValues.map((a) => ({
    accountId: a.id,
    name: a.name,
    type: a.type,
    value: a.currentValue,
    isLiability: isLiability(a.type),
    lastUpdated: a.lastUpdated,
  }));

  const totalAssets = entries.filter((e) => !e.isLiability).reduce((s, e) => s + e.value, 0);
  const totalLiabilities = entries.filter((e) => e.isLiability).reduce((s, e) => s + e.value, 0);

  return { entries, totalAssets, totalLiabilities, netWorth: totalAssets - totalLiabilities };
}
