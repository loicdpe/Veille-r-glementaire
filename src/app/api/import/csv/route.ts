import { NextRequest, NextResponse } from "next/server";
import { parse } from "csv-parse/sync";
import { db } from "@/db/client";
import { accounts, transactions, snapshots } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { upsertSnapshot, todayISO } from "@/lib/snapshots";
import { usesHoldings } from "@/lib/accountTypes";
import { parseAmount, parseDate } from "@/lib/csv";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const accountId = Number(body?.accountId);
  const csvText = typeof body?.csvText === "string" ? body.csvText : "";
  const delimiter = typeof body?.delimiter === "string" && body.delimiter ? body.delimiter : ",";
  const mapping = body?.mapping ?? {};
  const hasHeader = body?.hasHeader !== false;

  const dateCol = Number(mapping.date);
  const descriptionCol = Number(mapping.description);
  const amountCol = Number(mapping.amount);
  const balanceCol =
    mapping.balance !== undefined && mapping.balance !== "" && mapping.balance !== null
      ? Number(mapping.balance)
      : null;

  if (!accountId || Number.isNaN(dateCol) || Number.isNaN(descriptionCol) || Number.isNaN(amountCol)) {
    return NextResponse.json({ error: "Paramètres d'import invalides." }, { status: 400 });
  }

  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId));
  if (!account) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  if (usesHoldings(account.type)) {
    return NextResponse.json(
      { error: "L'import CSV ne concerne pas les comptes bourse/crypto." },
      { status: 400 }
    );
  }

  let rows: string[][];
  try {
    rows = parse(csvText, { delimiter, relax_column_count: true, skip_empty_lines: true }) as string[][];
  } catch (error) {
    return NextResponse.json({ error: `CSV illisible: ${(error as Error).message}` }, { status: 400 });
  }

  const dataRows = hasHeader ? rows.slice(1) : rows;

  let imported = 0;
  let sumAmounts = 0;
  let lastBalance: { date: string; value: number } | null = null;
  const now = new Date().toISOString();
  const errors: string[] = [];

  for (const row of dataRows) {
    const rawDate = row[dateCol];
    const rawDescription = row[descriptionCol] ?? "";
    const rawAmount = row[amountCol];
    if (!rawDate || rawAmount === undefined) continue;

    const date = parseDate(rawDate);
    const amount = parseAmount(rawAmount);
    if (!date || amount === null) {
      errors.push(`Ligne ignorée (format invalide): ${row.join(delimiter)}`);
      continue;
    }

    await db.insert(transactions).values({
      accountId,
      date,
      description: rawDescription.trim() || "(sans description)",
      amount,
      createdAt: now,
    });
    imported++;
    sumAmounts += amount;

    if (balanceCol !== null) {
      const rawBalance = row[balanceCol];
      const balance = rawBalance !== undefined ? parseAmount(rawBalance) : null;
      if (balance !== null && (!lastBalance || date >= lastBalance.date)) {
        lastBalance = { date, value: balance };
      }
    }
  }

  if (lastBalance) {
    await upsertSnapshot(accountId, lastBalance.date, lastBalance.value);
  } else if (imported > 0) {
    const [latest] = await db
      .select()
      .from(snapshots)
      .where(eq(snapshots.accountId, accountId))
      .orderBy(desc(snapshots.date))
      .limit(1);
    await upsertSnapshot(accountId, todayISO(), (latest?.value ?? 0) + sumAmounts);
  }

  return NextResponse.json({ imported, errors });
}
