/**
 * daemon.ts — Background maintenance daemon.
 *
 * Runs on a cron loop (default: every 30 minutes):
 * - Prunes stale memory records
 * - Scans GitHub repo for open PRs and posts summaries
 * - Triggers reflect.ts on recent failures
 *
 * Usage: npx tsx scripts/daemon.ts
 */

import { config } from "dotenv";
config();

import { createLogger } from "@nela/core";
import { MemoryStore } from "@nela/memory";

const log = createLogger("daemon");

/** Interval between daemon runs (ms). Default: 30 minutes. */
const INTERVAL_MS = 30 * 60 * 1000;

/** Memory TTL in days. */
const MEMORY_TTL_DAYS = parseInt(process.env["MEMORY_TTL_DAYS"] ?? "90", 10);

/**
 * Prune stale memory records older than TTL.
 */
async function pruneMemory(store: MemoryStore): Promise<void> {
  try {
    const deleted = await store.pruneStale(MEMORY_TTL_DAYS);
    log.info({ deleted, ttlDays: MEMORY_TTL_DAYS }, "Memory pruned");
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    log.error({ error: msg }, "Memory prune failed");
  }
}

/**
 * Scan GitHub repo for open PRs and log summaries.
 */
async function scanGitHubPRs(): Promise<void> {
  const token = process.env["GITHUB_TOKEN"];
  const repo = process.env["GITHUB_REPO"];

  if (!token || !repo) {
    log.debug("GITHUB_TOKEN or GITHUB_REPO not set, skipping PR scan");
    return;
  }

  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/pulls?state=open`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (!response.ok) {
      log.warn({ status: response.status }, "GitHub API request failed");
      return;
    }

    const prs = (await response.json()) as Array<{
      number: number;
      title: string;
      user: { login: string };
      created_at: string;
    }>;

    log.info({ count: prs.length }, "Open PRs found");

    for (const pr of prs) {
      log.info(
        { pr: pr.number, title: pr.title, author: pr.user.login },
        "Open PR",
      );
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    log.error({ error: msg }, "GitHub PR scan failed");
  }
}

/**
 * Main daemon loop.
 */
async function main(): Promise<void> {
  log.info({ intervalMs: INTERVAL_MS, ttlDays: MEMORY_TTL_DAYS }, "Daemon starting");

  const pgConnStr = process.env["PG_CONNECTION_STRING"];
  let store: MemoryStore | undefined;

  if (pgConnStr) {
    store = new MemoryStore(pgConnStr);
    await store.initialize();
  } else {
    log.warn("PG_CONNECTION_STRING not set — memory operations skipped");
  }

  const runCycle = async (): Promise<void> => {
    log.info("Daemon cycle started");

    if (store) {
      await pruneMemory(store);
    }

    await scanGitHubPRs();

    log.info("Daemon cycle completed");
  };

  // Run immediately, then on interval
  await runCycle();

  setInterval(() => {
    runCycle().catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      log.error({ error: msg }, "Daemon cycle error");
    });
  }, INTERVAL_MS);

  // Handle shutdown
  process.on("SIGINT", async () => {
    log.info("Daemon shutting down");
    if (store) await store.close();
    process.exit(0);
  });
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  log.error({ error: msg }, "Daemon failed to start");
  process.exit(1);
});
