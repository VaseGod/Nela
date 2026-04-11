# API Reference

## @nela/core

### MessageBus

```typescript
class MessageBus {
  publish(msg: A2AMessage): void;
  subscribe(agentId: string, handler: MessageHandler): void;
  unsubscribe(agentId: string, handler: MessageHandler): void;
  subscribeAll(handler: MessageHandler): void;
  unsubscribeAll(handler: MessageHandler): void;
  clear(): void;
}
```

### BaseAgent

```typescript
abstract class BaseAgent implements Agent {
  readonly id: string;
  readonly role: AgentRole;
  run(input: unknown): Promise<unknown>;
  onMessage(msg: A2AMessage): void;
  protected abstract execute(input: unknown): Promise<unknown>;
  protected reportResult(payload: unknown): void;
  destroy(): void;
}
```

### createLogger

```typescript
function createLogger(name: string, level?: string): pino.Logger;
```

---

## @nela/model-server

### ModelServer

```typescript
class ModelServer {
  constructor(config: unknown); // Zod-validated
  serve(messages: ChatMessage[], options?: ServeOptions): AsyncGenerator<string>;
  complete(messages: ChatMessage[], options?: ServeOptions): Promise<string>;
  get tokenUsage(): { used: number; remaining: number };
  get activeConfig(): Readonly<ModelServerConfig>;
}
```

### configFromEnv

```typescript
function configFromEnv(): ModelServerConfig;
```

---

## @nela/memory

### MemoryStore

```typescript
class MemoryStore {
  constructor(connectionString: string, embeddingProvider?: EmbeddingProvider);
  initialize(): Promise<void>;
  store(content: string, vector: number[], metadata?: Record<string, unknown>): Promise<string>;
  storeWithAutoEmbed(content: string, metadata?: Record<string, unknown>): Promise<string>;
  query(vector: number[], topK?: number): Promise<MemoryQueryResult[]>;
  recordErrorFix(errorSignature: string, fixApplied: string, context?: Record<string, unknown>): Promise<string>;
  getSelfCorrectionHints(errorSignature: string, topK?: number): Promise<ErrorCorrectionResult[]>;
  pruneStale(ttlDays: number): Promise<number>;
  close(): Promise<void>;
}
```

### reflect

```typescript
function reflect(
  task: string,
  modelServer: ModelServer,
  memoryStore: MemoryStore,
  maxRetries?: number,
): Promise<string>;
```

---

## @nela/orchestrator

### Orchestrator

```typescript
class Orchestrator extends BaseAgent {
  constructor(bus: MessageBus, modelServer: ModelServer, memoryStore: MemoryStore);
  decompose(task: string): Promise<Subtask[]>;
  get status(): { activeAgents: number; totalTasks: number; errorCount: number; errorRate: number };
}
```

### createStatusServer

```typescript
function createStatusServer(
  orchestrator: Orchestrator,
  port?: number,
): { app: express.Application; start: () => void };
```

---

## @nela/os-agent

### ScreenAgent

```typescript
class ScreenAgent {
  constructor(modelServer: ModelServer, recordingDir?: string);
  startRecording(path?: string): Promise<string>;
  stopRecording(): WorkflowStep[];
  processFrame(imagePath: string): Promise<WorkflowStep>;
  generateSkillFile(name: string): SkillFile;
  get isRecording(): boolean;
  get stepCount(): number;
}
```

### SkillExecutor

```typescript
class SkillExecutor {
  constructor(bus?: MessageBus);
  initialize(): Promise<boolean>;
  loadSkillFile(filePath: string): Promise<SkillFile>;
  replay(skill: SkillFile): Promise<StepResult[]>;
}
```

---

## @nela/cli

### Commands

| Command | Description |
|---------|-------------|
| `agent init` | Initialize project |
| `agent serve [--port]` | Start orchestrator |
| `agent run <task>` | Execute task |
| `agent memory query <text>` | Query memory |
| `agent memory prune [--ttl]` | Prune stale records |
| `agent skill record [--name]` | Record skill |
| `agent skill run <file>` | Run skill file |
| `agent status [--url]` | Check status |
