import { auth } from "@clerk/nextjs/server"
import { notFound } from "next/navigation"

import { ChatConversation } from "@/components/chat"
import {
  ChatDesktopPanel,
  ChatDesktopPanelProvider,
} from "@/components/chat-desktop-panel"
import { ChatHeader } from "@/components/chat-header"
import { PaidChatBlocked } from "@/components/paid-chat-blocked"
import { ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { paidPlan } from "@/lib/billing"
import { getUserChatBots } from "@/queries/bots"
import { getChat } from "@/queries/chat"

export default async function ChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>
}) {
  const { has } = await auth.protect()
  if (!has({ plan: paidPlan })) return <PaidChatBlocked />

  const { chatId } = await params
  const chat = await getChat(chatId)

  if (!chat) notFound()

  const name = chat.bot?.name ?? chat.name ?? "Chat"
  const group =
    chat.kind === "group"
      ? { id: chat.id, members: chat.members, bots: await getUserChatBots() }
      : undefined
  const conversation = (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <ChatHeader
        name={name}
        avatarSeed={chat.bot?.avatar ?? chat.id}
        bot={chat.bot}
        group={group}
      />
      <ChatConversation
        key={chat.id}
        chatId={chat.id}
        name={name}
        groupMembers={group?.members}
        groupBots={group?.bots}
      />
    </div>
  )

  if (chat.kind === "group") {
    return <div className="h-dvh min-w-0 overflow-hidden">{conversation}</div>
  }

  return (
    <ChatDesktopPanelProvider>
      <div className="h-dvh min-w-0 overflow-hidden">
        <ResizablePanelGroup orientation="horizontal">
          <ResizablePanel id="chat-content" style={{ overflow: "hidden" }}>
            {conversation}
          </ResizablePanel>
          <ChatDesktopPanel chatId={chat.id} />
        </ResizablePanelGroup>
      </div>
    </ChatDesktopPanelProvider>
  )
}
