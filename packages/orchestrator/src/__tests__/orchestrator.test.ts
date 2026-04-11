import { describe, it, expect, vi } from "vitest";
import { MessageBus } from "@nela/core";
import { ValidatorAgent } from "../agents/validator.js";

describe("ValidatorAgent", () => {
  it("passes validation for valid data", async () => {
    const bus = new MessageBus();
    const agent = new ValidatorAgent("validator-1", bus);

    const result = (await agent.run({
      data: { name: "test", value: 42 },
      schema: { name: "string", value: "number" },
    })) as { valid: boolean; errors: string[] };

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("fails validation for missing fields", async () => {
    const bus = new MessageBus();
    const agent = new ValidatorAgent("validator-2", bus);

    const result = (await agent.run({
      data: { name: "test" },
      schema: { name: "string", value: "number" },
    })) as { valid: boolean; errors: string[] };

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("fails assertion for empty data", async () => {
    const bus = new MessageBus();
    const agent = new ValidatorAgent("validator-3", bus);

    const result = (await agent.run({
      data: "",
      assertions: ["notEmpty"],
    })) as { valid: boolean; errors: string[] };

    expect(result.valid).toBe(false);
  });

  it("passes assertion for non-empty string", async () => {
    const bus = new MessageBus();
    const agent = new ValidatorAgent("validator-4", bus);

    const result = (await agent.run({
      data: "hello",
      assertions: ["notEmpty", "isString"],
    })) as { valid: boolean; errors: string[] };

    expect(result.valid).toBe(true);
  });
});
