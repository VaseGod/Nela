/**
 * seed-memory.ts — Populate initial memory embeddings for bootstrapping.
 *
 * Usage: npx tsx scripts/seed-memory.ts
 */

import { config } from "dotenv";
config();

import { MemoryStore } from "@nela/memory";
import { createLogger } from "@nela/core";

const log = createLogger("seed-memory");

/** Starter knowledge to bootstrap the memory system. */
const SEED_DATA = [
  {
    content: "Nela is an autonomous multi-agent orchestration framework.",
    metadata: { source: "system", category: "overview" },
  },
  {
    content:
      "The orchestrator decomposes tasks into subtasks and assigns them to specialized agents: retriever, executor, and validator.",
    metadata: { source: "system", category: "architecture" },
  },
  {
    content:
      "The memory system uses Postgres with pgvector for storing and querying text embeddings via cosine similarity.",
    metadata: { source: "system", category: "memory" },
  },
  {
    content:
      "Error corrections are stored and retrieved to enable self-correction on repeated failures.",
    metadata: { source: "system", category: "self-correction" },
  },
  {
    content:
      "Skill files (.skill) are JSON documents that describe replayable UI workflows captured by the screen agent.",
    metadata: { source: "system", category: "os-agent" },
  },
];

async function main(): Promise<void> {
  const pgConnStr = process.env["PG_CONNECTION_STRING"];
  if (!pgConnStr) {
    log.error("PG_CONNECTION_STRING not set. Aborting.");
    process.exit(1);
  }

  const store = new MemoryStore(pgConnStr);
  await store.initialize();

  log.info(`Seeding ${SEED_DATA.length} records...`);

  for (const item of SEED_DATA) {
    // Generate a simple random vector as placeholder
    // In production, use an EmbeddingProvider
    const dims = parseInt(process.env["VECTOR_DIMENSIONS"] ?? "768", 10);
    const vector = Array.from({ length: dims }, () => Math.random() * 2 - 1);

    await store.store(item.content, vector, item.metadata);
    log.info({ content: item.content.slice(0, 60) }, "Seeded");
  }

  await store.close();
  log.info("✅ Memory seeded successfully");
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  log.error({ error: msg }, "Seed failed");
  process.exit(1);
});
