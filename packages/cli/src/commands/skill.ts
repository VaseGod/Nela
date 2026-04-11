import type { Command } from "commander";
import { writeFile } from "node:fs/promises";

/**
 * `agent skill record` / `agent skill run <file>` — Skill file operations.
 */
export function registerSkillCommand(program: Command): void {
  const skill = program
    .command("skill")
    .description("Skill file recording and playback");

  skill
    .command("record")
    .description("Start recording a new skill")
    .option("-n, --name <name>", "Skill name", "new-skill")
    .option("-o, --output <path>", "Output file path")
    .action(async (options: { name: string; output?: string }) => {
      const { default: chalk } = await import("chalk");
      const { default: ora } = await import("ora");
      const { ScreenAgent } = await import("@nela/os-agent");
      const { configFromEnv, ModelServer } = await import("@nela/model-server");

      console.log(chalk.bold.cyan(`\n🎬 Recording skill: ${options.name}\n`));

      const spinner = ora("Initializing screen agent...").start();

      try {
        const modelConfig = configFromEnv();
        const modelServer = new ModelServer(modelConfig);
        const screenAgent = new ScreenAgent(modelServer);

        const sessionDir = await screenAgent.startRecording(options.name);
        spinner.succeed(`Recording to ${sessionDir}`);

        console.log(
          chalk.dim("Take screenshots and process them via the API."),
        );
        console.log(chalk.dim("Press Ctrl+C to stop recording.\n"));

        process.on("SIGINT", async () => {
          const steps = screenAgent.stopRecording();
          if (steps.length > 0) {
            const skillFile = screenAgent.generateSkillFile(options.name);
            const outputPath = options.output ?? `${options.name}.skill`;
            await writeFile(outputPath, JSON.stringify(skillFile, null, 2));
            console.log(
              chalk.green(
                `\n✅ Skill saved: ${outputPath} (${steps.length} steps)`,
              ),
            );
          } else {
            console.log(chalk.yellow("\nNo steps recorded."));
          }
          process.exit(0);
        });

        // Keep alive
        await new Promise(() => {
          // Intentionally never resolves — waits for SIGINT
        });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        spinner.fail(chalk.red(`Recording failed: ${msg}`));
        process.exit(1);
      }
    });

  skill
    .command("run")
    .description("Execute a .skill file")
    .argument("<file>", "Path to .skill file")
    .action(async (file: string) => {
      const { default: chalk } = await import("chalk");
      const { default: ora } = await import("ora");
      const { SkillExecutor } = await import("@nela/os-agent");

      console.log(chalk.bold.cyan(`\n▶️  Running skill: ${file}\n`));

      const spinner = ora("Loading skill file...").start();

      try {
        const executor = new SkillExecutor();
        await executor.initialize();

        const skillFile = await executor.loadSkillFile(file);
        spinner.text = `Executing ${skillFile.steps.length} steps...`;

        const results = await executor.replay(skillFile);
        const passed = results.filter((r) => r.success).length;
        const failed = results.filter((r) => !r.success).length;

        if (failed === 0) {
          spinner.succeed(
            chalk.green(`All ${passed} steps completed successfully`),
          );
        } else {
          spinner.warn(chalk.yellow(`${passed} passed, ${failed} failed`));
          for (const r of results.filter((r) => !r.success)) {
            console.log(
              chalk.red(`  Step ${r.step} (${r.action}): ${r.error}`),
            );
          }
        }
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        spinner.fail(chalk.red(`Skill execution failed: ${msg}`));
        process.exit(1);
      }
    });
}
