# @nela/model-server

Unified LLM client wrapping OpenAI-compatible APIs (vLLM, LiteLLM, Ollama, Anthropic, OpenAI).

## Features

- **Streaming** — `serve()` returns an `AsyncGenerator<string>` for real-time token streaming
- **Multi-provider** — Single interface across 5 providers
- **Token tracking** — Daily token budgets with auto-reset
- **Zod validation** — All config validated at construction time

## Usage

```typescript
import { ModelServer } from "@nela/model-server";

const server = new ModelServer({
  provider: "ollama",
  baseUrl: "http://localhost:11434",
  model: "gemma3:4b",
});

// Streaming
for await (const chunk of server.serve([{ role: "user", content: "Hello!" }])) {
  process.stdout.write(chunk);
}

// Non-streaming
const response = await server.complete([{ role: "user", content: "Hello!" }]);
```

## Docker

See `infra/docker/` for vLLM and LiteLLM Dockerfiles.
