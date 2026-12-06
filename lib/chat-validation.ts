import { z } from "zod"

export const chatPromptSchema = z.object({
  text: z.string().trim().min(1, "Enter a message."),
})
