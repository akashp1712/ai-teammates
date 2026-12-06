import { UserButton } from "@clerk/nextjs"
import { formatDistanceStrict } from "date-fns"
import { PlusIcon, UsersIcon } from "lucide-react"
import { nanoid } from "nanoid"
import Link from "next/link"

import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { SidebarChatSearch } from "@/components/sidebar-chat-search"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { getUserChats } from "@/queries/bots"

export async function AppSidebar() {
  const chats = await getUserChats()
  const now = new Date()
  const chatRows = chats.map((chat) => {
    const name = chat.name ?? chat.bot?.name ?? "Chat"

    return {
      id: chat.id,
      href: `/chats/${encodeURIComponent(chat.id)}`,
      keywords: [name, chat.lastMessagePreview ?? ""],
      content: (
        <>
          <ChatAvatar
            seed={chat.bot?.avatar ?? chat.id}
            className="size-8 shrink-0"
          />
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
      createMenu={
        <BotDialog
          initialAvatar={nanoid()}
          trigger={
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                aria-label="Create"
                render={<Button variant="secondary" size="icon" />}
              >
                <PlusIcon aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-max">
                <DropdownMenuItem nativeButton render={<DialogTrigger />}>
                  <PlusIcon data-icon="inline-start" aria-hidden="true" />
                  Create new bot
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <UsersIcon data-icon="inline-start" aria-hidden="true" />
                  Create group chat
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
        />
      }
      results={chatRows}
    >
      <SidebarContent>
        <SidebarGroup aria-label="Chats">
          <SidebarGroupContent>
            <SidebarMenu>
              {chatRows.map((chat) => (
                <SidebarMenuItem key={chat.id}>
                  <SidebarMenuButton
                    size="lg"
                    render={<Link href={chat.href} prefetch={false} />}
                    className="gap-3"
                  >
                    {chat.content}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="mt-auto">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<div />}
              className="relative p-0 has-focus-visible:ring-2"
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
                    userButtonBox: "w-full justify-start gap-2!",
                    userButtonAvatarBox: "order-first size-[1.5rem]! shrink-0",
                    userButtonOuterIdentifier:
                      "min-w-0 truncate ps-0! text-sm! font-normal! text-inherit!",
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
