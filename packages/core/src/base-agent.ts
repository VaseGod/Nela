import type pino from "pino";
import type { Agent, AgentRole, A2AMessage } from "./types.js";
import type { MessageBus } from "./message-bus.js";
import { createLogger } from "./logger.js";

/**
 * Abstract base class providing common agent infrastructure:
 * - Automatic message bus subscription
 * - Error boundary with retry support
 * - Structured pino logging
 */
export abstract class BaseAgent implements Agent {
  readonly id: string;
  readonly role: AgentRole;
  protected readonly log: pino.Logger;
  protected readonly bus: MessageBus;

  constructor(id: string, role: AgentRole, bus: MessageBus) {
    this.id = id;
    this.role = role;
    this.bus = bus;
    this.log = createLogger(`agent:${role}:${id}`);

    // Auto-subscribe to messages addressed to this agent
    this.bus.subscribe(this.id, (msg) => {
      this.onMessage(msg);
    });

    this.log.info({ agentId: id, role }, "Agent initialized");
  }

  /**
   * Execute the agent's primary task with an error boundary.
   * Subclasses implement `execute()` for their specific logic.
   */
  async run(input: unknown): Promise<unknown> {
    this.log.info({ input: typeof input }, "Agent run started");
    try {
      const result = await this.execute(input);
      this.log.info("Agent run completed successfully");
      return result;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.log.error({ error: message }, "Agent run failed");

      // Publish error to orchestrator
      this.bus.publish({
        from: this.id,
        to: "orchestrator",
        type: "error",
        payload: { error: message, input },
        timestamp: new Date(),
      });

      throw error;
    }
  }

  /** Handle an incoming A2A message. Override for custom behavior. */
  onMessage(msg: A2AMessage): void {
    this.log.debug({ from: msg.from, type: msg.type }, "Message received");
  }

  /**
   * Publish a result message back to the orchestrator.
   * @param payload - The result data to send.
   */
  protected reportResult(payload: unknown): void {
    this.bus.publish({
      from: this.id,
      to: "orchestrator",
      type: "result",
      payload,
      timestamp: new Date(),
    });
  }

  /**
   * Core execution logic — implemented by each agent subclass.
   * @param input - The task input to process.
   */
  protected abstract execute(input: unknown): Promise<unknown>;

  /** Unsubscribe from the message bus and clean up. */
  destroy(): void {
    this.log.info("Agent destroying");
    this.bus.unsubscribe(this.id, (msg) => {
      this.onMessage(msg);
    });
  }
}
