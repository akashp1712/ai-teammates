"use server"

import { auth } from "@clerk/nextjs/server"
import { nanoid } from "nanoid"
import { revalidatePath } from "next/cache"

import { db } from "@/lib/db"
import { createBotSchema } from "@/lib/db/bot-validation"
import { bots, chatMembers, chats } from "@/lib/db/schema"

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
  const botId = nanoid()
  const chatId = nanoid()

  try {
    await db.batch([
      db.insert(bots).values({
        id: botId,
        userId,
        name,
        job,
        avatar,
        instructions: instructions || null,
      }),
      db.insert(chats).values({ id: chatId, userId, kind: "direct" }),
      db.insert(chatMembers).values({ chatId, botId }),
    ])
  } catch {
    return { ok: false, error: "Could not create the bot. Try again." }
  }

  revalidatePath("/")
  return { ok: true }
}
