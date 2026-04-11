import type { Command } from "commander";

/**
 * `agent memory query <text>` — Query the memory store.
 */
export function registerMemoryCommand(program: Command): void {
  const memory = program
    .command("memory")
    .description("Memory store operations");

  memory
    .command("query")
    .description("Query the memory store for similar content")
    .argument("<text>", "Search text")
    .option("-k, --top-k <number>", "Number of results", "5")
    .action(async (text: string, options: { topK: string }) => {
      const { default: chalk } = await import("chalk");
      const { default: ora } = await import("ora");
      const { MemoryStore } = await import("@nela/memory");

      const spinner = ora("Querying memory...").start();

      try {
        const pgConnStr = process.env["PG_CONNECTION_STRING"];
        if (!pgConnStr) {
          spinner.fail(chalk.red("PG_CONNECTION_STRING not set"));
          process.exit(1);
        }

        const store = new MemoryStore(pgConnStr);
        await store.initialize();

        // Note: In production you'd embed the text first via EmbeddingProvider
        // For now, show the query intent
        console.log(chalk.dim(`\nQuery: "${text}"`));
        console.log(chalk.dim(`Top-K: ${options.topK}`));
        console.log(
          chalk.yellow(
            "\n⚠ Direct vector query requires an EmbeddingProvider.",
          ),
        );
        console.log(
          chalk.dim(
            "Configure EMBEDDING_MODEL in .env and provide an EmbeddingProvider.",
          ),
        );

        await store.close();
        spinner.succeed("Done");
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        spinner.fail(chalk.red(`Memory query failed: ${msg}`));
        process.exit(1);
      }
    });

  memory
    .command("prune")
    .description("Remove stale memory records")
    .option("--ttl <days>", "TTL in days", "90")
    .action(async (options: { ttl: string }) => {
      const { default: chalk } = await import("chalk");
      const { default: ora } = await import("ora");
      const { MemoryStore } = await import("@nela/memory");

      const spinner = ora("Pruning stale memory...").start();

      try {
        const pgConnStr = process.env["PG_CONNECTION_STRING"];
        if (!pgConnStr) {
          spinner.fail(chalk.red("PG_CONNECTION_STRING not set"));
          process.exit(1);
        }

        const store = new MemoryStore(pgConnStr);
        await store.initialize();

        const deleted = await store.pruneStale(parseInt(options.ttl, 10));
        await store.close();

        spinner.succeed(chalk.green(`Pruned ${deleted} stale records`));
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        spinner.fail(chalk.red(`Prune failed: ${msg}`));
        process.exit(1);
      }
    });
}
