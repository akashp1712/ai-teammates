import { createClerkClient } from "@clerk/backend"

import { paidPlan } from "@/lib/billing"

export type SubscriptionPeriod = { start: Date; end: Date }

export async function getSubscriptionPeriod(
  userId: string
): Promise<SubscriptionPeriod | null> {
  try {
    const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY })
    const subscription = await clerk.billing.getUserBillingSubscription(userId)
    const now = Date.now()
    const item = subscription.subscriptionItems.find(
      (item) =>
        item.plan?.slug === paidPlan &&
        !item.isFreeTrial &&
        (item.status === "active" || item.status === "canceled") &&
        item.periodStart <= now &&
        item.periodEnd !== null &&
        item.periodEnd > now
    )
    return item?.periodEnd
      ? { start: new Date(item.periodStart), end: new Date(item.periodEnd) }
      : null
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "status" in error &&
      error.status === 404
    )
      return null
    throw new Error("Could not verify your subscription. Try again.")
  }
}
