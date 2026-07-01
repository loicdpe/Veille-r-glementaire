import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/client";
import { holdings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recomputeAccountSnapshot } from "@/lib/prices";

type Params = { params: Promise<{ id: string; holdingId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id, holdingId } = await params;
  const accountId = Number(id);
  const body = await request.json().catch(() => null);

  const updates: Partial<typeof holdings.$inferInsert> = {};
  if (typeof body?.symbol === "string" && body.symbol.trim()) updates.symbol = body.symbol.trim();
  if (typeof body?.name === "string") updates.name = body.name.trim() || null;
  if (typeof body?.quantity === "number" && body.quantity > 0) updates.quantity = body.quantity;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Rien à mettre à jour." }, { status: 400 });
  }

  const [updated] = await db
    .update(holdings)
    .set(updates)
    .where(eq(holdings.id, Number(holdingId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Ligne introuvable." }, { status: 404 });
  }

  await recomputeAccountSnapshot(accountId);
  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id, holdingId } = await params;
  const accountId = Number(id);
  const [deleted] = await db
    .delete(holdings)
    .where(eq(holdings.id, Number(holdingId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Ligne introuvable." }, { status: 404 });
  }

  await recomputeAccountSnapshot(accountId);
  return NextResponse.json({ ok: true });
}
