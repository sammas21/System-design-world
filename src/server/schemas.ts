import { z } from "zod";

export const answerSchema = z.object({
  clientAttemptId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  questionId: z.string().max(64),
  selected: z.enum(["a", "b", "c", "d"]),
  mode: z.enum(["battle", "revision", "daily"]),
  sessionId: z.string().max(64).nullish(),
  answeredAt: z.string().max(40).nullish(),
  offline: z.boolean().optional(),
});

export const credentialsSchema = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, "3–24 letters, digits or underscores"),
  password: z.string().min(8, "At least 8 characters").max(128),
});

export const registerSchema = credentialsSchema.extend({
  displayName: z.string().trim().min(2).max(40).optional(),
});
