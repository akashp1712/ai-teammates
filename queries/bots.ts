import "server-only"

import { auth } from "@clerk/nextjs/server"
import { and, desc, eq, inArray, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { bots, chats } from "@/lib/db/schema"
import { chatBotOptions } from "@/queries/chat-bot"

export async function getBotSandbox(botId: string, userId: string) {
  const [bot] = await db
    .select({ sandboxId: bots.sandboxId })
    .from(bots)
    .where(and(eq(bots.id, botId), eq(bots.userId, userId)))
    .limit(1)

  return bot
}

export async function getUserChatBots() {
  const { userId } = await auth.protect()

  return db
    .select({ id: bots.id, name: bots.name, avatar: bots.avatar })
    .from(bots)
    .where(eq(bots.userId, userId))
    .orderBy(desc(bots.createdAt), desc(bots.id))
}

export async function ownsChatBots(userId: string, botIds: string[]) {
  const owned = await db
    .select({ id: bots.id })
    .from(bots)
    .where(and(eq(bots.userId, userId), inArray(bots.id, botIds)))

  return owned.length === botIds.length
}

export async function getUserChats() {
  const { userId } = await auth.protect()
  const chatBots = chatBotOptions()

  return db
    .select({
      id: chats.id,
      name: chats.name,
      kind: chats.kind,
      members: chatBots.members,
      lastMessagePreview: chats.lastMessagePreview,
      lastMessageAt: chats.lastMessageAt,
    })
    .from(chats)
    .innerJoinLateral(chatBots, sql`true`)
    .where(eq(chats.userId, userId))
    .orderBy(desc(chats.lastMessageAt), desc(chats.id))
}
