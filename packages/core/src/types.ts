import { z } from "zod";

// ── Agent Role ─────────────────────────────────────────────

/** Possible roles an agent can assume in the orchestration framework. */
export const AgentRoleSchema = z.enum([
  "orchestrator",
  "retriever",
  "executor",
  "validator",
]);
export type AgentRole = z.infer<typeof AgentRoleSchema>;

// ── Message Types ──────────────────────────────────────────

/** Types of messages exchanged between agents via the message bus. */
export const MessageTypeSchema = z.enum([
  "task",
  "result",
  "error",
  "heartbeat",
]);
export type MessageType = z.infer<typeof MessageTypeSchema>;

// ── A2A Message ────────────────────────────────────────────

/** Schema for agent-to-agent messages. */
export const A2AMessageSchema = z.object({
  /** Sender agent ID */
  from: z.string(),
  /** Recipient agent ID */
  to: z.string(),
  /** Message classification */
  type: MessageTypeSchema,
  /** Arbitrary payload (validated by receiver) */
  payload: z.unknown(),
  /** When the message was created */
  timestamp: z.date(),
});
export type A2AMessage = z.infer<typeof A2AMessageSchema>;

// ── Agent Interface ────────────────────────────────────────

/** Contract that every agent in the system must satisfy. */
export interface Agent {
  /** Unique identifier for the agent instance */
  readonly id: string;
  /** Role this agent fulfills */
  readonly role: AgentRole;
  /** Execute the agent's primary task */
  run(input: unknown): Promise<unknown>;
  /** Handle an incoming A2A message */
  onMessage(msg: A2AMessage): void;
}

// ── Model Config ───────────────────────────────────────────

/** Supported model providers. */
export const ModelProviderSchema = z.enum([
  "vllm",
  "litellm",
  "ollama",
  "anthropic",
  "openai",
]);
export type ModelProvider = z.infer<typeof ModelProviderSchema>;

/** Supported quantization formats. */
export const QuantizationSchema = z.enum(["mxfp4", "q4_k_m", "q8_0", "none"]);
export type Quantization = z.infer<typeof QuantizationSchema>;

/** Configuration schema for the model server. */
export const ModelConfigSchema = z.object({
  provider: ModelProviderSchema,
  baseUrl: z.string().url(),
  model: z.string().min(1),
  apiKey: z.string().optional(),
  quantization: QuantizationSchema.default("none"),
  maxTokensPerDay: z.number().positive().optional(),
});
export type ModelConfig = z.infer<typeof ModelConfigSchema>;

// ── Chat Message ───────────────────────────────────────────

/** Role in a chat conversation. */
export const ChatRoleSchema = z.enum(["system", "user", "assistant"]);
export type ChatRole = z.infer<typeof ChatRoleSchema>;

/** A single message in a chat conversation. */
export const ChatMessageSchema = z.object({
  role: ChatRoleSchema,
  content: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

// ── Memory Types ───────────────────────────────────────────

/** Schema for an embedding record stored in the memory system. */
export const EmbeddingRecordSchema = z.object({
  id: z.string().uuid(),
  content: z.string(),
  vector: z.array(z.number()),
  metadata: z.record(z.unknown()).optional(),
  createdAt: z.date(),
});
export type EmbeddingRecord = z.infer<typeof EmbeddingRecordSchema>;

/** Schema for an error correction record. */
export const ErrorCorrectionSchema = z.object({
  id: z.string().uuid(),
  errorSignature: z.string(),
  fixApplied: z.string(),
  context: z.record(z.unknown()).optional(),
  timestamp: z.date(),
});
export type ErrorCorrection = z.infer<typeof ErrorCorrectionSchema>;

// ── Embedding Provider ─────────────────────────────────────

/** Pluggable interface for generating embedding vectors. */
export interface EmbeddingProvider {
  /** Generate a vector embedding for the given text. */
  embed(text: string): Promise<number[]>;
  /** The dimensionality of vectors this provider produces. */
  readonly dimensions: number;
}
