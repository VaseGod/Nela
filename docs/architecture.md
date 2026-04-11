# Nela Architecture

## System Overview

Nela is an autonomous multi-agent orchestration framework that decomposes complex tasks
into subtasks and delegates them to specialized agents.

```
┌─────────────────────────────────────────────────────────────────┐
│                          CLI (agent)                            │
│  init │ serve │ run │ memory │ skill │ status                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐    ┌─────────────────────────────────────┐    │
│  │  Model Server │    │          Orchestrator               │    │
│  │              │    │  ┌───────────┐ ┌──────────────────┐ │    │
│  │  ┌─────────┐ │    │  │ Retriever │ │    Executor      │ │    │
│  │  │ OpenAI  │ │◄───┤  │   Agent   │ │ (sandboxed fork) │ │    │
│  │  │ Client  │ │    │  └───────────┘ └──────────────────┘ │    │
│  │  └─────────┘ │    │  ┌───────────┐                      │    │
│  │  ┌─────────┐ │    │  │ Validator │  Status Server       │    │
│  │  │ Token   │ │    │  │   Agent   │  GET /status         │    │
│  │  │ Tracker │ │    │  └───────────┘                      │    │
│  │  └─────────┘ │    └─────────────────────────────────────┘    │
│  └──────────────┘                                               │
│                                                                 │
│  ┌──────────────┐    ┌─────────────────────────────────────┐    │
│  │    Memory     │    │           OS Agent                  │    │
│  │              │    │  ┌──────────┐  ┌─────────────────┐  │    │
│  │  Postgres +  │    │  │  Screen  │  │  Skill Executor  │  │    │
│  │  pgvector    │    │  │  Agent   │  │  (nut-js)        │  │    │
│  │              │    │  └──────────┘  └─────────────────┘  │    │
│  │  Embeddings  │    │                                     │    │
│  │  Error Fixes │    │  .skill files                       │    │
│  │  Reflection  │    └─────────────────────────────────────┘    │
│  └──────────────┘                                               │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    Message Bus                            │   │
│  │              EventEmitter (A2A Messages)                  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘

External:
  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐
  │ Ollama │  │  vLLM  │  │OpenAI  │  │Anthropic│
  └────────┘  └────────┘  └────────┘  └────────┘
```

## Package Dependency Graph

```
@nela/cli
  └── @nela/orchestrator
        ├── @nela/model-server
        │     └── @nela/core
        ├── @nela/memory
        │     └── @nela/core
        └── @nela/core
  └── @nela/os-agent
        ├── @nela/model-server
        └── @nela/core
```

## Communication

Agents communicate via the **MessageBus** using typed **A2AMessage** objects:

| Field | Type | Description |
|-------|------|-------------|
| `from` | string | Sender agent ID |
| `to` | string | Recipient agent ID |
| `type` | enum | `task`, `result`, `error`, `heartbeat` |
| `payload` | unknown | Validated by receiver |
| `timestamp` | Date | Message creation time |

## Data Flow

1. User submits task via CLI (`agent run`)
2. Orchestrator decomposes task via LLM
3. Subtasks dispatched to Retriever/Executor/Validator agents
4. Results aggregated by Orchestrator
5. On failure: reflect → query memory for corrections → retry
6. Final result returned to CLI
