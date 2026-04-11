import { createLogger } from "@nela/core";

const log = createLogger("token-tracker");

/**
 * In-memory daily token usage tracker.
 * Resets at midnight UTC.
 */
export class TokenTracker {
  private tokensUsed = 0;
  private readonly maxTokensPerDay: number | undefined;
  private currentDay: string;

  constructor(maxTokensPerDay?: number) {
    this.maxTokensPerDay = maxTokensPerDay;
    this.currentDay = this.today();
  }

  /**
   * Record tokens consumed. Throws if daily limit exceeded.
   * @param count - Number of tokens to record.
   */
  record(count: number): void {
    this.maybeReset();
    this.tokensUsed += count;

    if (
      this.maxTokensPerDay !== undefined &&
      this.tokensUsed > this.maxTokensPerDay
    ) {
      log.warn(
        { used: this.tokensUsed, limit: this.maxTokensPerDay },
        "Daily token limit exceeded",
      );
      throw new Error(
        `Daily token limit exceeded: ${this.tokensUsed}/${this.maxTokensPerDay}`,
      );
    }

    log.debug({ tokensUsed: this.tokensUsed, count }, "Tokens recorded");
  }

  /** Current token count for today. */
  get used(): number {
    this.maybeReset();
    return this.tokensUsed;
  }

  /** Remaining tokens (Infinity if no limit set). */
  get remaining(): number {
    this.maybeReset();
    if (this.maxTokensPerDay === undefined) return Infinity;
    return Math.max(0, this.maxTokensPerDay - this.tokensUsed);
  }

  /** Reset count if the day has changed. */
  private maybeReset(): void {
    const today = this.today();
    if (today !== this.currentDay) {
      log.info(
        { previousDay: this.currentDay, tokensUsed: this.tokensUsed },
        "Daily reset",
      );
      this.tokensUsed = 0;
      this.currentDay = today;
    }
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
