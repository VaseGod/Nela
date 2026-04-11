import { describe, it, expect } from "vitest";
import { ModelServerConfigSchema } from "../config.js";
import { TokenTracker } from "../token-tracker.js";

describe("ModelServerConfig", () => {
  it("validates a correct config", () => {
    const result = ModelServerConfigSchema.safeParse({
      provider: "ollama",
      baseUrl: "http://localhost:11434",
      model: "gemma3:4b",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid provider", () => {
    const result = ModelServerConfigSchema.safeParse({
      provider: "invalid-provider",
      baseUrl: "http://localhost:11434",
      model: "gemma3:4b",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid URL", () => {
    const result = ModelServerConfigSchema.safeParse({
      provider: "ollama",
      baseUrl: "not-a-url",
      model: "gemma3:4b",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty model name", () => {
    const result = ModelServerConfigSchema.safeParse({
      provider: "ollama",
      baseUrl: "http://localhost:11434",
      model: "",
    });
    expect(result.success).toBe(false);
  });

  it("defaults quantization to none", () => {
    const result = ModelServerConfigSchema.parse({
      provider: "openai",
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o",
      apiKey: "sk-test",
    });
    expect(result.quantization).toBe("none");
  });
});

describe("TokenTracker", () => {
  it("tracks token usage", () => {
    const tracker = new TokenTracker();
    tracker.record(100);
    expect(tracker.used).toBe(100);
    tracker.record(50);
    expect(tracker.used).toBe(150);
  });

  it("returns Infinity remaining when no limit set", () => {
    const tracker = new TokenTracker();
    expect(tracker.remaining).toBe(Infinity);
  });

  it("calculates remaining tokens with limit", () => {
    const tracker = new TokenTracker(1000);
    tracker.record(300);
    expect(tracker.remaining).toBe(700);
  });

  it("throws when limit exceeded", () => {
    const tracker = new TokenTracker(100);
    expect(() => tracker.record(150)).toThrow("Daily token limit exceeded");
  });
});
