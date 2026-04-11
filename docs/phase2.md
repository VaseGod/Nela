# Phase 2 — Orchestrator + Agents

## Orchestrator

The Orchestrator is the central coordinator:

1. **Decompose** — Sends task to LLM for subtask breakdown
2. **Spawn** — Creates specialized agents for each subtask
3. **Aggregate** — Collects results from all agents
4. **Reflect** — On failure, uses memory-based self-correction

### Agent Types

| Agent | Role | Execution Model |
|-------|------|-----------------|
| RetrieverAgent | Information gathering | MemoryStore query + web fetch |
| ExecutorAgent | Code/action execution | Sandboxed `child_process.fork()` |
| ValidatorAgent | Output verification | Zod schema + assertion checks |

### ExecutorAgent Sandboxing

Uses `child_process.fork()` instead of deprecated vm2:
- Timeout: 30 seconds (configurable)
- Isolated environment (`NODE_ENV=sandbox`)
- stdout/stderr capture
- Automatic temp file cleanup

## TS ↔ Python Bridge (Monarch)

For distributed workloads, the TypeScript orchestrator communicates with Python
Monarch workers via a Redis task queue:

```
┌─────────────────┐     Redis      ┌──────────────────┐
│  TS Orchestrator │ ──────────── │  Python Worker     │
│                 │   task queue   │  (Monarch Job)     │
│  Publishes task │ ◄──────────── │  Returns result    │
│  to Redis       │   result queue │  via Redis         │
└─────────────────┘               └──────────────────┘
```

### Task Queue Protocol

```json
// Task (TS → Python)
{
  "id": "uuid",
  "type": "compute",
  "payload": { ... },
  "timeout_ms": 30000,
  "published_at": "ISO-8601"
}

// Result (Python → TS)
{
  "task_id": "uuid",
  "status": "success" | "error",
  "result": { ... },
  "error_message": null,
  "completed_at": "ISO-8601"
}
```

### K8s Deployment

- `monarch-job.yaml` — Indexed Job with 4 parallel workers
- `monarch-rbac.yaml` — ServiceAccount with minimal permissions
- Workers pull from Redis queue and process independently
