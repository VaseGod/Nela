# Phase 3 — OS Agent + Skill System

## ScreenAgent

Records user interactions and analyzes them via a local vision model:

1. **Start Recording** — Creates session directory
2. **Process Frame** — Sends screenshot to vision model (Gemma via Ollama)
3. **Extract Step** — Parses vision model output into WorkflowStep
4. **Generate Skill** — Compiles steps into a validated .skill file

### Vision Model Integration

The ScreenAgent uses the ModelServer with a vision-capable model (e.g., Gemma 4 via Ollama)
to perform chain-of-thought analysis on screenshots:

```
Screenshot → Base64 → ModelServer.complete() → JSON WorkflowStep
```

## SkillFile Format

```json
{
  "name": "login-flow",
  "version": "1.0.0",
  "steps": [
    {
      "action": "navigate",
      "value": "https://app.example.com/login",
      "reasoning": "Need to navigate to the login page first"
    },
    {
      "action": "type",
      "target": "#email",
      "value": "user@example.com",
      "reasoning": "Filling in the email field"
    },
    {
      "action": "click",
      "target": "200,450",
      "reasoning": "Clicking the submit button"
    }
  ],
  "metadata": {
    "capturedAt": "2024-01-15T10:30:00Z",
    "model": "gemma3:4b",
    "platform": "darwin"
  }
}
```

## SkillExecutor

Replays .skill files using @nut-tree/nut-js for OS-level automation:

| Action | Implementation |
|--------|---------------|
| `click` | `mouse.setPosition() + mouse.click()` |
| `type` | `keyboard.type()` |
| `scroll` | `mouse.scrollDown()` |
| `wait` | `setTimeout()` |
| `navigate` | OS-level URL open |

### Graceful Degradation

If @nut-tree/nut-js is not installed (e.g., headless CI), the executor
falls back to simulation mode — logging each step without executing.

## Integration with Orchestrator

The SkillExecutor reports results back via A2AMessage:

```typescript
bus.publish({
  from: "skill-executor",
  to: "orchestrator",
  type: "result",
  payload: { skill: "login-flow", results: [...], success: true }
});
```
