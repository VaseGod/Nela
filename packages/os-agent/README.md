# @nela/os-agent

OS-level screen automation agent for recording and replaying UI workflows.

## Features

- **Screen recording** — Capture frames and analyze via vision model (Gemma/Ollama)
- **Skill files** — Generate `.skill` JSON files from recorded workflows
- **Skill replay** — Execute `.skill` files via @nut-tree/nut-js
- **Simulation mode** — Works without nut-js for testing/CI

## Skill File Format

```json
{
  "name": "login-flow",
  "version": "1.0.0",
  "steps": [
    { "action": "navigate", "value": "https://example.com/login" },
    { "action": "type", "target": "#username", "value": "user@test.com" },
    { "action": "click", "target": "button#submit" },
    { "action": "wait", "value": "2000" }
  ],
  "metadata": {
    "capturedAt": "2024-01-01T00:00:00Z",
    "model": "gemma3:4b",
    "platform": "darwin"
  }
}
```

## Actions

| Action | Description |
|--------|-------------|
| `click` | Click at coordinates or element |
| `type` | Type text into focused element |
| `scroll` | Scroll down by N steps |
| `wait` | Wait for N milliseconds |
| `navigate` | Open URL |
