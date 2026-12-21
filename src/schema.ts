import { z } from "zod";
import { catalog, tasks, requirements } from "./catalog.ts";
// Avoid the dynamic code probe in browsers with a strict script policy.
z.config({ jitless: true });

export const fields = [
  "model",
  "requests",
  "input",
  "output",
  "task",
  "quality",
  "prefix",
  "batch",
  "offPeak",
] as const;
const count = (max: number, min = 0) => z.number().int().min(min).max(max);
export const lineSchema = z.strictObject({
  model: z.enum(catalog.map((m) => m.id)),
  requests: count(1_000_000_000, 1),
  input: count(100_000, 1),
  output: count(8192, 1),
  task: z.enum(tasks),
  quality: z.enum(requirements),
  prefix: count(100),
  batch: count(100),
  offPeak: z.boolean(),
});
export const linesSchema = z.array(lineSchema).min(1).max(8);
export const reportSchema = z.strictObject({
  lines: linesSchema,
  commit: z.boolean(),
});
export const intakeSchema = z.strictObject({
  lines: z
    .array(
      lineSchema.extend({
        inferred: z.array(z.enum(fields)).max(fields.length),
      }),
    )
    .min(1)
    .max(8),
});
export const leadSchema = z.strictObject({
  id: z.uuid(),
  email: z.email().max(254),
  company: z.string().trim().max(100),
  role: z.string().trim().max(80),
  band: z.enum(["", "Under $100", "$100–1,000", "$1,000–10,000", "$10,000+"]),
  intent: z.enum(["report", "alert", "call"]),
});
export type Line = z.infer<typeof lineSchema>;
export type Report = z.infer<typeof reportSchema>;
export type Intake = z.infer<typeof intakeSchema>;
export const example: Line = {
  model: "sonnet",
  requests: 60000,
  input: 3000,
  output: 650,
  task: "Chat",
  quality: "Good enough is fine",
  prefix: 60,
  batch: 25,
  offPeak: false,
};
