import pg from "pg";
import { createLogger } from "@nela/core";
import type { EmbeddingProvider } from "@nela/core";
import {
  CREATE_EXTENSION_SQL,
  CREATE_EMBEDDINGS_TABLE_SQL,
  CREATE_ERROR_CORRECTIONS_TABLE_SQL,
  CREATE_EMBEDDING_INDEX_SQL,
} from "./schema.js";

const log = createLogger("memory-store");

/** A row returned from a cosine‐similarity query. */
export interface MemoryQueryResult {
  id: string;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
}

/** A stored error correction record. */
export interface ErrorCorrectionResult {
  id: string;
  errorSignature: string;
  fixApplied: string;
  context: Record<string, unknown>;
  timestamp: Date;
}

/**
 * Postgres + pgvector backed memory store.
 * Supports embedding storage, cosine similarity search, and error correction tracking.
 */
export class MemoryStore {
  private pool: pg.Pool;
  private embeddingProvider: EmbeddingProvider | undefined;

  /**
   * @param connectionString - Postgres connection string.
   * @param embeddingProvider - Optional pluggable embedding provider.
   */
  constructor(connectionString: string, embeddingProvider?: EmbeddingProvider) {
    this.pool = new pg.Pool({ connectionString });
    this.embeddingProvider = embeddingProvider;
    log.info("MemoryStore created");
  }

  /**
   * Initialize the database schema: create pgvector extension, tables, and indexes.
   */
  async initialize(): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query(CREATE_EXTENSION_SQL);
      await client.query(CREATE_EMBEDDINGS_TABLE_SQL);
      await client.query(CREATE_ERROR_CORRECTIONS_TABLE_SQL);
      await client.query(CREATE_EMBEDDING_INDEX_SQL);
      log.info("Database schema initialized");
    } finally {
      client.release();
    }
  }

  /**
   * Store a text embedding in the database.
   * @param content - The text content that was embedded.
   * @param vector - The embedding vector (number array).
   * @param metadata - Optional metadata to store alongside the embedding.
   * @returns The UUID of the stored record.
   */
  async store(
    content: string,
    vector: number[],
    metadata: Record<string, unknown> = {},
  ): Promise<string> {
    const vectorStr = `[${vector.join(",")}]`;
    const result = await this.pool.query<{ id: string }>(
      `INSERT INTO embeddings (content, vector, metadata) VALUES ($1, $2::vector, $3) RETURNING id`,
      [content, vectorStr, JSON.stringify(metadata)],
    );
    const id = result.rows[0]?.id;
    if (!id) throw new Error("Failed to store embedding: no ID returned");
    log.debug({ id }, "Embedding stored");
    return id;
  }

  /**
   * Store content by auto-generating the embedding via the configured provider.
   * @param content - Text to embed and store.
   * @param metadata - Optional metadata.
   * @returns The UUID of the stored record.
   */
  async storeWithAutoEmbed(
    content: string,
    metadata: Record<string, unknown> = {},
  ): Promise<string> {
    if (!this.embeddingProvider) {
      throw new Error("No EmbeddingProvider configured for auto-embedding");
    }
    const vector = await this.embeddingProvider.embed(content);
    return this.store(content, vector, metadata);
  }

  /**
   * Query for the most similar embeddings using cosine similarity.
   * @param vector - Query vector.
   * @param topK - Maximum number of results.
   * @returns Ranked list of similar items with similarity scores.
   */
  async query(vector: number[], topK = 5): Promise<MemoryQueryResult[]> {
    const vectorStr = `[${vector.join(",")}]`;
    const result = await this.pool.query<{
      id: string;
      content: string;
      metadata: Record<string, unknown>;
      similarity: number;
    }>(
      `SELECT id, content, metadata, 1 - (vector <=> $1::vector) AS similarity
       FROM embeddings
       ORDER BY vector <=> $1::vector
       LIMIT $2`,
      [vectorStr, topK],
    );
    log.debug({ topK, results: result.rows.length }, "Memory query completed");
    return result.rows;
  }

  /**
   * Record an error fix for the self-correction system.
   * @param errorSignature - Unique signature identifying the error type.
   * @param fixApplied - Description of the fix that resolved the error.
   * @param context - Additional context about when/how the error occurred.
   */
  async recordErrorFix(
    errorSignature: string,
    fixApplied: string,
    context: Record<string, unknown> = {},
  ): Promise<string> {
    const result = await this.pool.query<{ id: string }>(
      `INSERT INTO error_corrections (error_signature, fix_applied, context) VALUES ($1, $2, $3) RETURNING id`,
      [errorSignature, fixApplied, JSON.stringify(context)],
    );
    const id = result.rows[0]?.id;
    if (!id) throw new Error("Failed to record error fix: no ID returned");
    log.info({ id, errorSignature }, "Error correction recorded");
    return id;
  }

  /**
   * Retrieve self-correction hints for a given error signature.
   * @param errorSignature - The error signature to look up.
   * @param topK - Maximum number of hints to return.
   * @returns Matching error corrections ordered by recency.
   */
  async getSelfCorrectionHints(
    errorSignature: string,
    topK = 3,
  ): Promise<ErrorCorrectionResult[]> {
    const result = await this.pool.query<{
      id: string;
      error_signature: string;
      fix_applied: string;
      context: Record<string, unknown>;
      timestamp: Date;
    }>(
      `SELECT id, error_signature, fix_applied, context, timestamp
       FROM error_corrections
       WHERE error_signature ILIKE $1
       ORDER BY timestamp DESC
       LIMIT $2`,
      [`%${errorSignature}%`, topK],
    );

    return result.rows.map((row) => ({
      id: row.id,
      errorSignature: row.error_signature,
      fixApplied: row.fix_applied,
      context: row.context,
      timestamp: row.timestamp,
    }));
  }

  /**
   * Prune stale embeddings older than the given TTL.
   * @param ttlDays - Remove records older than this many days.
   * @returns Number of records deleted.
   */
  async pruneStale(ttlDays: number): Promise<number> {
    const result = await this.pool.query(
      `DELETE FROM embeddings WHERE created_at < NOW() - INTERVAL '1 day' * $1`,
      [ttlDays],
    );
    const count = result.rowCount ?? 0;
    log.info({ ttlDays, deleted: count }, "Stale embeddings pruned");
    return count;
  }

  /** Close the connection pool. */
  async close(): Promise<void> {
    await this.pool.end();
    log.info("MemoryStore closed");
  }
}
