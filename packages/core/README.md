# @nela/core

Core interfaces, types, and base classes for the Nela multi-agent orchestration framework.

## Key Exports

- **`Agent`** — Interface that every agent must implement
- **`A2AMessage`** — Agent-to-agent message schema (zod-validated)
- **`BaseAgent`** — Abstract class with bus subscription, error boundary, and logging
- **`MessageBus`** — EventEmitter-backed publish/subscribe message bus
- **`ModelConfig`** — Zod schema for model server configuration
- **`EmbeddingProvider`** — Pluggable interface for vector embeddings
- **`createLogger`** — Pino logger factory

## Usage

```typescript
import { BaseAgent, MessageBus, type A2AMessage } from "@nela/core";

const bus = new MessageBus();

class MyAgent extends BaseAgent {
  protected async execute(input: unknown): Promise<unknown> {
    // Your agent logic here
    return { result: "done" };
  }
}

const agent = new MyAgent("my-agent", "executor", bus);
await agent.run({ task: "do something" });
```
