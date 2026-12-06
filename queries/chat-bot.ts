import { and, asc, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db/client"
import { bots, chatMembers, chats } from "@/lib/db/schema"

export function firstChatBot() {
  return db
    .select({
      botId: bots.id,
      name: bots.name,
      avatar: bots.avatar,
      job: bots.job,
      instructions: bots.instructions,
      sandboxId: bots.sandboxId,
    })
    .from(chatMembers)
    .innerJoin(
      bots,
      and(eq(bots.id, chatMembers.botId), eq(bots.userId, chats.userId))
    )
    .where(eq(chatMembers.chatId, chats.id))
    .orderBy(asc(chatMembers.joinedAt), asc(chatMembers.botId))
    .limit(1)
    .as("first_bot")
}

// The worker calls this with the chat ID from the server-created session.
export async function getChatBot(chatId: string) {
  const firstBot = firstChatBot()
  const [chat] = await db
    .select({
      bot: {
        name: firstBot.name,
        job: firstBot.job,
        instructions: firstBot.instructions,
        sandboxId: firstBot.sandboxId,
      },
    })
    .from(chats)
    .leftJoinLateral(firstBot, sql`true`)
    .where(eq(chats.id, chatId))
    .limit(1)

  return chat
}
