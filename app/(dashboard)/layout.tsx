import { cookies } from "next/headers"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies()
  const sidebarOpen = cookieStore.get("sidebar_state")?.value !== "false"
  const mobileSidebarOpen =
    cookieStore.get("sidebar_mobile_state")?.value === "true"

  return (
    <SidebarProvider
      defaultOpen={sidebarOpen}
      defaultMobileOpen={mobileSidebarOpen}
      mobileDrawer={false}
    >
      <AppSidebar />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  )
}
