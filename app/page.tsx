import { UserButton } from "@clerk/nextjs"
import { auth } from "@clerk/nextjs/server"
import { PlusIcon } from "lucide-react"
import { nanoid } from "nanoid"

import { ChatAvatar } from "@/components/chat-avatar"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export default async function Page() {
  await auth.protect()

  return (
    <main className="relative grid min-h-svh place-items-center bg-background text-foreground">
      <div className="absolute end-6 top-6">
        <UserButton />
      </div>
      <Empty className="gap-7 px-6 py-20">
        <EmptyHeader className="max-w-[37rem] gap-4">
          <EmptyMedia className="mb-5">
            <ChatAvatar seed={nanoid()} className="size-13 rounded-full" />
          </EmptyMedia>
          <EmptyTitle className="text-xl sm:text-[22px]">
            <h1>Meet your first bot</h1>
          </EmptyTitle>
          <EmptyDescription className="text-lg/7 text-wrap sm:text-[22px]/9">
            Every bot gets its own personality, memory, and face. Spin one up
            and start the conversation.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled
            focusableWhenDisabled
            className="h-12 gap-2.5 rounded-2xl px-4 text-lg sm:text-[22px]"
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Create a new bot
          </Button>
        </EmptyContent>
      </Empty>
    </main>
  )
}
