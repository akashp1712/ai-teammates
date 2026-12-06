export const usageLimits = {
  aiMicros: 8_000_000,
  sandboxSeconds: 30 * 60 * 60,
  sandboxSlots: 5,
} as const

export const sandboxLeaseSeconds = 10 * 60
export const sandboxStopAllowanceSeconds = 120
export const sandboxProvisionSeconds = 180

export const usageErrors = {
  ai: "Your AI allowance for this billing period has been reached.",
  sandbox:
    "Your sandbox time allowance for this billing period has been reached.",
  slots:
    "Your sandbox storage limit has been reached. Delete a bot to free a slot.",
} as const

export function isUsageError(message: string) {
  return Object.values(usageErrors).some((value) => value === message)
}

export class UsageLimitError extends Error {}
