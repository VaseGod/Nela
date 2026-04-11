#!/usr/bin/env node

import { config } from "dotenv";
import { Command } from "commander";
import { registerInitCommand } from "./commands/init.js";
import { registerServeCommand } from "./commands/serve.js";
import { registerRunCommand } from "./commands/run.js";
import { registerMemoryCommand } from "./commands/memory.js";
import { registerSkillCommand } from "./commands/skill.js";
import { registerStatusCommand } from "./commands/status.js";

// Load .env file
config();

const program = new Command();

program
  .name("agent")
  .description("Nela — Autonomous Multi-Agent Orchestration Framework")
  .version("0.1.0");

// Register all commands
registerInitCommand(program);
registerServeCommand(program);
registerRunCommand(program);
registerMemoryCommand(program);
registerSkillCommand(program);
registerStatusCommand(program);

program.parse();
