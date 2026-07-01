import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/client";
import { accounts, ACCOUNT_TYPES } from "@/db/schema";
import { getAllAccountsWithLatestValue } from "@/lib/networth";
import { upsertSnapshot, todayISO } from "@/lib/snapshots";
import { usesHoldings } from "@/lib/accountTypes";

export async function GET() {
  const list = await getAllAccountsWithLatestValue();
  return NextResponse.json(list);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const type = body?.type;
  const currency = typeof body?.currency === "string" && body.currency ? body.currency : "EUR";
  const initialValue = typeof body?.initialValue === "number" ? body.initialValue : 0;

  if (!name) {
    return NextResponse.json({ error: "Le nom du compte est requis." }, { status: 400 });
  }
  if (!ACCOUNT_TYPES.includes(type)) {
    return NextResponse.json({ error: "Type de compte invalide." }, { status: 400 });
  }

  const [created] = await db
    .insert(accounts)
    .values({ name, type, currency, createdAt: new Date().toISOString() })
    .returning();

  // Les comptes à holdings (bourse/crypto) démarrent à 0 tant qu'aucune ligne n'est ajoutée.
  if (!usesHoldings(type)) {
    await upsertSnapshot(created.id, todayISO(), initialValue);
  }

  return NextResponse.json(created, { status: 201 });
}
