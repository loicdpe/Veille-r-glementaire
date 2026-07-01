import { NextResponse } from "next/server";
import { getNetWorthTimeline, getAllocation } from "@/lib/networth";

export async function GET() {
  const [timeline, allocation] = await Promise.all([getNetWorthTimeline(), getAllocation()]);
  return NextResponse.json({ timeline, allocation });
}
