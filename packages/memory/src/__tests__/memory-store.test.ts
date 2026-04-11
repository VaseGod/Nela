import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryStore } from "../memory-store.js";

// Mock pg module
vi.mock("pg", () => {
  const mockClient = {
    query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
    release: vi.fn(),
  };
  const MockPool = vi.fn().mockImplementation(() => ({
    connect: vi.fn().mockResolvedValue(mockClient),
    query: vi
      .fn()
      .mockResolvedValue({ rows: [{ id: "test-uuid" }], rowCount: 1 }),
    end: vi.fn().mockResolvedValue(undefined),
    _mockClient: mockClient,
  }));
  return { default: { Pool: MockPool }, Pool: MockPool };
});

describe("MemoryStore", () => {
  let store: MemoryStore;

  beforeEach(() => {
    store = new MemoryStore("postgresql://test:test@localhost:5432/test");
  });

  it("initializes without errors", async () => {
    await expect(store.initialize()).resolves.toBeUndefined();
  });

  it("stores an embedding and returns an ID", async () => {
    const id = await store.store("test content", [0.1, 0.2, 0.3], {
      source: "test",
    });
    expect(id).toBe("test-uuid");
  });

  it("queries embeddings", async () => {
    const results = await store.query([0.1, 0.2, 0.3], 5);
    expect(Array.isArray(results)).toBe(true);
  });

  it("records an error fix", async () => {
    const id = await store.recordErrorFix(
      "TypeError: undefined",
      "Added null check before access",
      { file: "test.ts" },
    );
    expect(id).toBe("test-uuid");
  });

  it("retrieves self-correction hints", async () => {
    const hints = await store.getSelfCorrectionHints("TypeError");
    expect(Array.isArray(hints)).toBe(true);
  });

  it("closes the connection pool", async () => {
    await expect(store.close()).resolves.toBeUndefined();
  });
});
