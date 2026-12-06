import "server-only"

import { auth } from "@clerk/nextjs/server"
import { desc, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { chats } from "@/lib/db/schema"
import { firstChatBotForUser } from "@/queries/chat"

export async function getUserChats() {
  const { userId } = await auth.protect()

  const firstBot = firstChatBotForUser(userId)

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
