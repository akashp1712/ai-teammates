"use client"

import { MonitorIcon } from "lucide-react"
import { createContext, useContext, useState, type ReactNode } from "react"
import { usePanelRef } from "react-resizable-panels"

import { ChatDesktopViewer } from "@/components/chat-desktop-viewer"
import { Button } from "@/components/ui/button"
import { ResizableHandle, ResizablePanel } from "@/components/ui/resizable"
import { usePaidAccess } from "@/hooks/use-paid-access"

const desktopPanelId = "chat-desktop-panel"
const DesktopPanelContext = createContext<{
  panelRef: ReturnType<typeof usePanelRef>
  isOpen: boolean
  setIsOpen: (open: boolean) => void
} | null>(null)

export function ChatDesktopPanelProvider({
  children,
}: {
  children: ReactNode
}) {
  const panelRef = usePanelRef()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <DesktopPanelContext.Provider value={{ panelRef, isOpen, setIsOpen }}>
      {children}
    </DesktopPanelContext.Provider>
  )
}

function useDesktopPanel() {
  const context = useContext(DesktopPanelContext)
  if (!context)
    throw new Error("Chat desktop controls require a panel provider.")
  return context
}

export function ChatDesktopToggle() {
  const { panelRef, isOpen } = useDesktopPanel()
  const { checkAccess } = usePaidAccess()

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label="Desktop"
      aria-controls={desktopPanelId}
      aria-expanded={isOpen}
      onClick={() => {
        const panel = panelRef.current
        if (!panel) return
        if (panel.isCollapsed()) {
          if (checkAccess()) panel.expand()
        } else panel.collapse()
      }}
    >
      <MonitorIcon data-icon="inline-start" aria-hidden="true" />
    </Button>
  )
}

export function ChatDesktopPanel({ chatId }: { chatId: string }) {
  const { panelRef, isOpen, setIsOpen } = useDesktopPanel()

  return (
    <>
      <ResizableHandle
        aria-label="Resize desktop panel"
        disabled={!isOpen}
        className={isOpen ? undefined : "hidden"}
      />
      <ResizablePanel
        id={desktopPanelId}
        panelRef={panelRef}
        collapsible
        collapsedSize="0%"
        defaultSize="0%"
        minSize="25%"
        maxSize="65%"
        style={{ overflow: "hidden" }}
        onResize={({ asPercentage }) => setIsOpen(asPercentage > 0)}
      >
        <ChatDesktopViewer key={chatId} chatId={chatId} visible={isOpen} />
      </ResizablePanel>
    </>
  )
}
