import "server-only"

import { auth } from "@clerk/nextjs/server"
import { and, desc, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { bots, chats } from "@/lib/db/schema"
import { firstChatBot } from "@/queries/chat-bot"

export async function getBotSandbox(botId: string, userId: string) {
  const [bot] = await db
    .select({ sandboxId: bots.sandboxId })
    .from(bots)
    .where(and(eq(bots.id, botId), eq(bots.userId, userId)))
    .limit(1)

  return bot
}

export async function getUserChats() {
  const { userId } = await auth.protect()

  const firstBot = firstChatBot()

  return db
    .select({
      id: chats.id,
      name: chats.name,
      bot: { name: firstBot.name, avatar: firstBot.avatar },
      lastMessagePreview: chats.lastMessagePreview,
      lastMessageAt: chats.lastMessageAt,
    })
    .from(chats)
    .leftJoinLateral(firstBot, sql`true`)
    .where(eq(chats.userId, userId))
    .orderBy(desc(chats.lastMessageAt), desc(chats.id))
}
