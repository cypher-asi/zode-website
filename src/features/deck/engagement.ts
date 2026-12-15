import { z } from "zod";

export const submittedEmail = z.string().trim().max(254).toLowerCase().pipe(z.email());
export const MAX_INTERVAL_MS = 15_000;
export const deckInterval = z.strictObject({
  session: z.uuid(),
  visit: z.uuid(),
  event: z.uuid(),
  slide: z.string().min(1).max(100),
  end: z.int().positive(),
  duration: z.int().min(0).max(MAX_INTERVAL_MS),
});
