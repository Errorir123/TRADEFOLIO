import type {
  Currency,
  JournalData,
  TradePayload,
} from "@/types/journal";
import { getSupabaseClient } from "./supabase";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/+$/, "");

async function getAccessToken(): Promise<string | null> {
  const { data } = await getSupabaseClient().auth.getSession();
  return data.session?.access_token ?? null;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  authenticated = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (authenticated) {
    const token = await getAccessToken();
    if (!token) {
      throw new Error("Please sign in to continue.");
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload?.error) message = payload.error;
    } catch {
      // Ignore non-JSON error responses
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export const api = {
  getDemo(): Promise<JournalData> {
    return request<JournalData>("/demo");
  },

  getJournal(): Promise<JournalData> {
    return request<JournalData>("/journal", {}, true);
  },

  saveTrade(trade: TradePayload, id?: string): Promise<{ id: string }> {
    return request<{ id: string }>(
      id ? `/trades/${id}` : "/trades",
      {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(trade),
      },
      true,
    );
  },

  importTrades(
    trades: TradePayload[],
  ): Promise<{ imported: number; skipped: number }> {
    return request<{ imported: number; skipped: number }>(
      "/trades/import",
      {
        method: "POST",
        body: JSON.stringify({ trades }),
      },
      true,
    );
  },

  deleteTrade(id: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(`/trades/${id}`, { method: "DELETE" }, true);
  },

  saveStrategy(
    payload: { name: string; description: string },
    id?: string,
  ): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(
      id ? `/strategies/${id}` : "/strategies",
      {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      },
      true,
    );
  },

  deleteStrategy(id: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(
      `/strategies/${id}`,
      { method: "DELETE" },
      true,
    );
  },

  saveNote(
    payload: { date: string; title: string; body: string },
    id?: string,
  ): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(
      id ? `/notes/${id}` : "/notes",
      {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      },
      true,
    );
  },

  deleteNote(id: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(`/notes/${id}`, { method: "DELETE" }, true);
  },

  saveProfile(payload: {
    display_name: string;
    currency: Currency;
  }): Promise<{ success: boolean }> {
    return request<{ success: boolean }>(
      "/profile",
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
      true,
    );
  },
};
