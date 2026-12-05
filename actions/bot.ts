"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"

import { db } from "@/lib/db"
import { createBotSchema } from "@/lib/db/bot-validation"
import { bots } from "@/lib/db/schema"

export async function createBot(
  input: unknown
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { userId, isAuthenticated } = await auth()

  if (!isAuthenticated || !userId) {
    return { ok: false, error: "Sign in again to create a bot." }
  }

  const parsed = createBotSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the bot details and try again." }
  }

  const { name, job, instructions, avatar } = parsed.data
  try {
    await db.insert(bots).values({
      userId,
      name,
      job,
      avatar,
      instructions: instructions || null,
    })
  } catch {
    return { ok: false, error: "Could not create the bot. Try again." }
  }

  revalidatePath("/")
  return { ok: true }
}
