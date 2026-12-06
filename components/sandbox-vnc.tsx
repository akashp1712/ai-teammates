"use client"

import type RFB from "@novnc/novnc"
import { type RefObject, useEffect, useRef } from "react"

export type VncStatus = "connecting" | "connected" | "disconnected"

export function SandboxVnc({
  socketUrl,
  interactive,
  targetRef,
  status,
  onStatusChange,
}: {
  socketUrl: string
  interactive: boolean
  targetRef: RefObject<HTMLDivElement | null>
  status: VncStatus
  onStatusChange: (status: VncStatus) => void
}) {
  const clientRef = useRef<RFB>(null)

  useEffect(() => {
    const target = targetRef.current
    if (!target) return

    let active = true
    let client: RFB | undefined
    const timeout = window.setTimeout(disconnect, 15_000)

    function connected() {
      window.clearTimeout(timeout)
      if (active) onStatusChange("connected")
    }

    function disconnected() {
      window.clearTimeout(timeout)
      if (active) onStatusChange("disconnected")
    }

    function disconnect() {
      disconnected()
      active = false
      client?.disconnect()
    }

    void import("@novnc/novnc")
      .then(({ default: Rfb }) => {
        if (!active) return

        client = new Rfb(target, socketUrl, {
          shared: true,
          wsProtocols: ["binary"],
        })
        clientRef.current = client
        client.viewOnly = true
        client.scaleViewport = true
        client.addEventListener("connect", connected)
        client.addEventListener("disconnect", disconnected)
        client.addEventListener("credentialsrequired", disconnect)
        client.addEventListener("securityfailure", disconnect)
      })
      .catch(disconnect)

    return () => {
      active = false
      window.clearTimeout(timeout)
      if (client) {
        client.removeEventListener("connect", connected)
        client.removeEventListener("disconnect", disconnected)
        client.removeEventListener("credentialsrequired", disconnect)
        client.removeEventListener("securityfailure", disconnect)
        client.disconnect()
        clientRef.current = null
      }
    }
  }, [onStatusChange, socketUrl, targetRef])

  useEffect(() => {
    const client = clientRef.current
    if (!client || status !== "connected") return

    client.viewOnly = !interactive
    if (interactive) client.focus({ preventScroll: true })
    else client.blur()
  }, [interactive, status])

  return (
    <div
      ref={targetRef}
      aria-label="Daytona sandbox desktop"
      tabIndex={interactive ? 0 : -1}
      className="min-h-0 w-full flex-1 overflow-hidden bg-muted outline-none"
      onKeyDown={(event) => event.stopPropagation()}
      onKeyUp={(event) => event.stopPropagation()}
    />
  )
}
