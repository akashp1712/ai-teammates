import { and, asc, eq, or, sql } from "drizzle-orm"

import type { ChatBotOption } from "@/lib/chat-validation"
import { db } from "@/lib/db/client"
import { bots, chatMembers, chats } from "@/lib/db/schema"

export function chatBotOptions() {
  return db
    .select({
      members: sql<ChatBotOption[]>`coalesce(jsonb_agg(
        jsonb_build_object('id', ${bots.id}, 'name', ${bots.name}, 'avatar', ${bots.avatar})
        order by ${chatMembers.joinedAt}, ${bots.id}
      ), '[]'::jsonb)`.as("members"),
    })
    .from(chatMembers)
    .innerJoin(bots, eq(bots.id, chatMembers.botId))
    .where(and(eq(chatMembers.chatId, chats.id), eq(bots.userId, chats.userId)))
    .as("chat_bot_options")
}

export async function getGroupChatBots(chatId: string) {
  return db
    .select({ id: bots.id, name: bots.name, job: bots.job })
    .from(chats)
    .innerJoin(chatMembers, eq(chatMembers.chatId, chats.id))
    .innerJoin(
      bots,
      and(eq(bots.id, chatMembers.botId), eq(bots.userId, chats.userId))
    )
    .where(and(eq(chats.id, chatId), eq(chats.kind, "group")))
    .orderBy(asc(chatMembers.joinedAt), asc(bots.id))
}

export function firstChatBot(botId?: string) {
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
    .where(
      and(
        eq(chatMembers.chatId, chats.id),
        or(
          and(eq(chats.kind, "direct"), eq(bots.id, chats.directBotId)),
          botId ? and(eq(chats.kind, "group"), eq(bots.id, botId)) : undefined
        )
      )
    )
    .orderBy(asc(chatMembers.joinedAt), asc(chatMembers.botId))
    .limit(1)
    .as("first_bot")
}

// The worker calls this with the chat ID from the server-created session.
export async function getChatBot(chatId: string, botId?: string) {
  const firstBot = firstChatBot(botId)
  const [chat] = await db
    .select({
      kind: chats.kind,
      userId: chats.userId,
      bot: {
        id: firstBot.botId,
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
