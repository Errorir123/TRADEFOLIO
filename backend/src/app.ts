import cors from "cors";
import express from "express";
import { getEnv } from "./config/env.js";
import { createJournalRouter } from "./routes/journal.js";

export function createApp() {
  const { corsOrigin } = getEnv();
  const app = express();

  app.use(
    cors({
      origin: corsOrigin.split(",").map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "2mb" }));
  app.use("/api", createJournalRouter());
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message =
      err instanceof SyntaxError
        ? "Invalid JSON request body."
        : "An unexpected server error occurred.";
    res.status(400).json({ error: message });
  });

  return app;
}
