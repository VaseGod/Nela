import { z } from "zod";

// ── Skill Actions ──────────────────────────────────────────

/** Allowed actions in a workflow step. */
export const SkillActionSchema = z.enum([
  "click",
  "type",
  "scroll",
  "wait",
  "navigate",
]);
export type SkillAction = z.infer<typeof SkillActionSchema>;

// ── Workflow Step ──────────────────────────────────────────

/** A single step in a recorded workflow. */
export const WorkflowStepSchema = z.object({
  /** The action to perform */
  action: SkillActionSchema,
  /** Target element or coordinates (e.g. "button#submit", "{x:100,y:200}") */
  target: z.string().optional(),
  /** Value for type/navigate actions */
  value: z.string().optional(),
  /** Base64 screenshot at time of capture */
  screenshot: z.string().optional(),
  /** CoT reasoning from the vision model */
  reasoning: z.string().optional(),
});
export type WorkflowStep = z.infer<typeof WorkflowStepSchema>;

// ── Skill File ─────────────────────────────────────────────

/** Metadata about a skill file capture. */
export const SkillMetadataSchema = z.object({
  /** When the skill was captured */
  capturedAt: z.string().datetime(),
  /** Vision model used for analysis */
  model: z.string(),
  /** OS platform where captured */
  platform: z.string(),
});
export type SkillMetadata = z.infer<typeof SkillMetadataSchema>;

/** A complete .skill file — a recorded and replayable workflow. */
export const SkillFileSchema = z.object({
  /** Human-readable skill name */
  name: z.string().min(1),
  /** Semantic version */
  version: z.string().default("1.0.0"),
  /** Ordered list of workflow steps */
  steps: z.array(WorkflowStepSchema).min(1),
  /** Capture metadata */
  metadata: SkillMetadataSchema,
});
export type SkillFile = z.infer<typeof SkillFileSchema>;
