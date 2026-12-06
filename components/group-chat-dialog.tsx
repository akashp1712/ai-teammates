"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useId, useState, type ReactNode } from "react"
import { Controller, useForm } from "react-hook-form"

import {
  createGroupChat,
  deleteGroupChat,
  updateGroupChat,
} from "@/actions/chat"
import { ChatAvatar } from "@/components/chat-avatar"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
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
import { usePaidAccess } from "@/hooks/use-paid-access"
import { upgradeRequired } from "@/lib/billing"
import type { ChatBotOption } from "@/lib/chat-validation"
import {
  createGroupChatSchema,
  type GroupChatValues,
} from "@/lib/db/group-chat-validation"

export function GroupChatDialog({
  bots,
  group,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  bots: ChatBotOption[]
  group?: { id: string; name: string; botIds: string[] }
  trigger?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const router = useRouter()
  const { checkAccess, showUpgrade } = usePaidAccess()
  const formId = useId()
  const [open, setOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string>()
  const defaultValues = { name: group?.name ?? "", botIds: group?.botIds ?? [] }
  const form = useForm<GroupChatValues>({
    resolver: zodResolver(createGroupChatSchema),
    defaultValues,
  })
  const { errors, isSubmitting } = form.formState
  const isBusy = isSubmitting || isDeleting

  function changeOpen(nextOpen: boolean) {
    if (controlledOpen === undefined) setOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  async function onSubmit(values: GroupChatValues) {
    if (confirmDelete) return
    try {
      const result = group
        ? await updateGroupChat(group.id, values)
        : await createGroupChat(values)
      if (!result.ok) {
        if (result.code === upgradeRequired.code) {
          changeOpen(false)
          showUpgrade()
          return
        }
        form.setError("root", { message: result.error })
        return
      }

      changeOpen(false)
      if (!group) {
        form.reset()
        router.push(`/chats/${encodeURIComponent(result.chatId)}`)
      }
    } catch {
      form.setError("root", {
        message: group
          ? "Could not save the group chat. Try again."
          : "Could not create the group chat. Try again.",
      })
    }
  }

  async function onDelete() {
    if (!group || isBusy) return

    setIsDeleting(true)
    setDeleteError(undefined)
    try {
      const result = await deleteGroupChat(group.id)
      if (!result.ok) {
        if (result.code === upgradeRequired.code) {
          setConfirmDelete(false)
          changeOpen(false)
          showUpgrade()
          return
        }
        setDeleteError(result.error)
        return
      }

      setConfirmDelete(false)
      changeOpen(false)
      router.replace("/")
    } catch {
      setDeleteError("Could not delete the group chat. Try again.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog
      open={controlledOpen ?? open}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen && !checkAccess()) {
          details.cancel()
          return
        }
        if (!nextOpen && (isBusy || confirmDelete)) {
          details.cancel()
          return
        }
        if (nextOpen && group) form.reset(defaultValues)
        if (!nextOpen && !group) form.reset()
        changeOpen(nextOpen)
      }}
    >
      {trigger}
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
              <DialogTitle>
                {group ? "Edit group chat" : "New group chat"}
              </DialogTitle>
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
                  disabled={isBusy}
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
                    {group
                      ? "A group chat needs at least two bots."
                      : "Create at least two bots to start a group chat."}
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
                              disabled={isBusy}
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
          <DialogFooter className="mx-0 mb-0 flex-row flex-wrap justify-end rounded-none bg-muted/40 p-4">
            {group && (
              <AlertDialog
                open={confirmDelete}
                onOpenChange={(nextOpen, details) => {
                  if (!nextOpen && isDeleting) {
                    details.cancel()
                    return
                  }
                  setDeleteError(undefined)
                  setConfirmDelete(nextOpen)
                }}
              >
                <AlertDialogTrigger
                  render={
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={isBusy}
                      className="mr-auto"
                    />
                  }
                >
                  Delete group
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="wrap-anywhere">
                      Delete {group.name}?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes the group chat from your account. Its bots
                      will still be available in other chats.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  {deleteError && <FieldError>{deleteError}</FieldError>}
                  <AlertDialogFooter>
                    <AlertDialogCancel type="button" disabled={isDeleting}>
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      type="button"
                      variant="destructive"
                      disabled={isBusy}
                      onClick={onDelete}
                    >
                      {isDeleting ? "Deleting…" : "Delete group"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <DialogClose
              render={
                <Button type="button" variant="outline" disabled={isBusy} />
              }
            >
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isBusy || bots.length < 2}>
              {group
                ? isSubmitting
                  ? "Saving…"
                  : "Save changes"
                : isSubmitting
                  ? "Creating…"
                  : "Create group"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
