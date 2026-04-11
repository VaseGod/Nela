import { describe, it, expect } from "vitest";
import {
  SkillFileSchema,
  WorkflowStepSchema,
  SkillActionSchema,
} from "../types.js";

describe("Skill Types", () => {
  it("validates a valid WorkflowStep", () => {
    const result = WorkflowStepSchema.safeParse({
      action: "click",
      target: "100,200",
      reasoning: "Clicking the submit button",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid action", () => {
    const result = WorkflowStepSchema.safeParse({
      action: "destroy",
      target: "everything",
    });
    expect(result.success).toBe(false);
  });

  it("validates all action types", () => {
    const actions = ["click", "type", "scroll", "wait", "navigate"] as const;
    for (const action of actions) {
      const result = SkillActionSchema.safeParse(action);
      expect(result.success).toBe(true);
    }
  });

  it("validates a complete SkillFile", () => {
    const result = SkillFileSchema.safeParse({
      name: "login-flow",
      version: "1.0.0",
      steps: [
        { action: "navigate", value: "https://example.com/login" },
        { action: "type", target: "#username", value: "user@example.com" },
        { action: "type", target: "#password", value: "secret" },
        { action: "click", target: "button#submit" },
        { action: "wait", value: "2000" },
      ],
      metadata: {
        capturedAt: new Date().toISOString(),
        model: "gemma3:4b",
        platform: "darwin",
      },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.steps).toHaveLength(5);
    }
  });

  it("rejects SkillFile with empty steps", () => {
    const result = SkillFileSchema.safeParse({
      name: "empty-skill",
      steps: [],
      metadata: {
        capturedAt: new Date().toISOString(),
        model: "test",
        platform: "test",
      },
    });
    expect(result.success).toBe(false);
  });

  it("rejects SkillFile with empty name", () => {
    const result = SkillFileSchema.safeParse({
      name: "",
      steps: [{ action: "click" }],
      metadata: {
        capturedAt: new Date().toISOString(),
        model: "test",
        platform: "test",
      },
    });
    expect(result.success).toBe(false);
  });
});
