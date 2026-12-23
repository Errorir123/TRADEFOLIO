import type { NextFunction, Request, Response } from "express";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuthedSupabaseClient } from "../lib/supabase.js";

export interface AuthenticatedContext {
  supabase: SupabaseClient;
  userId: string;
}

export interface AuthedRequest extends Request {
  auth?: AuthenticatedContext;
}

export async function requireSupabaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.status(401).json({ error: "Unauthorized: No authorization header provided" });
    return;
  }
  if (!authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized: Only Bearer tokens are supported" });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token || token.split(".").length !== 3) {
    res.status(401).json({ error: "Unauthorized: Invalid token" });
    return;
  }

  try {
    const supabase = createAuthedSupabaseClient(token);
    const { data, error } = await supabase.auth.getClaims(token);
    if (error || !data?.claims?.sub) {
      res.status(401).json({ error: "Unauthorized: Invalid token" });
      return;
    }

    req.auth = {
      supabase,
      userId: data.claims.sub,
    };
    next();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    res.status(401).json({ error: message });
  }
}
