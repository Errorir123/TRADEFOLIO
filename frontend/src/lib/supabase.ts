import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function safeLocalStorage(): Storage | undefined {
  try {
    const storage = window.localStorage;
    storage.getItem("__tradefolio_storage_probe__");
    return storage;
  } catch {
    return undefined;
  }
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request
        ? input.headers
        : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (
      isNewSupabaseApiKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (client) return client;

  const url =
    import.meta.env.VITE_SUPABASE_URL ??
    "https://c--883b876f-18ee-4b02-bd34-7256e74c6a12-prod.lovable.cloud";
  const key =
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    "sb_publishable_HJZNhgYDXZvsikUu_4NmPQ_L8xJhqhQ";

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
