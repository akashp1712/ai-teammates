"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { type ReactNode, useEffect, useRef } from "react"

import { SidebarMenuButton } from "@/components/ui/sidebar"
import { usePaidAccess } from "@/hooks/use-paid-access"

export function SidebarChatLink({
  href,
  name,
  children,
}: {
  href: string
  name: string
  children: ReactNode
}) {
  const isActive = usePathname() === href
  const { checkAccess } = usePaidAccess()
  const linkRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (isActive) linkRef.current?.focus()
  }, [isActive])

  return (
    <SidebarMenuButton
      size="lg"
      isActive={isActive}
      aria-label={name}
      aria-current={isActive ? "page" : undefined}
      tooltip={name}
      render={
        <Link
          ref={linkRef}
          href={href}
          prefetch={false}
          onClick={(event) => {
            if (!checkAccess()) event.preventDefault()
          }}
        />
      }
      className="gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:[&>div]:hidden group-data-[collapsible=icon]:[&>img]:size-5"
    >
      {children}
    </SidebarMenuButton>
  )
}
