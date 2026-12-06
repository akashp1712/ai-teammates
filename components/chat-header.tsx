import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { ChatDesktopToggle } from "@/components/chat-desktop-panel"
import { GroupChatAvatar } from "@/components/group-chat-avatar"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import type { ChatBotOption } from "@/lib/chat-validation"
import type { EditableBot } from "@/lib/db/bot-validation"
import { cn } from "@/lib/utils"

export function ChatHeader({
  name,
  avatarSeed,
  bot,
  groupMembers,
}: {
  name: string
  avatarSeed: string
  bot: EditableBot | null
  groupMembers?: ChatBotOption[]
}) {
  const identity = (
    <>
      {groupMembers ? (
        <GroupChatAvatar
          members={groupMembers}
          fallbackSeed={avatarSeed}
          className="size-4"
        />
      ) : (
        <ChatAvatar seed={avatarSeed} className="size-4 shrink-0" />
      )}
      <span className="truncate">{name}</span>
    </>
  )

  return (
    <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
      <h1 className={cn("min-w-0 text-sm font-medium", bot && "-ml-2.5")}>
        {bot ? (
          <BotDialog
            key={bot.id}
            bot={bot}
            trigger={
              <DialogTrigger
                aria-label={`Edit ${name}`}
                render={<Button variant="ghost" className="max-w-full gap-2" />}
              >
                {identity}
              </DialogTrigger>
            }
          />
        ) : (
          <span className="flex items-center gap-2">{identity}</span>
        )}
      </h1>
      {!groupMembers && <ChatDesktopToggle />}
    </header>
  )
}
