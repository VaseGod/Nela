# @nela/memory

Postgres + pgvector backed memory system for the Nela orchestration framework.

## Features

- **Vector storage** — Store text embeddings with metadata
- **Cosine similarity search** — Fast nearest-neighbor queries via HNSW index
- **Self-correction** — Track error fixes and retrieve correction hints
- **Reflection loop** — Automatic retry with memory-augmented prompts
- **Pluggable embeddings** — Bring your own `EmbeddingProvider`

## Tables

| Table | Purpose |
|-------|---------|
| `embeddings` | Text + vector + metadata + timestamp |
| `error_corrections` | Error signature + fix applied + context |

## Usage

```typescript
import { MemoryStore } from "@nela/memory";

const store = new MemoryStore(process.env.PG_CONNECTION_STRING!);
await store.initialize();

// Store
await store.store("deployment guide", [0.1, 0.2, ...], { source: "docs" });

// Query
const results = await store.query([0.1, 0.2, ...], 5);

// Self-correction
await store.recordErrorFix("TypeError: x is undefined", "Added null check");
const hints = await store.getSelfCorrectionHints("TypeError");
```
