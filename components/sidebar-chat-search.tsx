"use client"

import { SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { type ReactNode, useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { Sidebar, SidebarHeader } from "@/components/ui/sidebar"

export function SidebarChatSearch({
  createMenu,
  results,
  children,
}: {
  createMenu: ReactNode
  results: {
    id: string
    href: string
    keywords: string[]
    content: ReactNode
  }[]
  children: ReactNode
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key?.toLowerCase() !== "k" ||
        (!event.metaKey && !event.ctrlKey) ||
        event.altKey ||
        event.shiftKey
      ) {
        return
      }

      event.preventDefault()
      if (!event.repeat) setOpen((current) => !current)
    }

    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <>
      <Sidebar>
        <SidebarHeader>
          <div className="flex justify-end">{createMenu}</div>
          <Button
            type="button"
            variant="outline"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-keyshortcuts="Meta+K Control+K"
            className="h-8 w-full min-w-0 justify-start rounded-lg border-input bg-transparent px-2.5 py-1 text-base font-normal text-muted-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
            onClick={() => setOpen(true)}
          >
            <SearchIcon data-icon="inline-start" aria-hidden="true" />
            Search
            <Kbd className="ml-auto bg-transparent" aria-hidden="true">
              ⌘K
            </Kbd>
          </Button>
        </SidebarHeader>
        {children}
      </Sidebar>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search chats"
        description="Search your chats by name or message preview."
      >
        <Command>
          <CommandInput aria-label="Search chats" placeholder="Search chats…" />
          <CommandList>
            <CommandEmpty>No chats found.</CommandEmpty>
            <CommandGroup>
              {results.map((chat) => (
                <CommandItem
                  key={chat.id}
                  value={chat.id}
                  keywords={chat.keywords}
                  className="gap-3 [&>svg:last-child]:hidden"
                  onSelect={() => {
                    setOpen(false)
                    router.push(chat.href)
                  }}
                >
                  {chat.content}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
