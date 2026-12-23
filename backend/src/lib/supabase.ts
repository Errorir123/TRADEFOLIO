import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getEnv } from "../config/env.js";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

/**
 * Custom fetch wrapper ensuring new `sb_publishable_` / `sb_secret_` keys
 * are sent via the `apikey` header without colliding with bearer auth headers.
 */
export function createSupabaseFetch(supabaseKey: string): typeof fetch {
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

export function createPublicSupabaseClient(): SupabaseClient {
  const { supabaseUrl, supabasePublishableKey } = getEnv();
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Journal connection unavailable.");
  }

  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: createSupabaseFetch(supabasePublishableKey),
    },
  });
}

export function createAuthedSupabaseClient(token: string): SupabaseClient {
  const { supabaseUrl, supabasePublishableKey } = getEnv();
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "Missing Supabase environment variable(s): SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY.",
    );
  }

  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: createSupabaseFetch(supabasePublishableKey),
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}
