import type { Command } from "commander";
import { configFromEnv, ModelServer } from "@nela/model-server";
import { MessageBus } from "@nela/core";
import { MemoryStore } from "@nela/memory";
import { Orchestrator } from "@nela/orchestrator";

/**
 * `agent run <task>` — Execute a task through the orchestration pipeline.
 */
export function registerRunCommand(program: Command): void {
  program
    .command("run")
    .description("Run a task through the Nela orchestrator")
    .argument("<task>", "Task description in natural language")
    .option("--no-stream", "Disable streaming output")
    .action(async (task: string, _options: { stream: boolean }) => {
      const { default: chalk } = await import("chalk");
      const { default: ora } = await import("ora");

      console.log(chalk.bold.cyan(`\n🧠 Executing: "${task}"\n`));

      const spinner = ora("Setting up orchestrator...").start();

      try {
        const modelConfig = configFromEnv();
        const modelServer = new ModelServer(modelConfig);

        const pgConnStr = process.env["PG_CONNECTION_STRING"];
        const memoryStore = new MemoryStore(
          pgConnStr ?? "postgresql://localhost:5432/nela",
        );

        if (pgConnStr) {
          await memoryStore.initialize();
        }

        const bus = new MessageBus();
        const orchestrator = new Orchestrator(bus, modelServer, memoryStore);

        spinner.text = "Decomposing task...";

        const result = await orchestrator.run(task);

        spinner.stop();

        const orchResult = result as {
          success: boolean;
          output: unknown;
          errors: string[];
          subtaskResults: Array<{ subtaskId: string; result: unknown }>;
        };

        if (orchResult.success) {
          console.log(chalk.green("✅ Task completed successfully\n"));
          console.log(chalk.white(String(orchResult.output)));
        } else {
          console.log(chalk.yellow("⚠️  Task completed with errors\n"));
          console.log(chalk.white(String(orchResult.output)));
          console.log(chalk.red("\nErrors:"));
          for (const err of orchResult.errors) {
            console.log(chalk.red(`  • ${err}`));
          }
        }

        await memoryStore.close();
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        spinner.fail(chalk.red(`Task failed: ${msg}`));
        process.exit(1);
      }
    });
}
