/** SQL DDL for creating the memory schema. */

export const CREATE_EXTENSION_SQL = `CREATE EXTENSION IF NOT EXISTS vector;`;

export const CREATE_EMBEDDINGS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS embeddings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content     TEXT NOT NULL,
  vector      vector,
  metadata    JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
`;

export const CREATE_ERROR_CORRECTIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS error_corrections (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  error_signature TEXT NOT NULL,
  fix_applied     TEXT NOT NULL,
  context         JSONB DEFAULT '{}',
  timestamp       TIMESTAMPTZ DEFAULT NOW()
);
`;

/** Create a cosine similarity index for fast nearest-neighbor queries. */
export const CREATE_EMBEDDING_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_embeddings_vector
  ON embeddings USING hnsw (vector vector_cosine_ops);
`;
