import { EventEmitter } from "eventemitter3";
import type { A2AMessage } from "./types.js";

/** Handler function for incoming agent messages. */
export type MessageHandler = (msg: A2AMessage) => void;

/**
 * Central message bus for agent-to-agent communication.
 * Wraps EventEmitter with typed publish/subscribe semantics.
 */
export class MessageBus {
  private readonly emitter = new EventEmitter();

  /**
   * Publish a message to a specific agent's channel.
   * @param msg - The A2A message to deliver.
   */
  publish(msg: A2AMessage): void {
    this.emitter.emit(msg.to, msg);
    this.emitter.emit("*", msg);
  }

  /**
   * Subscribe an agent to receive messages addressed to it.
   * @param agentId - The agent's unique identifier.
   * @param handler - Callback invoked when a message arrives.
   */
  subscribe(agentId: string, handler: MessageHandler): void {
    this.emitter.on(agentId, handler);
  }

  /**
   * Remove a specific agent's subscription.
   * @param agentId - The agent's unique identifier.
   * @param handler - The handler to remove.
   */
  unsubscribe(agentId: string, handler: MessageHandler): void {
    this.emitter.off(agentId, handler);
  }

  /**
   * Subscribe to all messages on the bus (broadcast listener).
   * @param handler - Callback invoked for every message.
   */
  subscribeAll(handler: MessageHandler): void {
    this.emitter.on("*", handler);
  }

  /**
   * Remove a broadcast listener.
   * @param handler - The handler to remove.
   */
  unsubscribeAll(handler: MessageHandler): void {
    this.emitter.off("*", handler);
  }

  /** Remove all listeners from the bus. */
  clear(): void {
    this.emitter.removeAllListeners();
  }
}
