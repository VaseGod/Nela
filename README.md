<div align="center">

# 🧠 Nela

**Autonomous Multi-Agent Orchestration Framework**

[![CI](https://github.com/YOUR_USERNAME/nela/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_USERNAME/nela/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)](https://www.typescriptlang.org)

*Decompose complex tasks into subtasks. Delegate to specialized agents. Self-correct from failures.*
*Nela is an autonomous multi-agent orchestration framework built with Node.js and TypeScript. It is designed to handle complex workflows by decomposing tasks into manageable subtasks, delegating them to specialized agents, and automatically self-correcting upon failure. Nela's architecture includes a unified Model Server (supporting providers like Ollama, OpenAI, and Anthropic), a vector-based memory system using Postgres, and a dedicated OS Agent for recording and replaying UI interactions via nut-js. Everything is tied together and managed through a comprehensive command-line interface.*

</div>

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       CLI (agent)                           │
│  init │ serve │ run │ memory │ skill │ status               │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐    ┌───────────────────────────────────┐  │
│  │ Model Server  │    │         Orchestrator              │  │
│  │ (5 providers) │◄──▶│  Retriever · Executor · Validator │  │
│  └──────────────┘    └───────────────────────────────────┘  │
│                                                             │
│  ┌──────────────┐    ┌───────────────────────────────────┐  │
│  │    Memory     │    │          OS Agent                 │  │
│  │ Postgres +    │    │  Screen capture → .skill files    │  │
│  │ pgvector      │    │  Replay via nut-js               │  │
│  └──────────────┘    └───────────────────────────────────┘  │
│                                                             │
│  ┌───── Message Bus (EventEmitter A2A Protocol) ─────────┐  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Prerequisites

| Tool | Version | Required |
|------|---------|----------|
| Node.js | ≥ 20 | ✅ |
| pnpm | ≥ 9 | ✅ |
| Docker | Latest | Optional |
| Python | ≥ 3.11 | Optional |

## Quickstart

```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/nela.git
cd nela

# 2. Install
pnpm install

# 3. Build
pnpm build

# 4. Configure
cp .env.example .env
# Edit .env with your model provider settings

# 5. Start infrastructure (postgres + model server)
docker compose -f infra/docker/docker-compose.yml up -d

# 6. Start the agent
pnpm --filter @nela/cli exec agent serve

# 7. Run a task
pnpm --filter @nela/cli exec agent run "summarize latest PRs"
```

## Project Structure

```
nela/
├── packages/
│   ├── core/           # Types, BaseAgent, MessageBus, Logger
│   ├── model-server/   # Unified LLM client (5 providers)
│   ├── memory/         # Postgres + pgvector store
│   ├── orchestrator/   # Task decomposition + agent spawning
│   ├── os-agent/       # Screen recording + skill replay
│   └── cli/            # Commander-based CLI
├── infra/
│   ├── docker/         # Compose, Dockerfiles, LiteLLM config
│   ├── k8s/            # Monarch Job + RBAC
│   └── terraform/      # Optional GKE provisioning
├── scripts/
│   ├── setup.sh        # One-command setup
│   ├── seed-memory.ts  # Bootstrap memory with starter data
│   └── daemon.ts       # Background maintenance loop
├── docs/               # Architecture, phase docs, API reference
└── .github/workflows/  # CI + Python lint
```

## Configuration

All configuration is via environment variables. See [`.env.example`](.env.example) for the full list:

| Variable | Default | Description |
|----------|---------|-------------|
| `MODEL_PROVIDER` | `ollama` | LLM provider: ollama, vllm, litellm, openai, anthropic |
| `MODEL_BASE_URL` | `http://localhost:11434` | Provider API URL |
| `MODEL_NAME` | `gemma3:4b` | Model identifier |
| `MODEL_API_KEY` | — | API key (required for cloud providers) |
| `PG_CONNECTION_STRING` | — | Postgres connection string |
| `LOG_LEVEL` | `info` | Logging level |
| `MEMORY_TTL_DAYS` | `90` | Auto-prune threshold |

## CLI Commands

```
agent init                  # Initialize a new project
agent serve [--port 3100]   # Start orchestrator + status server
agent run <task>            # Execute a task end-to-end
agent memory query <text>   # Query the memory store
agent memory prune          # Remove stale records
agent skill record          # Record a screen skill
agent skill run <file>      # Replay a .skill file
agent status                # Check running agent status
```

## Phase Roadmap

| Phase | Status | Description |
|-------|--------|-------------|
| 1. Model Server + Memory | ✅ Complete | Multi-provider LLM client, pgvector memory, self-correction |
| 2. Orchestrator + Agents | ✅ Complete | Task decomposition, agent spawning, validation |
| 3. OS Agent | ✅ Complete | Screen recording, skill files, nut-js replay |
| 4. CLI + GitHub | ✅ Complete | Full CLI, CI/CD, docs, Docker |

## Development

```bash
# Run tests
pnpm test

# Build all packages
pnpm build

# Format code
pnpm format

# Check formatting
pnpm format:check
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

[MIT](LICENSE) © 2024 Nela Contributors
