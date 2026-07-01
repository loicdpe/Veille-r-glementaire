import type { AccountType } from "@/db/schema";

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CHECKING: "Compte courant",
  SAVINGS: "Épargne",
  BROKERAGE: "Bourse (actions/ETF)",
  CRYPTO: "Crypto-monnaies",
  REAL_ESTATE: "Immobilier",
  OTHER_ASSET: "Autre actif",
  LOAN: "Prêt / crédit",
  OTHER_LIABILITY: "Autre dette",
};

export const LIABILITY_TYPES: AccountType[] = ["LOAN", "OTHER_LIABILITY"];
export const HOLDINGS_TYPES: AccountType[] = ["BROKERAGE", "CRYPTO"];

export function isLiability(type: AccountType): boolean {
  return LIABILITY_TYPES.includes(type);
}

export function usesHoldings(type: AccountType): boolean {
  return HOLDINGS_TYPES.includes(type);
}

export function formatCurrency(value: number, currency = "EUR"): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}
