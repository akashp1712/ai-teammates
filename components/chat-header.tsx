import { MonitorIcon } from "lucide-react"

import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import type { EditableBot } from "@/lib/db/bot-validation"
import { cn } from "@/lib/utils"

export function ChatHeader({
  name,
  avatarSeed,
  bot,
}: {
  name: string
  avatarSeed: string
  bot: EditableBot | null
}) {
  const identity = (
    <>
      <ChatAvatar seed={avatarSeed} className="size-4 shrink-0" />
      <span className="truncate">{name}</span>
    </>
  )

  return (
    <header className="flex h-11 items-center justify-between gap-3 border-b border-border px-4">
      <h1 className={cn("min-w-0 text-sm font-medium", bot && "-ml-2.5")}>
        {bot ? (
          <BotDialog
            key={bot.id}
            bot={bot}
            trigger={
              <DialogTrigger
                aria-label={`Edit ${name}`}
                render={
                  <Button variant="ghost" className="max-w-full gap-2" />
                }
              >
                {identity}
              </DialogTrigger>
            }
          />
        ) : (
          <span className="flex items-center gap-2">{identity}</span>
        )}
      </h1>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Desktop"
        disabled
        className="disabled:opacity-100"
      >
        <MonitorIcon data-icon="inline-start" aria-hidden="true" />
      </Button>
    </header>
  )
}
