"use client"

import { useEffect } from "react"

import { Button } from "@/components/ui/button"
import { usePaidAccess } from "@/hooks/use-paid-access"

export function PaidChatBlocked() {
  const { showUpgrade } = usePaidAccess()

  useEffect(() => showUpgrade(), [showUpgrade])

  return (
    <div className="grid min-h-svh place-items-center">
      <Button variant="outline" onClick={() => showUpgrade()}>
        Open chat
      </Button>
    </div>
  )
}
