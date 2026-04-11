import { readFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createLogger } from "@nela/core";
import type { ModelServer } from "@nela/model-server";
import {
  WorkflowStepSchema,
  SkillFileSchema,
  type WorkflowStep,
  type SkillFile,
} from "./types.js";

const log = createLogger("screen-agent");

/**
 * Agent that records screen interactions and converts them
 * into replayable .skill files via local vision model analysis.
 */
export class ScreenAgent {
  private readonly modelServer: ModelServer;
  private readonly recordingDir: string;
  private steps: WorkflowStep[] = [];
  private recording = false;

  /**
   * @param modelServer - ModelServer configured with a vision-capable model.
   * @param recordingDir - Directory to store recordings in.
   */
  constructor(modelServer: ModelServer, recordingDir?: string) {
    this.modelServer = modelServer;
    this.recordingDir =
      recordingDir ?? process.env["SKILL_RECORDING_DIR"] ?? "./recordings";
  }

  /**
   * Start a new recording session.
   * @param path - Optional subdirectory name for this recording.
   */
  async startRecording(path?: string): Promise<string> {
    const sessionDir = join(this.recordingDir, path ?? `session-${Date.now()}`);
    await mkdir(sessionDir, { recursive: true });

    this.steps = [];
    this.recording = true;
    log.info({ sessionDir }, "Recording started");
    return sessionDir;
  }

  /** Stop the current recording session. */
  stopRecording(): WorkflowStep[] {
    this.recording = false;
    log.info({ stepCount: this.steps.length }, "Recording stopped");
    return [...this.steps];
  }

  /**
   * Process a single screenshot frame using the vision model.
   * Extracts the next workflow step via chain-of-thought reasoning.
   *
   * @param imagePath - Path to the screenshot image.
   * @returns The extracted workflow step.
   */
  async processFrame(imagePath: string): Promise<WorkflowStep> {
    log.debug({ imagePath }, "Processing frame");

    // Read image and convert to base64
    const imageBuffer = await readFile(imagePath);
    const base64Image = imageBuffer.toString("base64");

    const prompt = `Analyze this screenshot and determine the next UI interaction step.
Respond with a JSON object containing:
- action: one of "click", "type", "scroll", "wait", "navigate"
- target: the UI element or coordinates to interact with (optional)
- value: text to type or URL to navigate to (optional)
- reasoning: your chain-of-thought reasoning about what to do

Current step number: ${this.steps.length + 1}
Previous steps: ${JSON.stringify(this.steps.map((s) => ({ action: s.action, target: s.target })))}

Respond with ONLY the JSON object.`;

    const response = await this.modelServer.complete([
      {
        role: "system",
        content:
          "You are a UI analysis agent. Analyze screenshots and determine the next interaction step. Output valid JSON only.",
      },
      { role: "user", content: prompt },
    ]);

    try {
      const parsed: unknown = JSON.parse(response);
      const step = WorkflowStepSchema.parse({
        ...(parsed as Record<string, unknown>),
        screenshot: base64Image,
      });

      if (this.recording) {
        this.steps.push(step);
      }

      log.info({ action: step.action, target: step.target }, "Frame processed");
      return step;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      log.error({ error: msg }, "Failed to parse vision model response");

      // Fallback step
      const fallback: WorkflowStep = {
        action: "wait",
        reasoning: `Failed to parse model response: ${msg}`,
        screenshot: base64Image,
      };

      if (this.recording) {
        this.steps.push(fallback);
      }

      return fallback;
    }
  }

  /**
   * Generate a validated .skill file from recorded steps.
   * @param name - Human-readable name for the skill.
   * @returns The validated SkillFile object.
   */
  generateSkillFile(name: string): SkillFile {
    if (this.steps.length === 0) {
      throw new Error(
        "No steps recorded. Start recording and process frames first.",
      );
    }

    const skillFile = SkillFileSchema.parse({
      name,
      version: "1.0.0",
      steps: this.steps,
      metadata: {
        capturedAt: new Date().toISOString(),
        model: this.modelServer.activeConfig.model,
        platform: process.platform,
      },
    });

    log.info(
      { name, stepCount: skillFile.steps.length },
      "Skill file generated",
    );
    return skillFile;
  }

  /** Whether a recording is currently active. */
  get isRecording(): boolean {
    return this.recording;
  }

  /** Number of steps recorded so far. */
  get stepCount(): number {
    return this.steps.length;
  }
}
