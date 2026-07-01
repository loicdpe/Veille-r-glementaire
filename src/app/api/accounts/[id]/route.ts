import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/client";
import { accounts, ACCOUNT_TYPES } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getAccountDetail } from "@/lib/accounts";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const accountId = Number(id);
  const detail = await getAccountDetail(accountId);
  if (!detail) {
    return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  }
  return NextResponse.json(detail);
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const accountId = Number(id);
  const body = await request.json().catch(() => null);

  const updates: Partial<typeof accounts.$inferInsert> = {};
  if (typeof body?.name === "string" && body.name.trim()) updates.name = body.name.trim();
  if (typeof body?.currency === "string" && body.currency) updates.currency = body.currency;
  if (typeof body?.type === "string") {
    if (!ACCOUNT_TYPES.includes(body.type)) {
      return NextResponse.json({ error: "Type de compte invalide." }, { status: 400 });
    }
    updates.type = body.type;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Rien à mettre à jour." }, { status: 400 });
  }

  const [updated] = await db
    .update(accounts)
    .set(updates)
    .where(eq(accounts.id, accountId))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const accountId = Number(id);
  const [deleted] = await db.delete(accounts).where(eq(accounts.id, accountId)).returning();
  if (!deleted) {
    return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
