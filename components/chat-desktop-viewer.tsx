"use client"

import { MaximizeIcon } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { loadChatDesktop } from "@/actions/chat"
import { SandboxVnc, type VncStatus } from "@/components/sandbox-vnc"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { usePaidAccess } from "@/hooks/use-paid-access"
import { upgradeRequired } from "@/lib/billing"
import { isUsageError } from "@/lib/usage-limits"
import { cn } from "@/lib/utils"

type DesktopPreview = Awaited<ReturnType<typeof loadChatDesktop>>

export function ChatDesktopViewer({
  chatId,
  visible,
}: {
  chatId: string
  visible: boolean
}) {
  const { checkAccess, showUpgrade, paid, isLoaded } = usePaidAccess()
  const [preview, setPreview] = useState<DesktopPreview>()
  const [status, setStatus] = useState<VncStatus>("connecting")
  const [attempt, setAttempt] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const [bounds, setBounds] = useState<DOMRect>()
  const anchorRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const desktopRef = useRef<HTMLDivElement>(null)
  const pendingRef = useRef<Promise<DesktopPreview> | undefined>(undefined)

  useEffect(() => {
    if (!visible) return

    let active = true
    pendingRef.current ??= loadChatDesktop(chatId).catch(() => ({
      error: "Could not connect to the desktop.",
    }))
    void pendingRef.current.then((result) => {
      if (!active) return
      setPreview(result)
      if ("code" in result && result.code === upgradeRequired.code)
        showUpgrade()
    })

    return () => {
      active = false
    }
  }, [attempt, chatId, visible, showUpgrade])

  useEffect(() => {
    const anchor = anchorRef.current
    if (!anchor || !visible) return

    const measure = () => setBounds(anchor.getBoundingClientRect())
    const observer = new ResizeObserver(measure)
    observer.observe(anchor)
    window.addEventListener("resize", measure)
    window.addEventListener("scroll", measure, true)
    measure()

    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", measure, true)
    }
  }, [visible])

  const socketUrl =
    (!isLoaded || paid) && preview && "socketUrl" in preview
      ? preview.socketUrl
      : undefined
  const error =
    preview && "error" in preview
      ? preview.error
      : status === "disconnected"
        ? "The desktop connection was lost."
        : undefined

  const connectionNotice = (
    <div className="relative z-20 flex flex-col items-center gap-2 rounded-lg bg-background p-4 text-center text-sm">
      <p role="status" className="text-muted-foreground">
        {error ?? "Connecting to desktop…"}
      </p>
      {error && isUsageError(error) ? (
        <Link href="/usage" className="underline">
          View usage
        </Link>
      ) : (
        error && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (!checkAccess()) return
              pendingRef.current = undefined
              setFullscreen(false)
              setStatus("connecting")
              setPreview(undefined)
              setAttempt((current) => current + 1)
            }}
          >
            Retry
          </Button>
        )
      )}
    </div>
  )

  return (
    <div
      ref={anchorRef}
      className="relative flex aspect-[4/3] max-h-full w-full items-center justify-center bg-muted"
    >
      {visible && !fullscreen && status !== "connected" && connectionNotice}
      {socketUrl && (
        <Dialog
          open={fullscreen}
          disablePointerDismissal
          onOpenChange={(open, details) => {
            if (open || details.reason === "close-press") setFullscreen(open)
            else details.cancel()
          }}
        >
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            aria-label="Open desktop fullscreen"
            aria-haspopup="dialog"
            aria-expanded={fullscreen}
            className="absolute inset-0 z-20 size-full cursor-zoom-in items-end justify-end rounded-none bg-transparent p-2 hover:bg-transparent focus-visible:ring-inset"
            hidden={status !== "connected"}
            tabIndex={visible ? 0 : -1}
            onClick={() => {
              if (checkAccess()) setFullscreen(true)
            }}
          >
            <span className="inline-flex items-center gap-1.5 rounded-md bg-background px-2 py-1 text-xs text-foreground">
              <MaximizeIcon aria-hidden="true" />
              Fullscreen
            </span>
          </Button>
          {/* Keep the VNC canvas mounted while changing its size and input mode. */}
          <DialogContent
            keepMounted
            showCloseButton={false}
            hidden={false}
            inert={!fullscreen}
            aria-hidden={!fullscreen}
            initialFocus={desktopRef}
            finalFocus={triggerRef}
            overlayClassName={fullscreen ? undefined : "hidden"}
            className={cn(
              "top-0 left-0 flex max-w-none translate-0 flex-col gap-0 overflow-hidden rounded-none p-0 ring-0 sm:max-w-none data-open:animate-none data-closed:animate-none",
              fullscreen ? "h-dvh w-dvw" : "pointer-events-none z-10"
            )}
            style={
              fullscreen
                ? undefined
                : {
                    top: bounds?.top,
                    left: bounds?.left,
                    width: bounds?.width,
                    height: bounds?.height,
                    visibility: visible && bounds ? "visible" : "hidden",
                  }
            }
          >
            {fullscreen && (
              <div className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2">
                <DialogTitle>Sandbox desktop</DialogTitle>
                <DialogClose render={<Button variant="outline" size="sm" />}>
                  Close
                </DialogClose>
              </div>
            )}
            <SandboxVnc
              socketUrl={socketUrl}
              interactive={fullscreen}
              targetRef={desktopRef}
              status={status}
              onStatusChange={setStatus}
            />
            {fullscreen && status !== "connected" && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center [&>div]:pointer-events-auto">
                {connectionNotice}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
