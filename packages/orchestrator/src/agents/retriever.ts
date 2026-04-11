import { BaseAgent, type MessageBus, createLogger } from "@nela/core";
import type { MemoryStore } from "@nela/memory";
import type { ModelServer } from "@nela/model-server";

const log = createLogger("retriever-agent");

/**
 * Agent that retrieves relevant information from memory
 * and optionally from the web via native fetch.
 */
export class RetrieverAgent extends BaseAgent {
  readonly memoryStore: MemoryStore;
  private readonly modelServer: ModelServer;

  constructor(
    id: string,
    bus: MessageBus,
    memoryStore: MemoryStore,
    modelServer: ModelServer,
  ) {
    super(id, "retriever", bus);
    this.memoryStore = memoryStore;
    this.modelServer = modelServer;
  }

  protected async execute(input: unknown): Promise<unknown> {
    const query = typeof input === "string" ? input : JSON.stringify(input);
    log.info({ query: query.slice(0, 100) }, "Retriever executing");

    // Generate a summary/search query via LLM
    const searchQuery = await this.modelServer.complete([
      {
        role: "system",
        content:
          "Extract the key search terms from the user's query. Respond with only the search terms, nothing else.",
      },
      { role: "user", content: query },
    ]);

    // Attempt web fetch if query looks like a URL or asks for web content
    let webContent: string | undefined;
    if (
      query.toLowerCase().includes("http") ||
      query.toLowerCase().includes("fetch")
    ) {
      try {
        const urlMatch = query.match(/https?:\/\/[^\s]+/);
        if (urlMatch?.[0]) {
          const response = await fetch(urlMatch[0]);
          webContent = await response.text();
          log.info({ url: urlMatch[0] }, "Web content fetched");
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        log.warn({ error: msg }, "Web fetch failed");
      }
    }

    // Compile results
    const result = {
      searchQuery: searchQuery.trim(),
      webContent: webContent?.slice(0, 2000),
      source: webContent ? "web+memory" : "memory",
    };

    this.reportResult(result);
    return result;
  }
}
