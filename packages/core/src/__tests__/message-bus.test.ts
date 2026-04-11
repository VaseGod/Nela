import { describe, it, expect, vi } from "vitest";
import { MessageBus } from "../message-bus.js";
import type { A2AMessage } from "../types.js";

function createMsg(overrides: Partial<A2AMessage> = {}): A2AMessage {
  return {
    from: "agent-a",
    to: "agent-b",
    type: "task",
    payload: { data: "test" },
    timestamp: new Date(),
    ...overrides,
  };
}

describe("MessageBus", () => {
  it("delivers messages to the correct subscriber", () => {
    const bus = new MessageBus();
    const handler = vi.fn();

    bus.subscribe("agent-b", handler);
    bus.publish(createMsg());

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ from: "agent-a" }),
    );
  });

  it("does not deliver messages to unrelated agents", () => {
    const bus = new MessageBus();
    const handler = vi.fn();

    bus.subscribe("agent-c", handler);
    bus.publish(createMsg({ to: "agent-b" }));

    expect(handler).not.toHaveBeenCalled();
  });

  it("broadcast listener receives all messages", () => {
    const bus = new MessageBus();
    const handler = vi.fn();

    bus.subscribeAll(handler);
    bus.publish(createMsg({ to: "agent-b" }));
    bus.publish(createMsg({ to: "agent-c" }));

    expect(handler).toHaveBeenCalledTimes(2);
  });

  it("unsubscribe stops delivery", () => {
    const bus = new MessageBus();
    const handler = vi.fn();

    bus.subscribe("agent-b", handler);
    bus.unsubscribe("agent-b", handler);
    bus.publish(createMsg());

    expect(handler).not.toHaveBeenCalled();
  });

  it("clear removes all listeners", () => {
    const bus = new MessageBus();
    const h1 = vi.fn();
    const h2 = vi.fn();

    bus.subscribe("agent-a", h1);
    bus.subscribeAll(h2);
    bus.clear();

    bus.publish(createMsg({ to: "agent-a" }));
    expect(h1).not.toHaveBeenCalled();
    expect(h2).not.toHaveBeenCalled();
  });
});
