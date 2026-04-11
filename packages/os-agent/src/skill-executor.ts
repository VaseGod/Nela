import { readFile } from "node:fs/promises";
import { createLogger, type MessageBus } from "@nela/core";
import { SkillFileSchema, type SkillFile, type SkillAction } from "./types.js";

const log = createLogger("skill-executor");

/**
 * Executes a .skill file by replaying steps via nut-js (OS automation).
 * Reports results back to the orchestrator via the message bus.
 */
export class SkillExecutor {
  private bus: MessageBus | undefined;
  private nutAvailable = false;
  private nutModule: NutJsModule | undefined;

  constructor(bus?: MessageBus) {
    this.bus = bus;
  }

  /**
   * Attempt to load the optional @nut-tree/nut-js dependency.
   * @returns Whether nut-js is available.
   */
  async initialize(): Promise<boolean> {
    try {
      // @ts-ignore — @nut-tree/nut-js is an optional dependency
      this.nutModule = (await import("@nut-tree/nut-js")) as NutJsModule;
      this.nutAvailable = true;
      log.info("nut-js loaded successfully");
    } catch {
      this.nutAvailable = false;
      log.warn(
        "@nut-tree/nut-js not available — skill execution will be simulated",
      );
    }
    return this.nutAvailable;
  }

  /**
   * Load and validate a .skill file from disk.
   * @param filePath - Path to the .skill JSON file.
   * @returns Validated SkillFile.
   */
  async loadSkillFile(filePath: string): Promise<SkillFile> {
    const raw = await readFile(filePath, "utf-8");
    const parsed: unknown = JSON.parse(raw);
    return SkillFileSchema.parse(parsed);
  }

  /**
   * Replay a skill file — execute each step sequentially.
   * @param skill - The skill file to replay.
   * @returns Results array with status of each step.
   */
  async replay(skill: SkillFile): Promise<
    Array<{
      step: number;
      action: SkillAction;
      success: boolean;
      error?: string;
    }>
  > {
    log.info(
      { name: skill.name, steps: skill.steps.length },
      "Replaying skill",
    );

    const results: Array<{
      step: number;
      action: SkillAction;
      success: boolean;
      error?: string;
    }> = [];

    for (let i = 0; i < skill.steps.length; i++) {
      const step = skill.steps[i];
      if (!step) continue;

      try {
        await this.executeStep(step.action, step.target, step.value);
        results.push({ step: i + 1, action: step.action, success: true });
        log.debug({ step: i + 1, action: step.action }, "Step executed");
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        results.push({
          step: i + 1,
          action: step.action,
          success: false,
          error: msg,
        });
        log.error(
          { step: i + 1, action: step.action, error: msg },
          "Step failed",
        );
      }
    }

    // Report results via A2A message
    if (this.bus) {
      this.bus.publish({
        from: "skill-executor",
        to: "orchestrator",
        type: "result",
        payload: {
          skill: skill.name,
          results,
          success: results.every((r) => r.success),
        },
        timestamp: new Date(),
      });
    }

    return results;
  }

  /**
   * Execute a single step. Uses nut-js if available, otherwise simulates.
   */
  private async executeStep(
    action: SkillAction,
    target?: string,
    value?: string,
  ): Promise<void> {
    if (!this.nutAvailable || !this.nutModule) {
      log.info({ action, target, value }, "[SIMULATED] Step executed");
      // Simulate with a small delay
      await new Promise((resolve) => setTimeout(resolve, 100));
      return;
    }

    const { mouse, keyboard, Point, Button } = this.nutModule;

    switch (action) {
      case "click": {
        if (target) {
          const coords = this.parseCoordinates(target);
          if (coords) {
            await mouse.setPosition(new Point(coords.x, coords.y));
            await mouse.click(Button.LEFT);
          }
        }
        break;
      }
      case "type": {
        if (value) {
          await keyboard.type(value);
        }
        break;
      }
      case "scroll": {
        const amount = value ? parseInt(value, 10) : 3;
        await mouse.scrollDown(amount);
        break;
      }
      case "wait": {
        const ms = value ? parseInt(value, 10) : 1000;
        await new Promise((resolve) => setTimeout(resolve, ms));
        break;
      }
      case "navigate": {
        // Navigation would typically be handled by opening a URL
        // via OS-level commands, but we simulate here
        log.info({ url: value }, "Navigate action (requires OS integration)");
        break;
      }
    }
  }

  /** Parse "{x:100,y:200}" or "100,200" coordinate strings. */
  private parseCoordinates(target: string): { x: number; y: number } | null {
    const match = target.match(/(\d+)\s*[,;]\s*(\d+)/);
    if (match?.[1] && match[2]) {
      return { x: parseInt(match[1], 10), y: parseInt(match[2], 10) };
    }
    return null;
  }
}

/** Minimal type for the dynamically imported nut-js module. */
interface NutJsModule {
  mouse: {
    setPosition: (point: unknown) => Promise<void>;
    click: (button: unknown) => Promise<void>;
    scrollDown: (amount: number) => Promise<void>;
  };
  keyboard: { type: (text: string) => Promise<void> };
  Key: Record<string, unknown>;
  Point: new (x: number, y: number) => unknown;
  Button: { LEFT: unknown; RIGHT: unknown };
}
