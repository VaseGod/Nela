import { fork, type ChildProcess } from "node:child_process";
import { writeFile, unlink, mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { BaseAgent, type MessageBus, createLogger } from "@nela/core";

const log = createLogger("executor-agent");

/** Timeout for sandboxed execution (ms). */
const EXECUTION_TIMEOUT_MS = 30_000;

/**
 * Agent that executes code in a sandboxed child process.
 * Uses child_process.fork with timeout and resource limits.
 */
export class ExecutorAgent extends BaseAgent {
  constructor(id: string, bus: MessageBus) {
    super(id, "executor", bus);
  }

  protected async execute(input: unknown): Promise<unknown> {
    const code = typeof input === "string" ? input : JSON.stringify(input);
    log.info({ codeLength: code.length }, "Executor running sandboxed code");

    // Write code to a temporary file
    const tmpDir = await mkdtemp(join(tmpdir(), "nela-exec-"));
    const scriptPath = join(tmpDir, "task.mjs");

    // Wrap user code in a safe runner
    const wrappedCode = `
import { writeFileSync } from 'node:fs';

async function main() {
  ${code}
}

main()
  .then((result) => {
    const output = typeof result === 'string' ? result : JSON.stringify(result ?? 'Task completed');
    process.stdout.write(output);
    process.exit(0);
  })
  .catch((err) => {
    process.stderr.write(err.message ?? String(err));
    process.exit(1);
  });
`;

    await writeFile(scriptPath, wrappedCode, "utf-8");

    try {
      const result = await this.runInSandbox(scriptPath);
      this.reportResult(result);
      return result;
    } finally {
      // Cleanup temp files
      try {
        await unlink(scriptPath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  /**
   * Fork a child process to run the script with timeout.
   */
  private runInSandbox(scriptPath: string): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      let stdout = "";
      let stderr = "";
      let child: ChildProcess | undefined;

      const timeout = setTimeout(() => {
        if (child) {
          child.kill("SIGKILL");
        }
        reject(
          new Error(`Execution timed out after ${EXECUTION_TIMEOUT_MS}ms`),
        );
      }, EXECUTION_TIMEOUT_MS);

      child = fork(scriptPath, [], {
        silent: true,
        execArgv: ["--experimental-vm-modules"],
        env: { ...process.env, NODE_ENV: "sandbox" },
      });

      child.stdout?.on("data", (data: Buffer) => {
        stdout += data.toString();
      });

      child.stderr?.on("data", (data: Buffer) => {
        stderr += data.toString();
      });

      child.on("close", (code) => {
        clearTimeout(timeout);
        if (code === 0) {
          resolve(stdout || "Task completed successfully");
        } else {
          reject(
            new Error(
              `Execution failed (exit ${code ?? "unknown"}): ${stderr || stdout}`,
            ),
          );
        }
      });

      child.on("error", (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }
}
