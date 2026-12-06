"use server"

import { auth } from "@clerk/nextjs/server"
import { and, eq } from "drizzle-orm"
import { nanoid } from "nanoid"
import { refresh, revalidatePath } from "next/cache"

import { createBotSandbox, deleteBotSandbox } from "@/lib/daytona"
import { db } from "@/lib/db"
import { createBotSchema } from "@/lib/db/bot-validation"
import { bots, chatMembers, chats } from "@/lib/db/schema"
import { getBotSandbox } from "@/queries/bots"

export async function createBot(
  input: unknown
): Promise<{ ok: true; chatId: string } | { ok: false; error: string }> {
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

  let sandboxId: string
  try {
    sandboxId = await createBotSandbox(botId)
  } catch {
    return {
      ok: false,
      error: "Could not set up the bot’s sandbox. Try again.",
    }
  }

  try {
    await db.batch([
      db.insert(bots).values({
        id: botId,
        userId,
        name,
        job,
        avatar,
        instructions: instructions || null,
        sandboxId,
      }),
      db
        .insert(chats)
        .values({ id: chatId, userId, kind: "direct", directBotId: botId }),
      db.insert(chatMembers).values({ chatId, botId }),
    ])
  } catch {
    try {
      // A lost response does not mean the database rejected the transaction.
      const savedBot = await getBotSandbox(botId, userId)
      if (!savedBot) {
        await deleteBotSandbox(sandboxId)
        return { ok: false, error: "Could not create the bot. Try again." }
      }
    } catch {
      console.error("Could not reconcile the bot and its Daytona sandbox.", {
        botId,
        sandboxId,
      })
      return { ok: false, error: "Could not confirm that the bot was created." }
    }
  }

  revalidatePath("/")
  return { ok: true, chatId }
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
    const bot = await getBotSandbox(botId, userId)
    if (!bot) {
      return { ok: false, error: "Bot not found." }
    }

    if (bot.sandboxId) {
      await deleteBotSandbox(bot.sandboxId)
    }

    await db
      .delete(bots)
      .where(and(eq(bots.id, botId), eq(bots.userId, userId)))
  } catch {
    return { ok: false, error: "Could not delete the bot. Try again." }
  }

  refresh()
  return { ok: true }
}
