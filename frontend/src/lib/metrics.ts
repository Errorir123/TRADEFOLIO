import Papa from "papaparse";
import { z } from "zod";
import type {
  BreakdownDimension,
  BreakdownRow,
  Currency,
  EquityPoint,
  SessionInsights,
  Trade,
  TradeMetrics,
  TradePayload,
} from "@/types/journal";

export const MARKETS = ["Stocks", "Forex", "Crypto", "Futures"] as const;
export const SIDES = ["Long", "Short"] as const;
export const EMOTIONS = [
  "Focused",
  "Confident",
  "Anxious",
  "Impulsive",
  "Neutral",
] as const;

export const IMPORT_FIELDS = [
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

export type ImportField = (typeof IMPORT_FIELDS)[number];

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

export function tradeNetPnl(
  trade: Pick<TradePayload, "entry_price" | "exit_price" | "side" | "quantity" | "fees">,
): number {
  if (trade.exit_price === null) return 0;
  const direction = trade.side === "Long" ? 1 : -1;
  return (trade.exit_price - trade.entry_price) * direction * trade.quantity - trade.fees;
}

export function calculateMetrics(trades: Trade[]): TradeMetrics {
  const closed = trades.filter((t) => t.exit_price !== null);
  const wins = closed.filter((t) => tradeNetPnl(t) > 0);
  const losses = closed.filter((t) => tradeNetPnl(t) < 0);
  const grossProfit = wins.reduce((sum, t) => sum + tradeNetPnl(t), 0);
  const grossLoss = -losses.reduce((sum, t) => sum + tradeNetPnl(t), 0);

  let cumulative = 0;
  let peak = 0;
  let drawdown = 0;

  [...closed]
    .sort((a, b) => (a.closed_at ?? a.opened_at).localeCompare(b.closed_at ?? b.opened_at))
    .forEach((t) => {
      cumulative += tradeNetPnl(t);
      peak = Math.max(peak, cumulative);
      drawdown = Math.max(drawdown, peak - cumulative);
    });

  const net = grossProfit - grossLoss;

  return {
    net,
    count: closed.length,
    wins: wins.length,
    losses: losses.length,
    winRate: closed.length ? (wins.length / closed.length) * 100 : 0,
    profitFactor: grossLoss ? grossProfit / grossLoss : grossProfit ? Infinity : 0,
    avgWin: wins.length ? grossProfit / wins.length : 0,
    avgLoss: losses.length ? grossLoss / losses.length : 0,
    expectancy: closed.length ? net / closed.length : 0,
    drawdown,
  };
}

export function buildEquityCurve(trades: Trade[]): EquityPoint[] {
  const dailyMap = new Map<string, number>();

  trades
    .filter((t) => t.closed_at !== null)
    .forEach((t) => {
      const date = t.closed_at ?? t.opened_at;
      dailyMap.set(date, (dailyMap.get(date) ?? 0) + tradeNetPnl(t));
    });

  let cumulative = 0;
  return [...dailyMap]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, daily]) => {
      cumulative += daily;
      return { date, value: cumulative, daily };
    });
}

export function formatCurrency(
  amount: number,
  currency: Currency = "USD",
): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function buildBreakdown(
  trades: Trade[],
  dimension: BreakdownDimension,
): BreakdownRow[] {
  const groups = new Map<string, Trade[]>();

  for (const trade of trades) {
    if (trade.exit_price === null || trade.closed_at === null) continue;

    const key =
      dimension === "weekday"
        ? new Date(`${trade.opened_at}T12:00:00Z`).toLocaleDateString("en-US", {
            weekday: "long",
            timeZone: "UTC",
          })
        : dimension === "strategy"
          ? trade.strategy || "No strategy"
          : trade[dimension];

    const list = groups.get(key) ?? [];
    list.push(trade);
    groups.set(key, list);
  }

  return [...groups]
    .map(([name, groupTrades]) => ({
      name,
      ...calculateMetrics(groupTrades),
    }))
    .sort((a, b) => b.net - a.net || a.name.localeCompare(b.name));
}

export function buildSessionInsights(trades: Trade[]): SessionInsights {
  const curve = buildEquityCurve(trades);
  const positiveDays = curve.filter((p) => p.daily > 0).length;
  const breakevenDays = curve.filter((p) => p.daily === 0).length;
  const riskTrades = trades.filter((t) => t.exit_price !== null && t.risk > 0);

  return {
    activeDays: curve.length,
    positiveDays,
    negativeDays: curve.length - positiveDays - breakevenDays,
    breakevenDays,
    bestDay: [...curve].sort((a, b) => b.daily - a.daily)[0] ?? null,
    worstDay: [...curve].sort((a, b) => a.daily - b.daily)[0] ?? null,
    averageR: riskTrades.length
      ? riskTrades.reduce((sum, t) => sum + tradeNetPnl(t) / t.risk, 0) /
        riskTrades.length
      : null,
    riskTradeCount: riskTrades.length,
    fees: trades
      .filter((t) => t.exit_price !== null)
      .reduce((sum, t) => sum + t.fees, 0),
  };
}

export function buildTradesCsv(trades: Trade[]): string {
  const escapeCell = (raw: unknown) => {
    let val = String(raw ?? "");
    if (/^[=+@\-]/.test(val)) {
      val = `'${val}`;
    }
    return `"${val.replaceAll('"', '""')}"`;
  };

  return [
    IMPORT_FIELDS.join(","),
    ...trades.map((trade) =>
      IMPORT_FIELDS.map((field) => escapeCell(trade[field])).join(","),
    ),
  ].join("\r\n");
}

const COLUMN_ALIASES: Record<ImportField, string[]> = {
  symbol: ["symbol", "ticker", "instrument"],
  market: ["market", "assetclass"],
  side: ["side", "direction", "buysell"],
  entry_price: ["entryprice", "entry", "openprice"],
  exit_price: ["exitprice", "exit", "closeprice"],
  quantity: ["quantity", "qty", "size", "units"],
  fees: ["fees", "commission", "commissions"],
  risk: ["risk", "riskamount"],
  strategy: ["strategy", "setup"],
  opened_at: ["openedat", "entrydate", "opendate"],
  closed_at: ["closedat", "exitdate", "closedate"],
  emotion: ["emotion", "mindset"],
  notes: ["notes", "reflection"],
};

export interface ParsedCsvResult {
  headers: string[];
  rows: Record<string, string>[];
  mapping: Partial<Record<ImportField, string>>;
}

export function parseCsvForImport(text: string): ParsedCsvResult {
  if (text.length > 2_000_000) {
    throw new Error("Choose a CSV file smaller than 2 MB.");
  }

  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors.length) {
    throw new Error(
      `Check the CSV formatting: ${parsed.errors[0]?.message ?? "Invalid file"}`,
    );
  }

  if (!parsed.data.length || parsed.data.length > 500) {
    throw new Error("Choose a file with 1–500 trades.");
  }

  const headers = parsed.meta.fields ?? [];
  const mapping: Partial<Record<ImportField, string>> = {};

  for (const field of IMPORT_FIELDS) {
    const match = headers.find((header) =>
      COLUMN_ALIASES[field].includes(header.toLowerCase().replace(/[^a-z]/g, "")),
    );
    if (match) {
      mapping[field] = match;
    }
  }

  return { headers, rows: parsed.data, mapping };
}

export function validateMappedCsvRows(
  rows: Record<string, string>[],
  mapping: Partial<Record<ImportField, string>>,
): { trades: TradePayload[]; errors: string[] } {
  const trades: TradePayload[] = [];
  const errors: string[] = [];

  rows.forEach((row, index) => {
    const readCell = (field: ImportField): string => {
      const column = mapping[field];
      return column ? (row[column] ?? "").trim() : "";
    };

    const readNum = (field: ImportField, fallback?: number): number => {
      const raw = readCell(field);
      return raw ? Number(raw.replaceAll(",", "")) : (fallback ?? NaN);
    };

    const rawSide = readCell("side").toLowerCase();
    const rawMarket = readCell("market").toLowerCase();
    const rawEmotion = readCell("emotion").toLowerCase();

    const parsed = tradeSchema.safeParse({
      symbol: readCell("symbol"),
      market:
        MARKETS.find((m) => m.toLowerCase() === rawMarket) ??
        (rawMarket ? readCell("market") : "Stocks"),
      side: ["buy", "long"].includes(rawSide)
        ? "Long"
        : ["sell", "short"].includes(rawSide)
          ? "Short"
          : readCell("side"),
      entry_price: readNum("entry_price"),
      exit_price: readCell("exit_price") ? readNum("exit_price") : null,
      quantity: readNum("quantity"),
      fees: readNum("fees", 0),
      risk: readNum("risk", 0),
      strategy: readCell("strategy"),
      opened_at: readCell("opened_at"),
      closed_at: readCell("closed_at") || null,
      notes: readCell("notes"),
      emotion:
        EMOTIONS.find((e) => e.toLowerCase() === rawEmotion) ??
        (rawEmotion ? readCell("emotion") : "Focused"),
    });

    if (parsed.success) {
      trades.push(parsed.data);
    } else {
      errors.push(
        `Row ${index + 2}: ${parsed.error.issues[0]?.message ?? "Check trade values"}`,
      );
    }
  });

  return { trades, errors };
}
