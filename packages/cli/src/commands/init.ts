import type { Command } from "commander";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

/**
 * `agent init` — Interactive project initialization.
 */
export function registerInitCommand(program: Command): void {
  program
    .command("init")
    .description("Initialize a new Nela agent project")
    .option("-d, --dir <path>", "Project directory", ".")
    .action(async (options: { dir: string }) => {
      const { default: inquirer } = await import("inquirer");
      const { default: chalk } = await import("chalk");
      const { default: ora } = await import("ora");

      console.log(chalk.bold.cyan("\n🚀 Nela Agent Initializer\n"));

      const answers = await inquirer.prompt([
        {
          type: "input",
          name: "name",
          message: "Project name:",
          default: "my-nela-agent",
        },
        {
          type: "list",
          name: "provider",
          message: "Model provider:",
          choices: ["ollama", "litellm", "vllm", "openai", "anthropic"],
          default: "ollama",
        },
        {
          type: "input",
          name: "model",
          message: "Model name:",
          default: "gemma3:4b",
        },
        {
          type: "confirm",
          name: "useMemory",
          message: "Enable memory (requires Postgres)?",
          default: true,
        },
      ]);

      const spinner = ora("Creating project structure...").start();

      const dir =
        options.dir === "." ? process.cwd() : join(process.cwd(), options.dir);
      await mkdir(dir, { recursive: true });

      // Generate .env file
      const env = `MODEL_PROVIDER=${answers.provider as string}
MODEL_BASE_URL=${answers.provider === "ollama" ? "http://localhost:11434" : "http://localhost:4000"}
MODEL_NAME=${answers.model as string}
MODEL_API_KEY=
PG_CONNECTION_STRING=${(answers.useMemory as boolean) ? "postgresql://nela:nela@localhost:5432/nela" : ""}
LOG_LEVEL=info
`;
      await writeFile(join(dir, ".env"), env);

      spinner.succeed(chalk.green("Project initialized!"));
      console.log(chalk.dim(`\nNext steps:`));
      console.log(chalk.dim(`  1. cd ${options.dir}`));
      console.log(chalk.dim(`  2. agent serve`));
      console.log(chalk.dim(`  3. agent run "your task"`));
    });
}
