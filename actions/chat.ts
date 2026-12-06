"use server"

import { auth as clerkAuth } from "@clerk/nextjs/server"
import { and, eq, inArray } from "drizzle-orm"
import { nanoid } from "nanoid"
import { revalidatePath } from "next/cache"
import { notFound } from "next/navigation"
import { auth } from "@trigger.dev/sdk"
import { chat, defaultStorage } from "@trigger.dev/sdk/ai"

import type { z } from "zod"

import { chatTurnDataSchema } from "@/lib/chat-validation"
import { getDesktopWebSocketUrl } from "@/lib/daytona"
import { db } from "@/lib/db"
import { createGroupChatSchema } from "@/lib/db/group-chat-validation"
import { bots, chatMembers, chats } from "@/lib/db/schema"
import { getChat } from "@/queries/chat"
import type { chatAgent } from "@/trigger/chat"

const startSession = chat.createStartSessionAction<typeof chatAgent>("chat")
const loadTranscript = chat.createLoadTranscriptAction(defaultStorage)

export async function createGroupChat(
  input: unknown
): Promise<{ ok: true; chatId: string } | { ok: false; error: string }> {
  const { userId } = await clerkAuth()
  if (!userId)
    return { ok: false, error: "Sign in again to create a group chat." }

  const parsed = createGroupChatSchema.safeParse(input)
  if (!parsed.success)
    return { ok: false, error: "Check the group details and try again." }

  const { name, botIds } = parsed.data
  const chatId = nanoid()

  try {
    const ownedBots = await db
      .select({ id: bots.id })
      .from(bots)
      .where(and(eq(bots.userId, userId), inArray(bots.id, botIds)))

    if (ownedBots.length !== botIds.length) {
      return { ok: false, error: "Some selected bots are no longer available." }
    }

    await db.batch([
      db.insert(chats).values({ id: chatId, userId, kind: "group", name }),
      db.insert(chatMembers).values(botIds.map((botId) => ({ chatId, botId }))),
    ])
  } catch {
    return { ok: false, error: "Could not create the group chat. Try again." }
  }

  revalidatePath("/", "layout")
  return { ok: true, chatId }
}

export async function loadChatDesktop(
  chatId: string
): Promise<{ socketUrl: string } | { error: string }> {
  const chat = await getChat(chatId)
  if (!chat?.sandboxId) return { error: "This chat has no desktop." }

  try {
    return { socketUrl: await getDesktopWebSocketUrl(chat.sandboxId) }
  } catch {
    return { error: "Could not connect to the desktop." }
  }
}

export async function startChatSession(
  chatId: string,
  clientData?: z.infer<typeof chatTurnDataSchema>
) {
  if (!(await getChat(chatId))) notFound()

  return startSession({ chatId, clientData })
}

export async function mintChatAccessToken(chatId: string) {
  if (!(await getChat(chatId))) notFound()

  return auth.createPublicToken({
    scopes: { read: { sessions: chatId }, write: { sessions: chatId } },
    expirationTime: "1h",
  })
}

export async function loadChatTranscript({ chatId }: { chatId: string }) {
  if (!(await getChat(chatId))) notFound()

  const { messages, cursors } = await loadTranscript({ chatId })
  return { messages, cursors }
}
