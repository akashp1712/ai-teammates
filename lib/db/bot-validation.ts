import { createInsertSchema } from "drizzle-zod"
import { z } from "zod"

import { bots } from "@/lib/db/schema"

export const botInsertSchema = createInsertSchema(bots, {
  name: (schema) => schema.trim().min(1, "Enter a name.").max(100),
  job: (schema) => schema.trim().min(1, "Enter a job.").max(160),
  instructions: (schema) => schema.trim().max(8000),
  avatar: (schema) => schema.trim().min(1, "Choose a face.").max(128),
})

export const createBotSchema = botInsertSchema
  .pick({ name: true, job: true, instructions: true, avatar: true })
  .required({ avatar: true })

export type CreateBotValues = z.infer<typeof createBotSchema>

export type EditableBot = Pick<
  typeof bots.$inferSelect,
  "id" | "name" | "job" | "instructions" | "avatar"
>
