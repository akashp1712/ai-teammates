import "server-only"

import { auth } from "@clerk/nextjs/server"
import { and, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { chats } from "@/lib/db/schema"
import { chatBotOptions, firstChatBot } from "@/queries/chat-bot"

export async function getChat(chatId: string) {
  const { userId } = await auth.protect()
  const firstBot = firstChatBot()
  const chatBots = chatBotOptions()

  const [chat] = await db
    .select({
      id: chats.id,
      name: chats.name,
      kind: chats.kind,
      members: chatBots.members,
      sandboxId: firstBot.sandboxId,
      bot: {
        id: firstBot.botId,
        name: firstBot.name,
        avatar: firstBot.avatar,
        job: firstBot.job,
        instructions: firstBot.instructions,
      },
    })
    .from(chats)
    .innerJoinLateral(chatBots, sql`true`)
    .leftJoinLateral(firstBot, sql`true`)
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1)

  return chat
}
