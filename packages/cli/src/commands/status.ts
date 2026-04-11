import type { Command } from "commander";

/**
 * `agent status` — Fetch status from a running orchestrator.
 */
export function registerStatusCommand(program: Command): void {
  program
    .command("status")
    .description("Check the status of a running Nela agent")
    .option("-u, --url <url>", "Status server URL", "http://localhost:3100")
    .action(async (options: { url: string }) => {
      const { default: chalk } = await import("chalk");

      try {
        const response = await fetch(`${options.url}/status`);
        if (!response.ok) {
          console.log(
            chalk.red(`❌ Status server returned ${response.status}`),
          );
          process.exit(1);
        }

        const status = (await response.json()) as {
          ok: boolean;
          uptime: number;
          activeAgents: number;
          totalTasks: number;
          errorCount: number;
          errorRate: number;
        };

        console.log(chalk.bold.cyan("\n📊 Nela Agent Status\n"));
        console.log(
          `  ${chalk.dim("Status:")}     ${status.ok ? chalk.green("●  Running") : chalk.red("●  Down")}`,
        );
        console.log(
          `  ${chalk.dim("Uptime:")}     ${Math.floor(status.uptime)}s`,
        );
        console.log(
          `  ${chalk.dim("Agents:")}     ${status.activeAgents} active`,
        );
        console.log(`  ${chalk.dim("Tasks:")}      ${status.totalTasks} total`);
        console.log(
          `  ${chalk.dim("Errors:")}     ${status.errorCount} (${(status.errorRate * 100).toFixed(1)}%)`,
        );
        console.log();
      } catch {
        console.log(chalk.red("❌ Cannot connect to status server"));
        console.log(chalk.dim(`   Tried: ${options.url}/status`));
        console.log(
          chalk.dim("   Is the agent running? Start with: agent serve"),
        );
        process.exit(1);
      }
    });
}
