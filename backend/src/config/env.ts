import "dotenv/config";

export interface BackendEnv {
  port: number;
  corsOrigin: string;
  supabaseUrl: string;
  supabasePublishableKey: string;
}

export function getEnv(): BackendEnv {
  return {
    port: Number(process.env.PORT ?? 3001),
    corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
    supabaseUrl: process.env.SUPABASE_URL ?? "",
    supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY ?? "",
  };
}
