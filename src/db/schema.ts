import { sqliteTable, text, integer, real, unique } from "drizzle-orm/sqlite-core";

// Types d'actifs. Les LOAN/OTHER_LIABILITY sont retranchés du patrimoine net.
export const ACCOUNT_TYPES = [
  "CHECKING",
  "SAVINGS",
  "BROKERAGE",
  "CRYPTO",
  "REAL_ESTATE",
  "OTHER_ASSET",
  "LOAN",
  "OTHER_LIABILITY",
] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const LIABILITY_TYPES: AccountType[] = ["LOAN", "OTHER_LIABILITY"];
export const HOLDINGS_TYPES: AccountType[] = ["BROKERAGE", "CRYPTO"];

export const HOLDING_ASSET_TYPES = ["STOCK", "ETF", "CRYPTO"] as const;
export type HoldingAssetType = (typeof HOLDING_ASSET_TYPES)[number];

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type").$type<AccountType>().notNull(),
  currency: text("currency").notNull().default("EUR"),
  createdAt: text("created_at").notNull(),
});

export const holdings = sqliteTable("holdings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  assetType: text("asset_type").$type<HoldingAssetType>().notNull(),
  // Pour STOCK/ETF: ticker Yahoo Finance (ex: "AAPL", "CW8.PA").
  // Pour CRYPTO: identifiant CoinGecko (ex: "bitcoin", "ethereum").
  symbol: text("symbol").notNull(),
  name: text("name"),
  quantity: real("quantity").notNull(),
  lastPrice: real("last_price"),
  lastPriceAt: text("last_price_at"),
});

export const snapshots = sqliteTable(
  "snapshots",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    date: text("date").notNull(), // YYYY-MM-DD
    value: real("value").notNull(),
  },
  (t) => [unique().on(t.accountId, t.date)]
);

export const transactions = sqliteTable("transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  accountId: integer("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD
  description: text("description").notNull(),
  amount: real("amount").notNull(),
  category: text("category"),
  createdAt: text("created_at").notNull(),
});
