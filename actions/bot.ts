"use server"

import { auth } from "@clerk/nextjs/server"
import { and, eq } from "drizzle-orm"
import { nanoid } from "nanoid"
import { refresh, revalidatePath } from "next/cache"

import { paidPlan, upgradeRequired, type ActionError } from "@/lib/billing"
import {
  createBotSandbox,
  deleteBotSandbox,
  SandboxProvisionError,
} from "@/lib/daytona"
import { db } from "@/lib/db"
import { createBotSchema } from "@/lib/db/bot-validation"
import { bots, chatMembers, chats } from "@/lib/db/schema"
import { getSubscriptionPeriod } from "@/lib/subscription"
import { finishSandboxUsage, reserveSandboxProvision } from "@/lib/usage-ledger"
import { UsageLimitError } from "@/lib/usage-limits"
import { getBotSandbox } from "@/queries/bots"

export async function createBot(
  input: unknown
): Promise<{ ok: true; chatId: string } | ActionError> {
  const { userId, isAuthenticated, has } = await auth()

  if (!isAuthenticated || !userId) {
    return { ok: false, error: "Sign in again to create a bot." }
  }
  if (!has({ plan: paidPlan })) return { ok: false, ...upgradeRequired }

  const parsed = createBotSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the bot details and try again." }
  }

  const { name, job, instructions, avatar } = parsed.data
  const botId = nanoid()
  const chatId = nanoid()

  let reservationId: string
  try {
    const period = await getSubscriptionPeriod(userId)
    if (!period) return { ok: false, ...upgradeRequired }
    reservationId = await reserveSandboxProvision(userId, period, botId)
  } catch (error) {
    return error instanceof UsageLimitError
      ? { ok: false, error: error.message }
      : { ok: false, error: "Could not verify sandbox usage. Try again." }
  }

  let sandboxId: string
  try {
    sandboxId = await createBotSandbox(botId)
  } catch (error) {
    if (error instanceof SandboxProvisionError && error.cleanedUp) {
      await finishSandboxUsage(reservationId, "provision").catch(() => {})
    }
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
      finishSandboxUsage(reservationId, "provision"),
    ])
  } catch {
    try {
      // A lost response does not mean the database rejected the transaction.
      const savedBot = await getBotSandbox(botId, userId)
      if (!savedBot) {
        await deleteBotSandbox(sandboxId)
        await finishSandboxUsage(reservationId, "provision")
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
): Promise<{ ok: true } | ActionError> {
  const { userId, isAuthenticated, has } = await auth()

  if (!isAuthenticated || !userId) {
    return { ok: false, error: "Sign in again to update the bot." }
  }
  if (!has({ plan: paidPlan })) return { ok: false, ...upgradeRequired }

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
): Promise<{ ok: true } | ActionError> {
  const { userId, isAuthenticated, has } = await auth()

  if (!isAuthenticated || !userId) {
    return { ok: false, error: "Sign in again to delete the bot." }
  }
  if (!has({ plan: paidPlan })) return { ok: false, ...upgradeRequired }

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
