import { BaseAgent, type MessageBus, createLogger } from "@nela/core";
import type { ModelServer } from "@nela/model-server";
import type { MemoryStore } from "@nela/memory";
import { reflect } from "@nela/memory";
import { RetrieverAgent } from "./agents/retriever.js";
import { ExecutorAgent } from "./agents/executor.js";
import { ValidatorAgent } from "./agents/validator.js";

const log = createLogger("orchestrator");

/** Subtask produced by task decomposition. */
interface Subtask {
  id: string;
  description: string;
  type: "retrieve" | "execute" | "validate";
}

/** Result of a complete orchestration run. */
export interface OrchestrationResult {
  success: boolean;
  output: unknown;
  subtaskResults: Array<{ subtaskId: string; result: unknown }>;
  errors: string[];
}

/**
 * Central orchestrator that decomposes tasks, spawns specialized agents,
 * aggregates results, and retries with self-correction on failure.
 */
export class Orchestrator extends BaseAgent {
  private readonly modelServer: ModelServer;
  private readonly memoryStore: MemoryStore;
  private activeAgents = new Map<string, BaseAgent>();
  private errorCount = 0;
  private taskCount = 0;

  constructor(
    bus: MessageBus,
    modelServer: ModelServer,
    memoryStore: MemoryStore,
  ) {
    super("orchestrator", "orchestrator", bus);
    this.modelServer = modelServer;
    this.memoryStore = memoryStore;
  }

  /**
   * Decompose a task into subtasks using the ModelServer.
   * @param task - Natural language task description.
   * @returns Array of subtasks to execute.
   */
  async decompose(task: string): Promise<Subtask[]> {
    log.info({ task: task.slice(0, 100) }, "Decomposing task");

    const prompt = `You are a task decomposition engine. Break the following task into subtasks.
Each subtask should be one of: retrieve (fetch information), execute (run code/action), validate (check results).
Respond with a JSON array of objects with fields: id (string), description (string), type (retrieve|execute|validate).
Respond ONLY with the JSON array, no other text.

Task: ${task}`;

    const response = await this.modelServer.complete([
      { role: "system", content: "You output only valid JSON arrays." },
      { role: "user", content: prompt },
    ]);

    try {
      const parsed: unknown = JSON.parse(response);
      if (!Array.isArray(parsed)) {
        throw new Error("Response is not an array");
      }
      return parsed as Subtask[];
    } catch {
      // Fallback: single execute subtask
      log.warn("Failed to parse decomposition, using single-task fallback");
      return [{ id: "task-1", description: task, type: "execute" }];
    }
  }

  /**
   * Execute the orchestration pipeline:
   * decompose → spawn agents → aggregate → retry on failure.
   */
  protected async execute(input: unknown): Promise<OrchestrationResult> {
    const task = typeof input === "string" ? input : JSON.stringify(input);
    this.taskCount++;

    log.info({ task: task.slice(0, 100) }, "Orchestration started");

    const subtasks = await this.decompose(task);
    const results: Array<{ subtaskId: string; result: unknown }> = [];
    const errors: string[] = [];

    for (const subtask of subtasks) {
      try {
        const result = await this.executeSubtask(subtask);
        results.push({ subtaskId: subtask.id, result });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        errors.push(`${subtask.id}: ${msg}`);
        this.errorCount++;
        log.warn({ subtaskId: subtask.id, error: msg }, "Subtask failed");
      }
    }

    // If there were errors, attempt reflection-based retry
    if (errors.length > 0 && results.length === 0) {
      log.info("All subtasks failed, attempting reflection retry");
      try {
        const reflectResult = await reflect(
          task,
          this.modelServer,
          this.memoryStore,
        );
        return {
          success: true,
          output: reflectResult,
          subtaskResults: [{ subtaskId: "reflect", result: reflectResult }],
          errors,
        };
      } catch (reflectError: unknown) {
        const msg =
          reflectError instanceof Error
            ? reflectError.message
            : String(reflectError);
        errors.push(`reflect: ${msg}`);
      }
    }

    const output = results.map((r) => r.result).join("\n");
    return {
      success: errors.length === 0,
      output,
      subtaskResults: results,
      errors,
    };
  }

  /**
   * Execute a single subtask by spawning the appropriate agent.
   */
  private async executeSubtask(subtask: Subtask): Promise<unknown> {
    switch (subtask.type) {
      case "retrieve": {
        const agent = new RetrieverAgent(
          subtask.id,
          this.bus,
          this.memoryStore,
          this.modelServer,
        );
        this.activeAgents.set(subtask.id, agent);
        try {
          return await agent.run(subtask.description);
        } finally {
          this.activeAgents.delete(subtask.id);
        }
      }
      case "execute": {
        const agent = new ExecutorAgent(subtask.id, this.bus);
        this.activeAgents.set(subtask.id, agent);
        try {
          return await agent.run(subtask.description);
        } finally {
          this.activeAgents.delete(subtask.id);
        }
      }
      case "validate": {
        const agent = new ValidatorAgent(subtask.id, this.bus);
        this.activeAgents.set(subtask.id, agent);
        try {
          return await agent.run(subtask.description);
        } finally {
          this.activeAgents.delete(subtask.id);
        }
      }
    }
  }

  /** Status metrics for the /status endpoint. */
  get status(): {
    activeAgents: number;
    totalTasks: number;
    errorCount: number;
    errorRate: number;
  } {
    return {
      activeAgents: this.activeAgents.size,
      totalTasks: this.taskCount,
      errorCount: this.errorCount,
      errorRate: this.taskCount > 0 ? this.errorCount / this.taskCount : 0,
    };
  }
}
