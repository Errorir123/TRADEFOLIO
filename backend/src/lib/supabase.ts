import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getEnv } from "../config/env.js";
import { createSupabaseFetch } from "../../../shared/supabase-fetch.mjs";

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
