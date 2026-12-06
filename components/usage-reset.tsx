"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

export function UsageReset({ end, now }: { end: number; now: number }) {
  const router = useRouter()
  const [time, setTime] = useState(now)

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = Date.now()
      setTime(current)
      if (current >= end) {
        window.clearInterval(timer)
        router.refresh()
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [end, router])

  const remaining = Math.max(0, Math.ceil((end - time) / 1000))
  const days = Math.floor(remaining / 86_400)
  const hours = Math.floor(remaining / 3600) % 24
  const minutes = Math.floor(remaining / 60) % 60
  const seconds = remaining % 60
  const countdown = days
    ? `${days}d ${hours}h ${minutes}m`
    : `${hours}h ${minutes}m ${seconds}s`

  return remaining > 0 ? (
    <span>Resets in {countdown}</span>
  ) : (
    <span>Billing period ended</span>
  )
}
