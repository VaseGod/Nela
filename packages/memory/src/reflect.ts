import { createLogger } from "@nela/core";
import type { ChatMessage } from "@nela/core";
import type { ModelServer } from "@nela/model-server";
import type { MemoryStore } from "./memory-store.js";

const log = createLogger("reflect");

/**
 * Self-correction reflection loop.
 *
 * 1. Runs a task via ModelServer
 * 2. On failure, queries memory for prior corrections
 * 3. Retries with self-correction hints injected into the prompt
 * 4. Stores the successful fix for future use
 *
 * @param task - The task description to execute.
 * @param modelServer - ModelServer instance for LLM calls.
 * @param memoryStore - MemoryStore instance for self-correction history.
 * @param maxRetries - Maximum number of retry attempts.
 * @returns The successful response string.
 */
export async function reflect(
  task: string,
  modelServer: ModelServer,
  memoryStore: MemoryStore,
  maxRetries = 3,
): Promise<string> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content: "You are a precise task executor. Complete the task accurately.",
    },
    { role: "user", content: task },
  ];

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      log.info({ attempt, task: task.slice(0, 100) }, "Reflect attempt");

      const response = await modelServer.complete(messages);

      // If this was a retry (attempt > 0), store the fix
      if (attempt > 0) {
        const errorSig = messages
          .filter(
            (m) => m.role === "system" && m.content.includes("Previous error"),
          )
          .map((m) => m.content)
          .join("\n");

        await memoryStore.recordErrorFix(
          errorSig.slice(0, 255),
          response.slice(0, 1000),
          { task, attempt },
        );
        log.info({ attempt }, "Self-correction fix stored");
      }

      return response;
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      log.warn({ attempt, error: errorMsg }, "Reflect attempt failed");

      if (attempt >= maxRetries) {
        throw new Error(
          `Reflect failed after ${maxRetries} retries: ${errorMsg}`,
        );
      }

      // Query for self-correction hints
      const hints = await memoryStore.getSelfCorrectionHints(errorMsg);
      const hintText =
        hints.length > 0
          ? hints.map((h) => `- Fix: ${h.fixApplied}`).join("\n")
          : "No prior corrections found.";

      // Inject correction context
      messages.push({
        role: "system",
        content: `Previous error: ${errorMsg}\n\nSelf-correction hints from memory:\n${hintText}\n\nPlease retry the task, avoiding the previous error.`,
      });
    }
  }

  // TypeScript requires this — logically unreachable
  throw new Error("Reflect: unreachable");
}
