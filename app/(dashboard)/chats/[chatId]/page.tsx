import { notFound } from "next/navigation"

import { ChatConversation } from "@/components/chat"
import {
  ChatDesktopPanel,
  ChatDesktopPanelProvider,
} from "@/components/chat-desktop-panel"
import { ChatHeader } from "@/components/chat-header"
import { ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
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
    <ChatDesktopPanelProvider>
      <div className="h-dvh min-w-0 overflow-hidden">
        <ResizablePanelGroup orientation="horizontal">
          <ResizablePanel id="chat-content" style={{ overflow: "hidden" }}>
            <div className="flex h-full min-h-0 min-w-0 flex-col">
              <ChatHeader
                name={name}
                avatarSeed={chat.bot?.avatar ?? chat.id}
                bot={chat.bot}
              />
              <ChatConversation key={chat.id} chatId={chat.id} name={name} />
            </div>
          </ResizablePanel>
          <ChatDesktopPanel chatId={chat.id} />
        </ResizablePanelGroup>
      </div>
    </ChatDesktopPanelProvider>
  )
}
