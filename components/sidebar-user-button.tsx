"use client"

import { UserButton } from "@clerk/nextjs"
import { GaugeIcon } from "lucide-react"

export function SidebarUserButton() {
  return (
    <UserButton
      showName
      appearance={{
        elements: {
          userButtonTrigger: {
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            borderRadius: "var(--radius-md)",
            paddingInline: "calc(var(--spacing) * 2)",
            textAlign: "start",
            backgroundColor: "transparent",
            color: "inherit",
            "&:hover, &:active": {
              backgroundColor: "transparent",
              color: "inherit",
            },
            "&:focus-visible": {
              outline: "none",
              boxShadow: "none",
            },
          },
          userButtonBox:
            "w-full justify-start gap-2! group-data-[collapsible=icon]:justify-center!",
          userButtonAvatarBox: "order-first size-[1.5rem]! shrink-0",
          userButtonOuterIdentifier:
            "min-w-0 truncate ps-0! text-sm! font-normal! text-inherit! group-data-[collapsible=icon]:hidden!",
        },
      }}
    >
      <UserButton.MenuItems>
        <UserButton.Link
          label="Usage"
          labelIcon={<GaugeIcon size={16} />}
          href="/usage"
        />
      </UserButton.MenuItems>
    </UserButton>
  )
}
