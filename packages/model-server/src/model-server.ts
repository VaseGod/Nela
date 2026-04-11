import OpenAI from "openai";
import { createLogger } from "@nela/core";
import type { ChatMessage } from "@nela/core";
import { ModelServerConfigSchema, type ModelServerConfig } from "./config.js";
import { TokenTracker } from "./token-tracker.js";

const log = createLogger("model-server");

/** Options for the serve() streaming method. */
export interface ServeOptions {
  /** Maximum tokens to generate */
  maxTokens?: number;
  /** Temperature (0-2) */
  temperature?: number;
  /** Stop sequences */
  stop?: string[];
}

/**
 * Unified LLM client wrapping OpenAI-compatible APIs.
 * Supports vLLM, LiteLLM, Ollama, Anthropic, and OpenAI providers.
 */
export class ModelServer {
  private readonly client: OpenAI;
  private readonly config: ModelServerConfig;
  private readonly tracker: TokenTracker;

  constructor(config: unknown) {
    this.config = ModelServerConfigSchema.parse(config);
    this.tracker = new TokenTracker(this.config.maxTokensPerDay);

    // Resolve base URL based on provider
    const baseURL = this.resolveBaseUrl();
    log.info(
      { provider: this.config.provider, baseURL, model: this.config.model },
      "ModelServer initialized",
    );

    this.client = new OpenAI({
      apiKey: this.config.apiKey ?? "nela-local",
      baseURL,
    });
  }

  /**
   * Stream a chat completion as an async generator of content deltas.
   * @param messages - Chat conversation history.
   * @param options - Generation options.
   * @yields String chunks of the generated response.
   */
  async *serve(
    messages: ChatMessage[],
    options: ServeOptions = {},
  ): AsyncGenerator<string> {
    const { maxTokens = 4096, temperature = 0.7, stop } = options;

    log.debug(
      { model: this.config.model, messageCount: messages.length },
      "Streaming request",
    );

    const stream = await this.client.chat.completions.create({
      model: this.config.model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      max_tokens: maxTokens,
      temperature,
      stop,
      stream: true,
    });

    let totalTokens = 0;
    for await (const chunk of stream) {
      const choice = chunk.choices[0];
      if (!choice) continue;

      const delta = choice.delta?.content;
      if (delta) {
        // Rough token estimate for streaming (1 token ≈ 4 chars)
        totalTokens += Math.ceil(delta.length / 4);
        yield delta;
      }

      if (choice.finish_reason) {
        break;
      }
    }

    this.tracker.record(totalTokens);
    log.debug(
      { totalTokens, remaining: this.tracker.remaining },
      "Stream completed",
    );
  }

  /**
   * Non-streaming convenience method. Collects the full response.
   * @param messages - Chat conversation history.
   * @param options - Generation options.
   * @returns The complete generated text.
   */
  async complete(
    messages: ChatMessage[],
    options: ServeOptions = {},
  ): Promise<string> {
    const chunks: string[] = [];
    for await (const chunk of this.serve(messages, options)) {
      chunks.push(chunk);
    }
    return chunks.join("");
  }

  /** Current daily token usage. */
  get tokenUsage(): { used: number; remaining: number } {
    return { used: this.tracker.used, remaining: this.tracker.remaining };
  }

  /** The active model configuration. */
  get activeConfig(): Readonly<ModelServerConfig> {
    return this.config;
  }

  /**
   * Resolve the API base URL based on provider conventions.
   * - Ollama: append /v1 for OpenAI compatibility
   * - vLLM: append /v1
   * - Others: use as-is
   */
  private resolveBaseUrl(): string {
    const base = this.config.baseUrl.replace(/\/+$/, "");
    switch (this.config.provider) {
      case "ollama":
        return base.endsWith("/v1") ? base : `${base}/v1`;
      case "vllm":
        return base.endsWith("/v1") ? base : `${base}/v1`;
      case "litellm":
      case "anthropic":
      case "openai":
        return base;
    }
  }
}
