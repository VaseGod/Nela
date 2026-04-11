# @nela/cli

Command-line interface for the Nela orchestration framework.

## Commands

| Command | Description |
|---------|-------------|
| `agent init` | Initialize a new Nela project |
| `agent serve` | Start the orchestrator + status server |
| `agent run <task>` | Execute a task through the agent pipeline |
| `agent memory query <text>` | Query the memory store |
| `agent memory prune` | Remove stale memory records |
| `agent skill record` | Record a new screen skill |
| `agent skill run <file>` | Execute a .skill file |
| `agent status` | Check running agent status |

## Usage

```bash
# Initialize a project
agent init

# Start the server
agent serve --port 3100

# Run a task
agent run "summarize latest PRs"

# Check status
agent status
```
