import { notFound } from "next/navigation"

import { ChatHeader } from "@/components/chat-header"
import { getChat } from "@/queries/chat"

export default async function ChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>
}) {
  const { chatId } = await params
  const chat = await getChat(chatId)

  if (!chat) notFound()

  return (
    <ChatHeader
      name={chat.bot?.name ?? chat.name ?? "Chat"}
      avatarSeed={chat.bot?.avatar ?? chat.id}
      bot={chat.bot}
    />
  )
}
