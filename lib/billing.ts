export const paidPlan = "standard"

export const upgradeRequired = {
  code: "upgrade_required",
  error: "Upgrade to Standard to use bots and sandboxes.",
} as const

export type ActionError = {
  ok: false
  error: string
  code?: typeof upgradeRequired.code
}
