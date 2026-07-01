import { db } from "@/db/client";
import { snapshots } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function upsertSnapshot(accountId: number, date: string, value: number) {
  const existing = await db
    .select()
    .from(snapshots)
    .where(and(eq(snapshots.accountId, accountId), eq(snapshots.date, date)))
    .limit(1);

  if (existing.length > 0) {
    await db.update(snapshots).set({ value }).where(eq(snapshots.id, existing[0].id));
  } else {
    await db.insert(snapshots).values({ accountId, date, value });
  }
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
