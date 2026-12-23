import { Router, type Response } from "express";
import { ZodError, type ZodType } from "zod";
import { createPublicSupabaseClient } from "../lib/supabase.js";
import { requireSupabaseAuth, type AuthedRequest } from "../middleware/auth.js";
import {
  deterministicTradeId,
  importTradesSchema,
  noteSchema,
  profileSchema,
  strategySchema,
  tradeSchema,
  uuidParamSchema,
} from "../schemas/journal.js";

const DEFAULT_DEMO_STRATEGIES = [
  {
    id: "breakout",
    name: "Breakout",
    description:
      "Trade a confirmed break of a key level with volume. Wait for the opening range, enter on confirmation, and keep a defined stop.",
  },
  {
    id: "pullback",
    name: "Pullback",
    description:
      "Follow the prevailing trend. Enter after a controlled retracement to support or resistance.",
  },
  {
    id: "reversal",
    name: "Reversal",
    description:
      "Look for a rejection at a major level. Confirm a shift in momentum before entering.",
  },
];

const DEFAULT_DEMO_TRADES = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    symbol: "AAPL",
    market: "Stocks",
    side: "Long",
    entry_price: 238,
    exit_price: 247.5,
    quantity: 20,
    fees: 4,
    risk: 80,
    strategy: "Breakout",
    opened_at: "2026-12-18",
    closed_at: "2026-12-19",
    notes: "Clean opening-range break with volume confirmation.",
    emotion: "Focused",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    symbol: "NVDA",
    market: "Stocks",
    side: "Long",
    entry_price: 184,
    exit_price: 179.5,
    quantity: 15,
    fees: 3,
    risk: 90,
    strategy: "Pullback",
    opened_at: "2026-12-15",
    closed_at: "2026-12-16",
    notes: "Stopped below the higher-low invalidation.",
    emotion: "Anxious",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    symbol: "EUR/USD",
    market: "Forex",
    side: "Short",
    entry_price: 1.08,
    exit_price: 1.072,
    quantity: 10000,
    fees: 6,
    risk: 75,
    strategy: "Reversal",
    opened_at: "2026-12-12",
    closed_at: "2026-12-13",
    notes: "Rejected resistance and confirmed a lower high.",
    emotion: "Confident",
  },
  {
    id: "00000000-0000-4000-8000-000000000004",
    symbol: "BTC/USD",
    market: "Crypto",
    side: "Long",
    entry_price: 92000,
    exit_price: null,
    quantity: 0.2,
    fees: 12,
    risk: 150,
    strategy: "Breakout",
    opened_at: "2026-12-20",
    closed_at: null,
    notes: "Position remains open; trailing stop is below prior support.",
    emotion: "Neutral",
  },
];

export function getDefaultDemoData() {
  return {
    trades: DEFAULT_DEMO_TRADES.map((trade) => tradeSchema.parse(trade)),
    strategies: DEFAULT_DEMO_STRATEGIES,
    notes: [
      {
        id: "00000000-0000-4000-8000-000000000101",
        date: "2026-12-20",
        title: "Weekly review",
        body: "Keep waiting for confirmations. The best trades followed the plan and avoided chasing.",
      },
    ],
    profile: {
      display_name: "Demo trader",
      currency: "USD" as const,
    },
  };
}

function parseOrRespond<T>(schema: ZodType<T>, input: unknown, res: Response): T | null {
  try {
    return schema.parse(input);
  } catch (err) {
    if (err instanceof ZodError) {
      res.status(400).json({ error: err.issues[0]?.message ?? "Invalid request payload." });
      return null;
    }
    res.status(400).json({ error: "Invalid request payload." });
    return null;
  }
}

function normalizeTradeNumbers(row: Record<string, unknown>) {
  return {
    ...tradeSchema.parse({
      ...row,
      entry_price: Number(row.entry_price),
      exit_price: row.exit_price === null ? null : Number(row.exit_price),
      quantity: Number(row.quantity),
      fees: Number(row.fees),
      risk: Number(row.risk),
    }),
    id: String(row.id),
  };
}

export function createJournalRouter(): Router {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({ ok: true, service: "tradefolio-backend" });
  });

  router.get("/demo", async (_req, res) => {
    try {
      const supabase = createPublicSupabaseClient();
      const { data, error } = await supabase
        .from("sample_trades")
        .select("*")
        .order("opened_at", { ascending: false })
        .limit(100);

      if (error) {
        res.json(getDefaultDemoData());
        return;
      }

      const trades = (data ?? []).map((row, index) => ({
        ...tradeSchema.parse(row),
        id: String(row.id ?? index),
      }));

      res.json({
        trades,
        strategies: DEFAULT_DEMO_STRATEGIES,
        notes: [],
        profile: {
          display_name: "Demo trader",
          currency: "USD",
        },
      });
    } catch (err) {
      res.json(getDefaultDemoData());
    }
  });

  router.get("/journal", requireSupabaseAuth, async (req: AuthedRequest, res) => {
    const auth = req.auth!;
    try {
      const trades: Record<string, unknown>[] = [];
      let offset = 0;

      while (true) {
        const { data, error } = await auth.supabase
          .from("trades")
          .select("*")
          .eq("user_id", auth.userId)
          .order("opened_at", { ascending: false })
          .order("id")
          .range(offset, offset + 499);

        if (error) {
          res.status(502).json({ error: error.message });
          return;
        }
        trades.push(...(data ?? []));
        if ((data ?? []).length < 500) break;
        offset += 500;
      }

      const [strategies, notes, profile] = await Promise.all([
        auth.supabase
          .from("strategies")
          .select("id,name,description")
          .eq("user_id", auth.userId)
          .order("created_at", { ascending: false })
          .limit(500),
        auth.supabase
          .from("journal_notes")
          .select("id,date,title,body")
          .eq("user_id", auth.userId)
          .order("date", { ascending: false })
          .limit(500),
        auth.supabase
          .from("profiles")
          .select("display_name,currency")
          .eq("id", auth.userId)
          .maybeSingle(),
      ]);

      for (const response of [strategies, notes, profile]) {
        if (response.error) {
          res.status(502).json({ error: response.error.message });
          return;
        }
      }

      res.json({
        trades: trades.map(normalizeTradeNumbers),
        strategies: strategies.data ?? [],
        notes: notes.data ?? [],
        profile: profile.data ?? {
          display_name: "",
          currency: "USD",
        },
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load journal.";
      res.status(500).json({ error: message });
    }
  });

  async function handleSaveTrade(req: AuthedRequest, res: Response, id?: string) {
    const auth = req.auth!;
    if (id !== undefined && !parseOrRespond(uuidParamSchema, id, res)) return;

    const trade = parseOrRespond(tradeSchema, req.body, res);
    if (!trade) return;

    const row = { ...trade, user_id: auth.userId };
    const result = id
      ? await auth.supabase
          .from("trades")
          .update(row)
          .eq("id", id)
          .eq("user_id", auth.userId)
          .select("id")
          .single()
      : await auth.supabase
          .from("trades")
          .insert(row)
          .select("id")
          .single();

    if (result.error) {
      res.status(400).json({ error: result.error.message });
      return;
    }

    res.status(id ? 200 : 201).json(result.data);
  }

  router.post("/trades", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleSaveTrade(req, res),
  );

  router.put("/trades/:id", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleSaveTrade(req, res, String(req.params.id)),
  );

  router.post("/trades/import", requireSupabaseAuth, async (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const parsed = parseOrRespond(importTradesSchema, req.body, res);
    if (!parsed) return;

    const rows = await Promise.all(
      parsed.trades.map(async (trade) => ({
        ...trade,
        id: await deterministicTradeId(auth.userId, trade),
        user_id: auth.userId,
      })),
    );

    const uniqueRows = [...new Map(rows.map((row) => [row.id, row])).values()];
    const { data: saved, error } = await auth.supabase
      .from("trades")
      .upsert(uniqueRows, {
        onConflict: "id",
        ignoreDuplicates: true,
      })
      .select("id");

    if (error) {
      res.status(400).json({ error: "Import could not be saved. Please try again." });
      return;
    }

    res.json({
      imported: saved?.length ?? 0,
      skipped: parsed.trades.length - (saved?.length ?? 0),
    });
  });

  async function handleDelete(
    req: AuthedRequest,
    res: Response,
    table: "trades" | "strategies" | "journal_notes",
  ) {
    const auth = req.auth!;
    const id = parseOrRespond(uuidParamSchema, req.params.id, res);
    if (!id) return;

    const { error } = await auth.supabase
      .from(table)
      .delete()
      .eq("id", id)
      .eq("user_id", auth.userId);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ success: true });
  }

  router.delete("/trades/:id", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleDelete(req, res, "trades"),
  );

  async function handleSaveStrategy(req: AuthedRequest, res: Response, id?: string) {
    const auth = req.auth!;
    if (id !== undefined && !parseOrRespond(uuidParamSchema, id, res)) return;

    const data = parseOrRespond(strategySchema, req.body, res);
    if (!data) return;

    const row = {
      name: data.name,
      description: data.description,
      user_id: auth.userId,
    };

    const result = id
      ? await auth.supabase
          .from("strategies")
          .update(row)
          .eq("id", id)
          .eq("user_id", auth.userId)
      : await auth.supabase.from("strategies").insert(row);

    if (result.error) {
      res.status(400).json({ error: result.error.message });
      return;
    }

    res.status(id ? 200 : 201).json({ success: true });
  }

  router.post("/strategies", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleSaveStrategy(req, res),
  );

  router.put("/strategies/:id", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleSaveStrategy(req, res, String(req.params.id)),
  );

  router.delete("/strategies/:id", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleDelete(req, res, "strategies"),
  );

  async function handleSaveNote(req: AuthedRequest, res: Response, id?: string) {
    const auth = req.auth!;
    if (id !== undefined && !parseOrRespond(uuidParamSchema, id, res)) return;

    const data = parseOrRespond(noteSchema, req.body, res);
    if (!data) return;

    const row = {
      date: data.date,
      title: data.title,
      body: data.body,
      user_id: auth.userId,
    };

    const result = id
      ? await auth.supabase
          .from("journal_notes")
          .update(row)
          .eq("id", id)
          .eq("user_id", auth.userId)
      : await auth.supabase.from("journal_notes").insert(row);

    if (result.error) {
      res.status(400).json({ error: result.error.message });
      return;
    }

    res.status(id ? 200 : 201).json({ success: true });
  }

  router.post("/notes", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleSaveNote(req, res),
  );

  router.put("/notes/:id", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleSaveNote(req, res, String(req.params.id)),
  );

  router.delete("/notes/:id", requireSupabaseAuth, (req: AuthedRequest, res) =>
    handleDelete(req, res, "journal_notes"),
  );

  router.put("/profile", requireSupabaseAuth, async (req: AuthedRequest, res) => {
    const auth = req.auth!;
    const data = parseOrRespond(profileSchema, req.body, res);
    if (!data) return;

    const { error } = await auth.supabase.from("profiles").upsert({
      ...data,
      id: auth.userId,
    });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ success: true });
  });

  return router;
}
