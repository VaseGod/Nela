# Phase 1 — Model Server + Memory

## Model Server

### Design Goals
- Single interface across 5 LLM providers
- Streaming-first (`AsyncGenerator<string>`) with non-streaming convenience method
- Daily token budget enforcement
- Zero hardcoded secrets — all config via env/zod

### Provider Support

| Provider | Base URL Pattern | Notes |
|----------|-----------------|-------|
| Ollama | `http://localhost:11434/v1` | Auto-appends `/v1` |
| vLLM | `http://localhost:8000/v1` | Auto-appends `/v1` |
| LiteLLM | `http://localhost:4000` | OpenAI-compatible proxy |
| OpenAI | `https://api.openai.com/v1` | Direct API |
| Anthropic | `https://api.anthropic.com` | Via OpenAI SDK adapter |

### Docker

- `vllm.Dockerfile` — Multi-stage build targeting Hopper GPUs with mxfp4 quantization
- `litellm.Dockerfile` — Multi-stage Python 3.11 slim build

## Memory System

### Schema

**embeddings**
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key (auto-generated) |
| content | TEXT | Original text content |
| vector | vector | pgvector embedding |
| metadata | JSONB | Arbitrary metadata |
| created_at | TIMESTAMPTZ | Record creation time |

**error_corrections**
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| error_signature | TEXT | Error pattern identifier |
| fix_applied | TEXT | Description of the fix |
| context | JSONB | Additional context |
| timestamp | TIMESTAMPTZ | When the fix was applied |

### Self-Correction Loop (reflect.ts)

```
Task → LLM Call → Error?
  ├── No → Return result
  └── Yes → Query error_corrections for hints
           → Inject hints into system prompt
           → Retry LLM call
           → Success? → Store correction for future use
```

### Embedding Provider

The memory system uses a **pluggable `EmbeddingProvider` interface**:

```typescript
interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
  readonly dimensions: number;
}
```

Users can implement this with any embedding service (OpenAI, local models, etc.).
