import express from "express";
import { createLogger } from "@nela/core";
import type { Orchestrator } from "./orchestrator.js";

const log = createLogger("status-server");

/**
 * Create an Express app exposing the /status endpoint.
 * @param orchestrator - The orchestrator instance to report status for.
 * @param port - Port to listen on (default: 3100).
 * @returns The Express app instance (for testing) and a start function.
 */
export function createStatusServer(
  orchestrator: Orchestrator,
  port = 3100,
): { app: express.Application; start: () => void } {
  const app = express();

  app.get("/status", (_req, res) => {
    const status = orchestrator.status;
    res.json({
      ok: true,
      uptime: process.uptime(),
      ...status,
    });
  });

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  const start = (): void => {
    app.listen(port, () => {
      log.info({ port }, "Status server listening");
    });
  };

  return { app, start };
}
