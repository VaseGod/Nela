# @nela/orchestrator

Central orchestration engine that decomposes tasks, spawns agents, and aggregates results.

## Architecture

```
User Task → Orchestrator → Decompose (via LLM)
                         → Spawn Agents:
                           ├── RetrieverAgent (memory + web)
                           ├── ExecutorAgent (sandboxed subprocess)
                           └── ValidatorAgent (schema + assertions)
                         → Aggregate Results
                         → Retry with reflect on failure
```

## Agents

| Agent | Role | Description |
|-------|------|-------------|
| `RetrieverAgent` | retriever | Queries MemoryStore + optional web fetch |
| `ExecutorAgent` | executor | Runs code in sandboxed child_process.fork |
| `ValidatorAgent` | validator | Schema/assertion checks on output |

## Status Server

The orchestrator exposes an Express `/status` endpoint:

```json
{
  "ok": true,
  "uptime": 123.45,
  "activeAgents": 2,
  "totalTasks": 10,
  "errorCount": 1,
  "errorRate": 0.1
}
```
