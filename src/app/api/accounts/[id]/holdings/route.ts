import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/client";
import { accounts, holdings, HOLDING_ASSET_TYPES } from "@/db/schema";
import { eq } from "drizzle-orm";
import { usesHoldings } from "@/lib/accountTypes";
import { recomputeAccountSnapshot } from "@/lib/prices";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const accountId = Number(id);
  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId));
  if (!account) {
    return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  }
  if (!usesHoldings(account.type)) {
    return NextResponse.json(
      { error: "Ce type de compte n'accepte pas de lignes bourse/crypto." },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const assetType = body?.assetType;
  const symbol = typeof body?.symbol === "string" ? body.symbol.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : null;
  const quantity = typeof body?.quantity === "number" ? body.quantity : NaN;

  if (!HOLDING_ASSET_TYPES.includes(assetType)) {
    return NextResponse.json({ error: "Type d'actif invalide." }, { status: 400 });
  }
  if (!symbol) {
    return NextResponse.json({ error: "Le symbole/identifiant est requis." }, { status: 400 });
  }
  if (Number.isNaN(quantity) || quantity <= 0) {
    return NextResponse.json({ error: "La quantité doit être un nombre positif." }, { status: 400 });
  }

  const [created] = await db
    .insert(holdings)
    .values({ accountId, assetType, symbol, name, quantity })
    .returning();

  await recomputeAccountSnapshot(accountId);

  return NextResponse.json(created, { status: 201 });
}
