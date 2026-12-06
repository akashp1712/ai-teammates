"use client"

import type { ComponentProps } from "react"

import { SelectTrigger } from "@/components/ui/select"
import { cn } from "@/lib/utils"

export {
  Select as PromptInputSelect,
  SelectContent as PromptInputSelectContent,
  SelectItem as PromptInputSelectItem,
  SelectValue as PromptInputSelectValue,
} from "@/components/ui/select"

export function PromptInputSelectTrigger({
  className,
  ...props
}: ComponentProps<typeof SelectTrigger>) {
  return <SelectTrigger className={cn("shrink-0", className)} {...props} />
}
