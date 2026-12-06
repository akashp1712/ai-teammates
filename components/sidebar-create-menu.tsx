"use client"

import { PlusIcon, UsersIcon } from "lucide-react"
import { useState } from "react"

import { BotDialog } from "@/components/bot-dialog"
import { GroupChatDialog } from "@/components/group-chat-dialog"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import { usePaidAccess } from "@/hooks/use-paid-access"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { ChatBotOption } from "@/lib/chat-validation"

export function SidebarCreateMenu({
  initialAvatar,
  bots,
}: {
  initialAvatar: string
  bots: ChatBotOption[]
}) {
  const [groupOpen, setGroupOpen] = useState(false)
  const { checkAccess } = usePaidAccess()

  return (
    <>
      <BotDialog
        initialAvatar={initialAvatar}
        trigger={
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              aria-label="Create"
              render={
                <Button
                  variant="secondary"
                  size="icon"
                  className="group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:text-sidebar-foreground group-data-[collapsible=icon]:hover:bg-sidebar-accent"
                />
              }
            >
              <PlusIcon aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-max">
              <DropdownMenuGroup>
                <DropdownMenuItem nativeButton render={<DialogTrigger />}>
                  <PlusIcon data-icon="inline-start" aria-hidden="true" />
                  Create new bot
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    if (checkAccess()) setGroupOpen(true)
                  }}
                >
                  <UsersIcon data-icon="inline-start" aria-hidden="true" />
                  Create group chat
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />
      <GroupChatDialog
        bots={bots}
        open={groupOpen}
        onOpenChange={setGroupOpen}
      />
    </>
  )
}
