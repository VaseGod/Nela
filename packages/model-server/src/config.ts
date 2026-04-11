import { z } from "zod";
import { ModelProviderSchema, QuantizationSchema } from "@nela/core";

/**
 * Configuration schema for the ModelServer.
 * Validates all external config via zod before use.
 */
export const ModelServerConfigSchema = z.object({
  /** LLM provider backend */
  provider: ModelProviderSchema,
  /** Base URL of the model API */
  baseUrl: z.string().url(),
  /** Model identifier */
  model: z.string().min(1),
  /** API key (required for cloud providers) */
  apiKey: z.string().optional(),
  /** Quantization format */
  quantization: QuantizationSchema.default("none"),
  /** Daily token budget (unlimited if omitted) */
  maxTokensPerDay: z.number().positive().optional(),
});

export type ModelServerConfig = z.infer<typeof ModelServerConfigSchema>;

/**
 * Build a ModelServerConfig from environment variables.
 * @returns Validated config object.
 */
export function configFromEnv(): ModelServerConfig {
  return ModelServerConfigSchema.parse({
    provider: process.env["MODEL_PROVIDER"] ?? "ollama",
    baseUrl: process.env["MODEL_BASE_URL"] ?? "http://localhost:11434",
    model: process.env["MODEL_NAME"] ?? "gemma3:4b",
    apiKey: process.env["MODEL_API_KEY"] || undefined,
    quantization: process.env["MODEL_QUANTIZATION"] ?? "none",
    maxTokensPerDay: process.env["MODEL_MAX_TOKENS_PER_DAY"]
      ? Number(process.env["MODEL_MAX_TOKENS_PER_DAY"])
      : undefined,
  });
}
