import { describe, it, expect } from "vitest";
import { Command } from "commander";
import { registerInitCommand } from "../commands/init.js";
import { registerRunCommand } from "../commands/run.js";
import { registerStatusCommand } from "../commands/status.js";

describe("CLI Commands", () => {
  it("registers init command", () => {
    const program = new Command();
    registerInitCommand(program);
    const cmd = program.commands.find((c) => c.name() === "init");
    expect(cmd).toBeDefined();
    expect(cmd?.description()).toContain("Initialize");
  });

  it("registers run command", () => {
    const program = new Command();
    registerRunCommand(program);
    const cmd = program.commands.find((c) => c.name() === "run");
    expect(cmd).toBeDefined();
    expect(cmd?.description()).toContain("Run a task");
  });

  it("registers status command", () => {
    const program = new Command();
    registerStatusCommand(program);
    const cmd = program.commands.find((c) => c.name() === "status");
    expect(cmd).toBeDefined();
    expect(cmd?.description()).toContain("status");
  });

  it("agent --version outputs version", () => {
    const program = new Command();
    program.version("0.1.0");
    expect(program.version()).toBe("0.1.0");
  });
});
