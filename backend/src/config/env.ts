import "dotenv/config";

export interface BackendEnv {
  port: number;
  corsOrigin: string;
  supabaseUrl: string;
  supabasePublishableKey: string;
}

export function getEnv(): BackendEnv {
  const supabaseUrl =
    process.env.SUPABASE_URL ??
    "https://c--883b876f-18ee-4b02-bd34-7256e74c6a12-prod.lovable.cloud";
  const supabasePublishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ??
    "sb_publishable_HJZNhgYDXZvsikUu_4NmPQ_L8xJhqhQ";

  return {
    port: Number(process.env.PORT ?? 3001),
    corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
    supabaseUrl,
    supabasePublishableKey,
  };
}
