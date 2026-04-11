import { BaseAgent, type MessageBus, createLogger } from "@nela/core";

const log = createLogger("validator-agent");

/**
 * Agent that validates executor output via schema and assertion checks.
 */
export class ValidatorAgent extends BaseAgent {
  constructor(id: string, bus: MessageBus) {
    super(id, "validator", bus);
  }

  protected async execute(input: unknown): Promise<unknown> {
    log.info("Validator executing");

    // Parse the validation request
    const validationInput = this.parseInput(input);

    const errors: string[] = [];

    // Schema validation if a schema descriptor is provided
    if (validationInput.schema) {
      const schemaErrors = this.validateSchema(
        validationInput.data,
        validationInput.schema,
      );
      errors.push(...schemaErrors);
    }

    // Assertion checks
    if (validationInput.assertions) {
      const assertionErrors = this.runAssertions(
        validationInput.data,
        validationInput.assertions,
      );
      errors.push(...assertionErrors);
    }

    // Basic sanity checks
    if (validationInput.data === null || validationInput.data === undefined) {
      errors.push("Data is null or undefined");
    }

    if (
      typeof validationInput.data === "string" &&
      validationInput.data.trim().length === 0
    ) {
      errors.push("Data is an empty string");
    }

    const result = {
      valid: errors.length === 0,
      errors,
      data: validationInput.data,
    };

    if (!result.valid) {
      log.warn({ errors: result.errors }, "Validation failed");
    } else {
      log.info("Validation passed");
    }

    this.reportResult(result);
    return result;
  }

  /** Parse incoming validation input into a structured format. */
  private parseInput(input: unknown): {
    data: unknown;
    schema?: Record<string, unknown>;
    assertions?: string[];
  } {
    if (typeof input === "object" && input !== null && "data" in input) {
      const obj = input as Record<string, unknown>;
      return {
        data: obj["data"],
        schema: obj["schema"] as Record<string, unknown> | undefined,
        assertions: obj["assertions"] as string[] | undefined,
      };
    }
    return { data: input };
  }

  /** Validate data against a simple type-descriptor schema. */
  private validateSchema(
    data: unknown,
    schema: Record<string, unknown>,
  ): string[] {
    const errors: string[] = [];

    if (typeof data !== "object" || data === null) {
      errors.push(`Expected object, got ${typeof data}`);
      return errors;
    }

    const dataObj = data as Record<string, unknown>;
    for (const [key, expectedType] of Object.entries(schema)) {
      if (!(key in dataObj)) {
        errors.push(`Missing required field: ${key}`);
      } else if (
        typeof expectedType === "string" &&
        typeof dataObj[key] !== expectedType
      ) {
        errors.push(
          `Field '${key}' expected type '${expectedType}', got '${typeof dataObj[key]}'`,
        );
      }
    }

    return errors;
  }

  /** Run simple assertion expressions against the data. */
  private runAssertions(data: unknown, assertions: string[]): string[] {
    const errors: string[] = [];

    for (const assertion of assertions) {
      try {
        // Simple assertions: "notEmpty", "isString", "isArray", "isNumber"
        switch (assertion) {
          case "notEmpty":
            if (data === null || data === undefined || data === "") {
              errors.push("Assertion 'notEmpty' failed: data is empty");
            }
            break;
          case "isString":
            if (typeof data !== "string") {
              errors.push(`Assertion 'isString' failed: got ${typeof data}`);
            }
            break;
          case "isArray":
            if (!Array.isArray(data)) {
              errors.push("Assertion 'isArray' failed: data is not an array");
            }
            break;
          case "isNumber":
            if (typeof data !== "number") {
              errors.push(`Assertion 'isNumber' failed: got ${typeof data}`);
            }
            break;
          default:
            log.debug({ assertion }, "Unknown assertion, skipping");
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`Assertion '${assertion}' threw: ${msg}`);
      }
    }

    return errors;
  }
}
