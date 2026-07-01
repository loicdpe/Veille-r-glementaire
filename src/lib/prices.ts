import { db } from "@/db/client";
import { accounts, holdings } from "@/db/schema";
import { HOLDINGS_TYPES } from "@/lib/accountTypes";
import { upsertSnapshot, todayISO } from "@/lib/snapshots";
import { eq, inArray } from "drizzle-orm";

const FETCH_TIMEOUT_MS = 8000;

async function fetchWithTimeout(url: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

// Cours crypto gratuits via l'API publique CoinGecko.
// `symbol` doit être l'identifiant CoinGecko (ex: "bitcoin", "ethereum").
export async function fetchCryptoPrices(
  ids: string[],
  vsCurrency = "eur"
): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return result;

  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(
    uniqueIds.join(",")
  )}&vs_currencies=${vsCurrency}`;

  const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`CoinGecko a répondu ${res.status}`);
  const data = (await res.json()) as Record<string, Record<string, number>>;
  for (const id of uniqueIds) {
    const price = data[id]?.[vsCurrency];
    if (typeof price === "number") result.set(id, price);
  }
  return result;
}

// Cours actions/ETF gratuits via l'API publique (non officielle) Yahoo Finance.
// `symbol` doit être le ticker Yahoo (ex: "AAPL", "CW8.PA").
export async function fetchStockPrice(symbol: string): Promise<number | null> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?interval=1d&range=1d`;
  const res = await fetchWithTimeout(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; PatrimoineApp/1.0)",
    },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
  return typeof price === "number" ? price : null;
}

export type RefreshResult = {
  updated: number;
  failed: { symbol: string; reason: string }[];
};

export async function refreshAllHoldingPrices(): Promise<RefreshResult> {
  const allHoldings = await db.select().from(holdings);
  const failed: RefreshResult["failed"] = [];
  let updated = 0;

  const cryptoHoldings = allHoldings.filter((h) => h.assetType === "CRYPTO");
  const stockHoldings = allHoldings.filter((h) => h.assetType !== "CRYPTO");

  if (cryptoHoldings.length > 0) {
    try {
      const prices = await fetchCryptoPrices(cryptoHoldings.map((h) => h.symbol));
      for (const h of cryptoHoldings) {
        const price = prices.get(h.symbol);
        if (price === undefined) {
          failed.push({ symbol: h.symbol, reason: "Prix crypto introuvable (identifiant CoinGecko invalide ?)" });
          continue;
        }
        await db
          .update(holdings)
          .set({ lastPrice: price, lastPriceAt: new Date().toISOString() })
          .where(eq(holdings.id, h.id));
        updated++;
      }
    } catch (error) {
      for (const h of cryptoHoldings) {
        failed.push({ symbol: h.symbol, reason: (error as Error).message });
      }
    }
  }

  for (const h of stockHoldings) {
    try {
      const price = await fetchStockPrice(h.symbol);
      if (price === null) {
        failed.push({ symbol: h.symbol, reason: "Prix introuvable sur Yahoo Finance" });
        continue;
      }
      await db
        .update(holdings)
        .set({ lastPrice: price, lastPriceAt: new Date().toISOString() })
        .where(eq(holdings.id, h.id));
      updated++;
    } catch (error) {
      failed.push({ symbol: h.symbol, reason: (error as Error).message });
    }
  }

  await recomputeAllHoldingAccountSnapshots();

  return { updated, failed };
}

export async function recomputeAccountSnapshot(accountId: number) {
  const accHoldings = await db.select().from(holdings).where(eq(holdings.accountId, accountId));
  const value = accHoldings.reduce((sum, h) => sum + h.quantity * (h.lastPrice ?? 0), 0);
  await upsertSnapshot(accountId, todayISO(), value);
}

export async function recomputeAllHoldingAccountSnapshots() {
  const holdingAccounts = await db
    .select()
    .from(accounts)
    .where(inArray(accounts.type, HOLDINGS_TYPES));
  for (const acc of holdingAccounts) {
    await recomputeAccountSnapshot(acc.id);
  }
}
