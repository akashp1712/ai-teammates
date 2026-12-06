import { UserButton } from "@clerk/nextjs"
import { formatDistanceStrict } from "date-fns"
import { nanoid } from "nanoid"

import { ChatAvatar } from "@/components/chat-avatar"
import { GroupChatAvatar } from "@/components/group-chat-avatar"
import { SidebarChatLink } from "@/components/sidebar-chat-link"
import { SidebarChatSearch } from "@/components/sidebar-chat-search"
import { SidebarCreateMenu } from "@/components/sidebar-create-menu"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { getUserChatBots, getUserChats } from "@/queries/bots"

export async function AppSidebar() {
  const [chats, bots] = await Promise.all([getUserChats(), getUserChatBots()])
  const now = new Date()
  const chatRows = chats.map((chat) => {
    const directBot = chat.kind === "direct" ? chat.members[0] : undefined
    const name = chat.name ?? directBot?.name ?? "Chat"

    return {
      id: chat.id,
      name,
      href: `/chats/${encodeURIComponent(chat.id)}`,
      keywords: [name, chat.lastMessagePreview ?? ""],
      content: (
        <>
          {chat.kind === "group" ? (
            <GroupChatAvatar
              members={chat.members}
              fallbackSeed={chat.id}
              className="group-data-[collapsible=icon]:size-5"
            />
          ) : (
            <ChatAvatar
              seed={directBot?.avatar ?? chat.id}
              className="size-8 shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate font-medium">{name}</span>
              <time
                dateTime={chat.lastMessageAt.toISOString()}
                className="shrink-0 text-xs text-muted-foreground"
              >
                {formatDistanceStrict(chat.lastMessageAt, now)}
              </time>
            </div>
            {chat.lastMessagePreview && (
              <p className="truncate text-xs text-muted-foreground">
                {chat.lastMessagePreview}
              </p>
            )}
          </div>
        </>
      ),
    }
  })

  return (
    <SidebarChatSearch
      createMenu={<SidebarCreateMenu initialAvatar={nanoid()} bots={bots} />}
      results={chatRows}
    >
      <SidebarContent className="group-data-[collapsible=icon]:overflow-y-auto!">
        <SidebarGroup
          aria-label="Chats"
          className="group-data-[collapsible=icon]:px-1"
        >
          <SidebarGroupContent>
            <SidebarMenu className="group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-1">
              {chatRows.map((chat) => (
                <SidebarMenuItem key={chat.id}>
                  <SidebarChatLink href={chat.href} name={chat.name}>
                    {chat.content}
                  </SidebarChatLink>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="mt-auto group-data-[collapsible=icon]:px-1">
        <SidebarMenu className="group-data-[collapsible=icon]:items-center">
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<div />}
              className="relative p-0 has-focus-visible:ring-2 group-data-[collapsible=icon]:[&_button]:px-0!"
            >
              <UserButton
                showName
                appearance={{
                  elements: {
                    userButtonTrigger: {
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      borderRadius: "var(--radius-md)",
                      paddingInline: "calc(var(--spacing) * 2)",
                      textAlign: "start",
                      backgroundColor: "transparent",
                      color: "inherit",
                      "&:hover, &:active": {
                        backgroundColor: "transparent",
                        color: "inherit",
                      },
                      "&:focus-visible": {
                        outline: "none",
                        boxShadow: "none",
                      },
                    },
                    userButtonBox:
                      "w-full justify-start gap-2! group-data-[collapsible=icon]:justify-center!",
                    userButtonAvatarBox: "order-first size-[1.5rem]! shrink-0",
                    userButtonOuterIdentifier:
                      "min-w-0 truncate ps-0! text-sm! font-normal! text-inherit! group-data-[collapsible=icon]:hidden!",
                  },
                }}
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </SidebarChatSearch>
  )
}
