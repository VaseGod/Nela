import pino from "pino";

/**
 * Create a configured pino logger instance.
 * @param name - Logger name, typically the package or component name.
 * @param level - Log level override; defaults to LOG_LEVEL env or 'info'.
 */
export function createLogger(name: string, level?: string): pino.Logger {
  const isProd = process.env["NODE_ENV"] === "production";
  const isTest =
    process.env["NODE_ENV"] === "test" || process.env["VITEST"] === "true";

  return pino({
    name,
    level: level ?? process.env["LOG_LEVEL"] ?? (isTest ? "silent" : "info"),
    // Only attempt pino-pretty in local dev (not test, not production)
    transport:
      !isProd && !isTest
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
  });
}
