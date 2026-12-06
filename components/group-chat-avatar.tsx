import { ChatAvatar } from "@/components/chat-avatar"
import type { ChatBotOption } from "@/lib/chat-validation"
import { cn } from "@/lib/utils"

const positions = [
  [],
  ["inset-0 size-full"],
  [
    "left-0 top-1/2 size-[64%] -translate-y-1/2",
    "right-0 top-1/2 size-[64%] -translate-y-1/2",
  ],
  [
    "left-1/2 top-0 size-1/2 -translate-x-1/2",
    "bottom-0 left-0 size-1/2",
    "bottom-0 right-0 size-1/2",
  ],
  [
    "left-0 top-0 size-1/2",
    "right-0 top-0 size-1/2",
    "bottom-0 left-0 size-1/2",
    "bottom-0 right-0 size-1/2",
  ],
]

export function GroupChatAvatar({
  members,
  fallbackSeed,
  className,
}: {
  members: ChatBotOption[]
  fallbackSeed: string
  className?: string
}) {
  if (members.length === 0) {
    return (
      <ChatAvatar seed={fallbackSeed} className={cn("size-8", className)} />
    )
  }

  const layout = positions[Math.min(members.length, 4)]
  const remaining = members.length - 3

  return (
    <span
      aria-hidden="true"
      className={cn("@container relative block size-8 shrink-0", className)}
    >
      {members.slice(0, 3).map((bot, index) => (
        <ChatAvatar
          key={bot.id}
          seed={bot.avatar}
          className={cn("absolute rounded-full bg-background", layout[index])}
        />
      ))}
      {remaining > 0 && (
        <span
          className={cn(
            "absolute grid place-items-center rounded-full bg-muted text-[clamp(5px,25cqw,9px)] leading-none font-medium text-muted-foreground",
            layout[3]
          )}
        >
          +{remaining}
        </span>
      )}
    </span>
  )
}
