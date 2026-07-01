import { NextRequest, NextResponse } from "next/server";
import { parse } from "csv-parse/sync";
import { detectDelimiter } from "@/lib/csv";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const csvText = typeof body?.csvText === "string" ? body.csvText : "";
  if (!csvText.trim()) {
    return NextResponse.json({ error: "Fichier CSV vide." }, { status: 400 });
  }

  const delimiter = detectDelimiter(csvText);

  let rows: string[][];
  try {
    rows = parse(csvText, { delimiter, relax_column_count: true, skip_empty_lines: true }) as string[][];
  } catch (error) {
    return NextResponse.json({ error: `CSV illisible: ${(error as Error).message}` }, { status: 400 });
  }

  if (rows.length === 0) {
    return NextResponse.json({ error: "Aucune ligne trouvée." }, { status: 400 });
  }

  const headers = rows[0];
  const preview = rows.slice(1, 11);

  return NextResponse.json({ delimiter, headers, preview, totalRows: Math.max(rows.length - 1, 0) });
}
