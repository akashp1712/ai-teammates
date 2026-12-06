import { UserButton } from "@clerk/nextjs"

import {
  Sidebar,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function AppSidebar() {
  return (
    <Sidebar>
      <SidebarFooter className="mt-auto">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<div />}
              className="relative p-0 has-focus-visible:ring-2"
            >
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
                    userButtonBox: "w-full justify-start gap-2!",
                    userButtonAvatarBox: "order-first size-[1.5rem]! shrink-0",
                    userButtonOuterIdentifier:
                      "min-w-0 truncate ps-0! text-sm! font-normal! text-inherit!",
                  },
                }}
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
