import { UserButton } from "@clerk/nextjs"
import { auth } from "@clerk/nextjs/server"
import { desc, eq } from "drizzle-orm"
import { nanoid } from "nanoid"

import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { db } from "@/lib/db"
import { bots } from "@/lib/db/schema"

export default async function Page() {
  const { userId } = await auth.protect()
  const userBots = await db
    .select({
      id: bots.id,
      name: bots.name,
      job: bots.job,
      avatar: bots.avatar,
    })
    .from(bots)
    .where(eq(bots.userId, userId))
    .orderBy(desc(bots.createdAt))
  const avatarSeed = nanoid()

  return (
    <main className="relative grid min-h-svh place-items-center bg-background text-foreground">
      <div className="absolute end-6 top-6">
        <UserButton />
      </div>
      {userBots.length === 0 ? (
        <Empty className="gap-7 px-6 py-20">
          <EmptyHeader className="max-w-[37rem] gap-4">
            <EmptyMedia className="mb-5">
              <ChatAvatar seed={avatarSeed} className="size-13 rounded-full" />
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
            <BotDialog initialAvatar={avatarSeed} />
          </EmptyContent>
        </Empty>
      ) : (
        <section className="w-full max-w-2xl self-start px-6 py-24">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-medium">Your bots</h1>
            <BotDialog initialAvatar={avatarSeed} />
          </header>
          <ItemGroup>
            {userBots.map((bot) => (
              <Item key={bot.id} role="listitem" variant="outline">
                <ItemMedia>
                  <ChatAvatar seed={bot.avatar} className="size-10" />
                </ItemMedia>
                <ItemContent className="min-w-0 wrap-anywhere">
                  <ItemTitle>{bot.name}</ItemTitle>
                  <ItemDescription>{bot.job}</ItemDescription>
                </ItemContent>
              </Item>
            ))}
          </ItemGroup>
        </section>
      )}
    </main>
  )
}
