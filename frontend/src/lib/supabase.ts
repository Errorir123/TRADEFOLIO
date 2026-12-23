import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseFetch } from "../../../shared/supabase-fetch.mjs";

function safeLocalStorage(): Storage | undefined {
  try {
    const storage = window.localStorage;
    storage.getItem("__tradefolio_storage_probe__");
    return storage;
  } catch {
    return undefined;
  }
}

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to enable sign-in.",
    );
  }

  client = createClient(url, key, {
    global: { fetch: createSupabaseFetch(key) },
    auth: {
      storage: safeLocalStorage(),
      persistSession: true,
      autoRefreshToken: true,
    },
  });

  return client;
}
