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
import {
  Sidebar,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { usePaidAccess } from "@/hooks/use-paid-access"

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
  const { checkAccess } = usePaidAccess()
  const { state: sidebarState } = useSidebar()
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
      <Sidebar collapsible="icon">
        <SidebarHeader className="group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-1">
          <div className="flex justify-end">{createMenu}</div>
          <Button
            type="button"
            variant="outline"
            aria-label="Search chats"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-keyshortcuts="Meta+K Control+K"
            className="h-8 w-full min-w-0 justify-start rounded-lg border-input bg-transparent px-2.5 py-1 text-base font-normal text-muted-foreground transition-colors outline-none group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:text-sidebar-foreground group-data-[collapsible=icon]:hover:bg-sidebar-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
            onClick={() => setOpen(true)}
          >
            <SearchIcon data-icon="inline-start" aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">Search</span>
            <Kbd
              className="ml-auto bg-transparent group-data-[collapsible=icon]:hidden"
              aria-hidden="true"
            >
              ⌘K
            </Kbd>
          </Button>
        </SidebarHeader>
        {children}
        <SidebarRail
          type="button"
          tabIndex={0}
          aria-expanded={sidebarState === "expanded"}
          className="flex focus-visible:after:bg-sidebar-ring"
        />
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
                    if (checkAccess()) router.push(chat.href)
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
