import type { Command } from "commander";
import { configFromEnv, ModelServer } from "@nela/model-server";
import { MessageBus, createLogger } from "@nela/core";
import { MemoryStore } from "@nela/memory";
import { Orchestrator, createStatusServer } from "@nela/orchestrator";

const log = createLogger("cli:serve");

/**
 * `agent serve` — Start the model server, orchestrator, and status endpoint.
 */
export function registerServeCommand(program: Command): void {
  program
    .command("serve")
    .description("Start the Nela orchestrator and status server")
    .option("-p, --port <number>", "Status server port", "3100")
    .action(async (options: { port: string }) => {
      const { default: chalk } = await import("chalk");
      const { default: ora } = await import("ora");

      console.log(chalk.bold.cyan("\n🤖 Nela Agent Server\n"));

      const spinner = ora("Initializing...").start();

      try {
        // Initialize model server
        const modelConfig = configFromEnv();
        const modelServer = new ModelServer(modelConfig);
        spinner.text = "Model server ready";

        // Initialize memory
        const pgConnStr = process.env["PG_CONNECTION_STRING"];
        let memoryStore: MemoryStore;
        if (pgConnStr) {
          memoryStore = new MemoryStore(pgConnStr);
          await memoryStore.initialize();
          spinner.text = "Memory store ready";
        } else {
          // Create a dummy store that won't connect
          memoryStore = new MemoryStore("postgresql://localhost:5432/nela");
          log.warn("No PG_CONNECTION_STRING — memory features limited");
        }

        // Initialize orchestrator
        const bus = new MessageBus();
        const orchestrator = new Orchestrator(bus, modelServer, memoryStore);

        // Start status server
        const port = parseInt(options.port, 10);
        const { start } = createStatusServer(orchestrator, port);
        start();

        spinner.succeed(chalk.green("Nela agent server running"));
        console.log(chalk.dim(`  Status: http://localhost:${port}/status`));
        console.log(chalk.dim(`  Health: http://localhost:${port}/health`));
        console.log(
          chalk.dim(`  Model:  ${modelConfig.model} (${modelConfig.provider})`),
        );
        console.log(chalk.dim(`\nPress Ctrl+C to stop\n`));

        // Keep process alive
        process.on("SIGINT", async () => {
          console.log(chalk.yellow("\nShutting down..."));
          await memoryStore.close();
          process.exit(0);
        });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        spinner.fail(chalk.red(`Failed to start: ${msg}`));
        process.exit(1);
      }
    });
}
