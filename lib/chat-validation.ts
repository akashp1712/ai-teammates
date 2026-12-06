import { z } from "zod"

import type { bots } from "@/lib/db/schema"

export type ChatBotOption = Pick<
  typeof bots.$inferSelect,
  "id" | "name" | "avatar"
>

export const chatTurnDataSchema = z
  .object({ botId: z.string().min(1).max(128).optional() })
  .default({})

export const chatPromptSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Enter a message.")
    .max(16_000, "Use 16,000 characters or fewer."),
})
