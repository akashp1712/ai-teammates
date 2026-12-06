"use server"

import { auth } from "@clerk/nextjs/server"
import { and, eq } from "drizzle-orm"
import { nanoid } from "nanoid"
import { refresh, revalidatePath } from "next/cache"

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
      db
        .insert(chats)
        .values({ id: chatId, userId, kind: "direct", directBotId: botId }),
      db.insert(chatMembers).values({ chatId, botId }),
    ])
  } catch {
    return { ok: false, error: "Could not create the bot. Try again." }
  }

  revalidatePath("/")
  return { ok: true }
}

export async function updateBot(
  botId: unknown,
  input: unknown
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { userId, isAuthenticated } = await auth()

  if (!isAuthenticated || !userId) {
    return { ok: false, error: "Sign in again to update the bot." }
  }

  const parsed = createBotSchema.safeParse(input)
  if (typeof botId !== "string" || !botId || !parsed.success) {
    return { ok: false, error: "Check the bot details and try again." }
  }

  const { name, job, instructions, avatar } = parsed.data

  try {
    const [updated] = await db
      .update(bots)
      .set({ name, job, avatar, instructions: instructions || null })
      .where(and(eq(bots.id, botId), eq(bots.userId, userId)))
      .returning({ id: bots.id })

    if (!updated) {
      return { ok: false, error: "Bot not found." }
    }
  } catch {
    return { ok: false, error: "Could not update the bot. Try again." }
  }

  refresh()
  return { ok: true }
}

export async function deleteBot(
  botId: unknown
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { userId, isAuthenticated } = await auth()

  if (!isAuthenticated || !userId) {
    return { ok: false, error: "Sign in again to delete the bot." }
  }

  if (typeof botId !== "string" || !botId) {
    return { ok: false, error: "Bot not found." }
  }

  try {
    const [deleted] = await db
      .delete(bots)
      .where(and(eq(bots.id, botId), eq(bots.userId, userId)))
      .returning({ id: bots.id })

    if (!deleted) {
      return { ok: false, error: "Bot not found." }
    }
  } catch {
    return { ok: false, error: "Could not delete the bot. Try again." }
  }

  refresh()
  return { ok: true }
}
