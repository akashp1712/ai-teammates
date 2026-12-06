import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { ChatDesktopToggle } from "@/components/chat-desktop-panel"
import { GroupChatAvatar } from "@/components/group-chat-avatar"
import { GroupChatDialog } from "@/components/group-chat-dialog"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import type { ChatBotOption } from "@/lib/chat-validation"
import type { EditableBot } from "@/lib/db/bot-validation"
import { cn } from "@/lib/utils"

export function ChatHeader({
  name,
  avatarSeed,
  bot,
  group,
}: {
  name: string
  avatarSeed: string
  bot: EditableBot | null
  group?: { id: string; members: ChatBotOption[]; bots: ChatBotOption[] }
}) {
  const identity = (
    <>
      {group ? (
        <GroupChatAvatar
          members={group.members}
          fallbackSeed={avatarSeed}
          className="size-4"
        />
      ) : (
        <ChatAvatar seed={avatarSeed} className="size-4 shrink-0" />
      )}
      <span className="truncate">{name}</span>
    </>
  )

  const editTrigger = (
    <DialogTrigger
      aria-label={`Edit ${name}`}
      render={<Button variant="ghost" className="max-w-full gap-2" />}
    >
      {identity}
    </DialogTrigger>
  )

  return (
    <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
      <h1
        className={cn(
          "min-w-0 text-sm font-medium",
          (group || bot) && "-ml-2.5"
        )}
      >
        {group ? (
          <GroupChatDialog
            key={group.id}
            bots={group.bots}
            group={{
              id: group.id,
              name,
              botIds: group.members.map((member) => member.id),
            }}
            trigger={editTrigger}
          />
        ) : bot ? (
          <BotDialog key={bot.id} bot={bot} trigger={editTrigger} />
        ) : (
          <span className="flex items-center gap-2">{identity}</span>
        )}
      </h1>
      {!group && <ChatDesktopToggle />}
    </header>
  )
}
