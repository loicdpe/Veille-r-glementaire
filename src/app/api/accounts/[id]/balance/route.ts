import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/client";
import { accounts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { upsertSnapshot, todayISO } from "@/lib/snapshots";
import { usesHoldings } from "@/lib/accountTypes";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const accountId = Number(id);
  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId));
  if (!account) {
    return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  }
  if (usesHoldings(account.type)) {
    return NextResponse.json(
      { error: "Ce compte est valorisé via ses lignes (bourse/crypto), pas de solde manuel." },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const value = typeof body?.value === "number" ? body.value : NaN;
  const date = typeof body?.date === "string" && body.date ? body.date : todayISO();

  if (Number.isNaN(value)) {
    return NextResponse.json({ error: "La valeur du solde est requise." }, { status: 400 });
  }

  await upsertSnapshot(accountId, date, value);
  return NextResponse.json({ ok: true, date, value });
}
