import { notFound } from "next/navigation"

import { ChatConversation } from "@/components/chat-conversation"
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

  const name = chat.bot?.name ?? chat.name ?? "Chat"

  return (
    <div className="flex h-svh min-w-0 flex-col">
      <ChatHeader
        name={name}
        avatarSeed={chat.bot?.avatar ?? chat.id}
        bot={chat.bot}
      />
      <ChatConversation key={chat.id} chatId={chat.id} name={name} />
    </div>
  )
}
