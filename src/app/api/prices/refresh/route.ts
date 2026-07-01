import { NextResponse } from "next/server";
import { refreshAllHoldingPrices } from "@/lib/prices";

export async function POST() {
  try {
    const result = await refreshAllHoldingPrices();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
