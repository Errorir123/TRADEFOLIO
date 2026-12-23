import { describe, expect, it } from "vitest";
import {
  deterministicTradeId,
  noteSchema,
  profileSchema,
  strategySchema,
  tradeSchema,
} from "../src/schemas/journal.js";
import { getDefaultDemoData } from "../src/routes/journal.js";

describe("journal schemas", () => {
  it("provides a valid complete demo journal when Supabase is unavailable", () => {
    const demo = getDefaultDemoData();

    expect(demo.trades.length).toBeGreaterThan(0);
    expect(demo.strategies.length).toBeGreaterThan(0);
    expect(demo.notes.length).toBeGreaterThan(0);
    expect(demo.profile.currency).toBe("USD");
  });

  it("normalizes symbol and validates closed trades", () => {
    const parsed = tradeSchema.parse({
      symbol: " aapl ",
      market: "Stocks",
      side: "Long",
      entry_price: 100,
      exit_price: 112.5,
      quantity: 10,
      fees: 2.5,
      risk: 50,
      strategy: "Breakout",
      opened_at: "2026-12-01",
      closed_at: "2026-12-02",
      notes: "Clean break",
      emotion: "Focused",
    });

    expect(parsed.symbol).toBe("AAPL");
    expect(parsed.closed_at).toBe("2026-12-02");
  });

  it("rejects closed trade with exit price but missing closed_at", () => {
    const result = tradeSchema.safeParse({
      symbol: "NVDA",
      market: "Stocks",
      side: "Long",
      entry_price: 120,
      exit_price: 130,
      quantity: 5,
      fees: 1,
      risk: 25,
      strategy: "Pullback",
      opened_at: "2026-12-05",
      closed_at: null,
      notes: "",
      emotion: "Focused",
    });

    expect(result.success).toBe(false);
  });

  it("accepts open trade with null exit_price and null closed_at", () => {
    const result = tradeSchema.safeParse({
      symbol: "EUR/USD",
      market: "Forex",
      side: "Short",
      entry_price: 1.08,
      exit_price: null,
      quantity: 1000,
      fees: 0,
      risk: 50,
      strategy: "",
      opened_at: "2026-12-05",
      closed_at: null,
      notes: "",
      emotion: "Neutral",
    });

    expect(result.success).toBe(true);
  });

  it("generates deterministic UUIDs for identical user + trade payloads", async () => {
    const trade = tradeSchema.parse({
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
      notes: "Patient entry",
      emotion: "Focused",
    });

    const id1 = await deterministicTradeId("user-1", trade);
    const id2 = await deterministicTradeId("user-1", trade);
    const id3 = await deterministicTradeId("user-2", trade);

    expect(id1).toBe(id2);
    expect(id1).not.toBe(id3);
    expect(id1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("validates strategy, note, and profile payloads", () => {
    expect(strategySchema.parse({ name: " Breakout ", description: "Rules" }).name).toBe("Breakout");
    expect(noteSchema.parse({ date: "2026-12-10", title: " Session ", body: "Review" }).title).toBe("Session");
    expect(profileSchema.parse({ display_name: " Trader ", currency: "EUR" }).currency).toBe("EUR");
  });
});
