"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useId } from "react"
import { Controller, useForm } from "react-hook-form"

import { createGroupChat } from "@/actions/chat"
import { ChatAvatar } from "@/components/chat-avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { ChatBotOption } from "@/lib/chat-validation"
import {
  createGroupChatSchema,
  type GroupChatValues,
} from "@/lib/db/group-chat-validation"

export function GroupChatDialog({
  bots,
  open,
  onOpenChange,
}: {
  bots: ChatBotOption[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const formId = useId()
  const form = useForm<GroupChatValues>({
    resolver: zodResolver(createGroupChatSchema),
    defaultValues: { name: "", botIds: [] },
  })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: GroupChatValues) {
    try {
      const result = await createGroupChat(values)
      if (!result.ok) {
        form.setError("root", { message: result.error })
        return
      }

      form.reset()
      onOpenChange(false)
      router.push(`/chats/${encodeURIComponent(result.chatId)}`)
    } catch {
      form.setError("root", {
        message: "Could not create the group chat. Try again.",
      })
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (!nextOpen && isSubmitting) {
          details.cancel()
          return
        }
        if (!nextOpen) form.reset()
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent
        overlayClassName="bg-black/75"
        className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-sm"
      >
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex min-h-0 flex-col"
        >
          <div className="min-h-0 overflow-y-auto p-4">
            <DialogHeader className="mb-5 pr-8">
              <DialogTitle>New group chat</DialogTitle>
              <DialogDescription>
                Name the group and pick which bots are in it.
              </DialogDescription>
            </DialogHeader>

            <FieldGroup>
              <Field data-invalid={!!errors.name}>
                <FieldLabel htmlFor={`${formId}-name`}>Name</FieldLabel>
                <Input
                  id={`${formId}-name`}
                  placeholder="Weekend plans"
                  disabled={isSubmitting}
                  aria-invalid={!!errors.name}
                  aria-describedby={
                    errors.name ? `${formId}-name-error` : undefined
                  }
                  className="rounded-xl"
                  {...form.register("name")}
                />
                <FieldError
                  id={`${formId}-name-error`}
                  errors={[errors.name]}
                />
              </Field>

              <FieldSet>
                <FieldLegend>Bots</FieldLegend>
                {bots.length < 2 && (
                  <p className="text-sm text-muted-foreground">
                    Create at least two bots to start a group chat.
                  </p>
                )}
                <Controller
                  control={form.control}
                  name="botIds"
                  render={({ field, fieldState }) => (
                    <FieldGroup className="gap-2">
                      {bots.map((bot, index) => {
                        const id = `${formId}-bot-${bot.id}`
                        return (
                          <Field
                            key={bot.id}
                            orientation="horizontal"
                            className="min-w-0"
                            data-invalid={fieldState.invalid}
                          >
                            <Checkbox
                              id={id}
                              ref={index === 0 ? field.ref : undefined}
                              checked={field.value.includes(bot.id)}
                              disabled={isSubmitting}
                              onBlur={field.onBlur}
                              aria-invalid={fieldState.invalid}
                              aria-describedby={
                                fieldState.invalid
                                  ? `${formId}-bots-error`
                                  : undefined
                              }
                              onCheckedChange={(checked) => {
                                field.onChange(
                                  checked
                                    ? [...field.value, bot.id]
                                    : field.value.filter((id) => id !== bot.id)
                                )
                              }}
                            />
                            <FieldLabel
                              htmlFor={id}
                              className="min-w-0 cursor-pointer py-1 font-normal"
                            >
                              <ChatAvatar
                                seed={bot.avatar}
                                className="size-4 shrink-0"
                              />
                              <span className="truncate">{bot.name}</span>
                            </FieldLabel>
                          </Field>
                        )
                      })}
                      <FieldError
                        id={`${formId}-bots-error`}
                        errors={[fieldState.error]}
                      />
                    </FieldGroup>
                  )}
                />
              </FieldSet>
              <FieldError errors={[errors.root]} />
            </FieldGroup>
          </div>
          <DialogFooter className="mx-0 mb-0 flex-row justify-end rounded-none bg-muted/40 p-4">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                />
              }
            >
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isSubmitting || bots.length < 2}>
              {isSubmitting ? "Creating…" : "Create group"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
