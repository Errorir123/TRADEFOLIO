import { z } from "zod";

export const MARKETS = ["Stocks", "Forex", "Crypto", "Futures"] as const;
export const SIDES = ["Long", "Short"] as const;
export const EMOTIONS = [
  "Focused",
  "Confident",
  "Anxious",
  "Impulsive",
  "Neutral",
] as const;
export const CURRENCIES = ["USD", "EUR", "GBP"] as const;
export const DELETABLE_TABLES = [
  "trades",
  "strategies",
  "journal_notes",
] as const;

export const tradeSchema = z
  .object({
    symbol: z
      .string()
      .trim()
      .min(1)
      .max(20)
      .transform((s) => s.toUpperCase()),
    market: z.enum(MARKETS),
    side: z.enum(SIDES),
    entry_price: z.number().positive().finite(),
    exit_price: z.number().positive().finite().nullable(),
    quantity: z.number().positive().finite(),
    fees: z.number().nonnegative().finite(),
    risk: z.number().nonnegative().finite(),
    strategy: z.string().max(80),
    opened_at: z.string().date(),
    closed_at: z.string().date().nullable(),
    notes: z.string().max(10_000),
    emotion: z.enum(EMOTIONS),
  })
  .refine(
    (t) =>
      (t.exit_price === null && t.closed_at === null) ||
      (t.exit_price !== null &&
        t.closed_at !== null &&
        t.closed_at >= t.opened_at),
    {
      message:
        "Closed trades need an exit price and a closing date on or after entry.",
    },
  );

export type TradeInput = z.infer<typeof tradeSchema>;

export const importTradesSchema = z.object({
  trades: z.array(tradeSchema).min(1).max(500),
});

export const strategySchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().max(5_000),
});

export const noteSchema = z.object({
  date: z.string().date(),
  title: z.string().trim().min(1).max(120),
  body: z.string().max(20_000),
});

export const profileSchema = z.object({
  display_name: z.string().trim().max(100),
  currency: z.enum(CURRENCIES),
});

export const uuidParamSchema = z.string().uuid();

const importFields = [
  "symbol",
  "market",
  "side",
  "entry_price",
  "exit_price",
  "quantity",
  "fees",
  "risk",
  "strategy",
  "opened_at",
  "closed_at",
  "emotion",
  "notes",
] as const;

export function tradeImportIdentity(trade: TradeInput): string {
  return JSON.stringify(importFields.map((field) => trade[field]));
}

/**
 * Generates a deterministic v5-style UUID from a user ID and canonical trade payload
 * so repeated CSV imports safely deduplicate via upsert.
 */
export async function deterministicTradeId(
  userId: string,
  trade: TradeInput,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${userId}:${tradeImportIdentity(trade)}`),
  );
  const bytes = new Uint8Array(digest).slice(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
