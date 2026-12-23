import { describe, expect, it } from "vitest";
import {
  buildBreakdown,
  buildEquityCurve,
  buildSessionInsights,
  buildTradesCsv,
  calculateMetrics,
  parseCsvForImport,
  tradeNetPnl,
  validateMappedCsvRows,
} from "../src/lib/metrics";
import type { Trade } from "../src/types/journal";

const SAMPLE_TRADES: Trade[] = [
  {
    id: "1",
    symbol: "AAPL",
    market: "Stocks",
    side: "Long",
    entry_price: 100,
    exit_price: 110,
    quantity: 10,
    fees: 5,
    risk: 50,
    strategy: "Breakout",
    opened_at: "2026-12-01",
    closed_at: "2026-12-01",
    notes: "Clean break",
    emotion: "Focused",
  },
  {
    id: "2",
    symbol: "NVDA",
    market: "Stocks",
    side: "Short",
    entry_price: 120,
    exit_price: 130,
    quantity: 5,
    fees: 5,
    risk: 50,
    strategy: "Reversal",
    opened_at: "2026-12-02",
    closed_at: "2026-12-02",
    notes: "Stopped out",
    emotion: "Impulsive",
  },
  {
    id: "3",
    symbol: "BTC/USD",
    market: "Crypto",
    side: "Long",
    entry_price: 90000,
    exit_price: null,
    quantity: 0.1,
    fees: 0,
    risk: 200,
    strategy: "Pullback",
    opened_at: "2026-12-03",
    closed_at: null,
    notes: "",
    emotion: "Neutral",
  },
];

describe("trade metrics", () => {
  it("computes net P&L accurately for long, short, and open trades", () => {
    expect(tradeNetPnl(SAMPLE_TRADES[0])).toBe(95);
    expect(tradeNetPnl(SAMPLE_TRADES[1])).toBe(-55);
    expect(tradeNetPnl(SAMPLE_TRADES[2])).toBe(0);
  });

  it("computes aggregate metrics and drawdown across closed trades", () => {
    const m = calculateMetrics(SAMPLE_TRADES);
    expect(m.count).toBe(2);
    expect(m.wins).toBe(1);
    expect(m.losses).toBe(1);
    expect(m.net).toBe(40);
    expect(m.winRate).toBe(50);
    expect(m.drawdown).toBe(55);
    expect(m.profitFactor).toBeCloseTo(95 / 55);
  });

  it("builds cumulative equity curve and session insights", () => {
    const curve = buildEquityCurve(SAMPLE_TRADES);
    expect(curve).toEqual([
      { date: "2026-12-01", value: 95, daily: 95 },
      { date: "2026-12-02", value: 40, daily: -55 },
    ]);

    const insights = buildSessionInsights(SAMPLE_TRADES);
    expect(insights.activeDays).toBe(2);
    expect(insights.positiveDays).toBe(1);
    expect(insights.negativeDays).toBe(1);
    expect(insights.fees).toBe(10);
    expect(insights.averageR).toBeCloseTo((95 / 50 + -55 / 50) / 2);
  });

  it("groups performance breakdown by strategy", () => {
    const rows = buildBreakdown(SAMPLE_TRADES, "strategy");
    expect(rows.map((r) => r.name)).toEqual(["Breakout", "Reversal"]);
  });

  it("escapes CSV formula prefixes and parses CSV imports", () => {
    const dangerous: Trade = { ...SAMPLE_TRADES[0], notes: "=SUM(A1:A2)" };
    const csv = buildTradesCsv([dangerous]);
    expect(csv).toContain("\"'=SUM(A1:A2)\"");

    const parsed = parseCsvForImport(
      "symbol,market,side,entry_price,exit_price,quantity,fees,risk,strategy,opened_at,closed_at,emotion,notes\nAAPL,Stocks,Long,100,110,10,5,50,Breakout,2026-12-01,2026-12-01,Focused,Patient entry\n",
    );
    const validated = validateMappedCsvRows(parsed.rows, parsed.mapping);
    expect(validated.errors).toEqual([]);
    expect(validated.trades).toHaveLength(1);
    expect(validated.trades[0].symbol).toBe("AAPL");
  });
});
