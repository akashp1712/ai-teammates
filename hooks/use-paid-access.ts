"use client"

import { useAuth } from "@clerk/nextjs"
import { useRouter } from "next/navigation"
import { useCallback } from "react"

import { toast } from "@/components/ui/toast"
import { paidPlan, upgradeRequired } from "@/lib/billing"

let upgradeToastId: string | undefined

export function usePaidAccess() {
  const { has, isLoaded } = useAuth()
  const router = useRouter()
  const paid = isLoaded && has?.({ plan: paidPlan }) === true

  const showUpgrade = useCallback(() => {
    if (upgradeToastId) toast.close(upgradeToastId)
    const id = toast.add({
      type: "error",
      title: "Standard plan required",
      description: upgradeRequired.error,
      actionProps: {
        children: "View pricing",
        onClick: () => {
          toast.close(id)
          router.push("/pricing")
        },
      },
    })
    upgradeToastId = id
    return () => toast.close(id)
  }, [router])

  function checkAccess() {
    if (isLoaded && !paid) showUpgrade()
    return paid
  }

  return { checkAccess, showUpgrade, paid, isLoaded }
}
