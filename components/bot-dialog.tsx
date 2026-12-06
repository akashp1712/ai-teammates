"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, ShuffleIcon } from "lucide-react"
import { nanoid } from "nanoid"
import { useRouter } from "next/navigation"
import { type ReactNode, useId, useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import { createBot, deleteBot, updateBot } from "@/actions/bot"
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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { usePaidAccess } from "@/hooks/use-paid-access"
import { upgradeRequired } from "@/lib/billing"
import { isUsageError } from "@/lib/usage-limits"
import { Textarea } from "@/components/ui/textarea"
import {
  createBotSchema,
  type CreateBotValues,
  type EditableBot,
} from "@/lib/db/bot-validation"

const presets = [
  {
    name: "Ada",
    job: "Research assistant",
    instructions:
      "Answer briefly, cite sources, and ask before running anything destructive.",
  },
  {
    name: "Lin",
    job: "Code reviewer",
    instructions:
      "Flag bugs and edge cases first. Explain the impact and suggest a fix.",
  },
  {
    name: "Ellis",
    job: "Writing editor",
    instructions:
      "Keep my voice. Suggest specific edits for clarity, structure, and tone.",
  },
  {
    name: "Sage",
    job: "Tutor",
    instructions:
      "Ask what I already know. Offer an example and check my understanding.",
  },
]

export function BotDialog({
  initialAvatar,
  bot,
  trigger,
}: {
  trigger?: ReactNode
} & (
  | { initialAvatar: string; bot?: never }
  | { initialAvatar?: never; bot: EditableBot }
)) {
  const router = useRouter()
  const { checkAccess, showUpgrade } = usePaidAccess()
  const [open, setOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string>()
  const formId = useId()
  const defaultValues = {
    name: bot?.name ?? "",
    job: bot?.job ?? "",
    instructions: bot?.instructions ?? "",
    avatar: bot ? bot.avatar : initialAvatar,
  }
  const form = useForm<CreateBotValues>({
    resolver: zodResolver(createBotSchema),
    defaultValues,
  })
  const avatar = useWatch({ control: form.control, name: "avatar" })
  const { errors, isSubmitting } = form.formState
  const isBusy = isSubmitting || isDeleting

  async function onSubmit(values: CreateBotValues) {
    if (confirmDelete) return

    try {
      const result = bot
        ? await updateBot(bot.id, values)
        : await createBot(values)
      if (!result.ok) {
        if (result.code === upgradeRequired.code) {
          setOpen(false)
          showUpgrade()
          return
        }
        form.setError("root", { message: result.error })
        return
      }

      setOpen(false)
      if ("chatId" in result && typeof result.chatId === "string") {
        form.reset({ ...defaultValues, avatar: nanoid() })
        router.push(`/chats/${encodeURIComponent(result.chatId)}`)
      }
    } catch {
      form.setError("root", {
        message: bot
          ? "Could not update the bot. Try again."
          : "Could not create the bot. Try again.",
      })
      return
    }
  }

  async function onDelete() {
    if (!bot || isBusy) return

    setIsDeleting(true)
    setDeleteError(undefined)
    try {
      const result = await deleteBot(bot.id)
      if (!result.ok) {
        if (result.code === upgradeRequired.code) {
          setConfirmDelete(false)
          setOpen(false)
          showUpgrade()
          return
        }
        setDeleteError(result.error)
        return
      }

      setConfirmDelete(false)
      setOpen(false)
      router.replace("/")
    } catch {
      setDeleteError("Could not delete the bot. Try again.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen && !checkAccess()) {
          details.cancel()
          return
        }
        if (!nextOpen && (isBusy || confirmDelete)) {
          details.cancel()
          return
        }
        setOpen(nextOpen)
        if (nextOpen && bot) form.reset(defaultValues)
        if (!nextOpen && !bot) form.reset()
      }}
    >
      {trigger ?? (
        <DialogTrigger
          render={
            <Button
              variant="secondary"
              size="lg"
              className="h-12 gap-2.5 rounded-2xl px-4 text-lg sm:text-[22px]"
            />
          }
        >
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Create a new bot
        </DialogTrigger>
      )}
      <DialogContent
        overlayClassName="bg-black/75"
        className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[43rem]"
      >
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex min-h-0 flex-col"
        >
          <div className="min-h-0 overflow-y-auto p-5 sm:p-6">
            <DialogHeader className="mb-5 pr-8">
              <DialogTitle className="text-xl sm:text-[22px]">
                {bot ? "Edit bot" : "New bot"}
              </DialogTitle>
              <DialogDescription className="text-base sm:text-lg">
                {bot
                  ? "Update its face, name, job, or instructions."
                  : "Give it a face, a name, and a job to do."}
              </DialogDescription>
            </DialogHeader>

            <FieldGroup className="sm:gap-6">
              {!bot && (
                <div
                  role="group"
                  aria-label="Bot presets"
                  className="flex flex-wrap gap-2"
                >
                  {presets.map((preset) => (
                    <Button
                      key={preset.job}
                      type="button"
                      variant="outline"
                      disabled={isSubmitting}
                      className="h-9 rounded-full bg-muted/40 px-3 text-base sm:h-10 sm:text-lg"
                      onClick={() => {
                        form.setValue("name", preset.name, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                        form.setValue("job", preset.job, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                        form.setValue("instructions", preset.instructions, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }}
                    >
                      {preset.job}
                    </Button>
                  ))}
                </div>
              )}

              <div className="mb-2 flex items-start gap-3 sm:gap-4">
                <ChatAvatar
                  seed={avatar}
                  className="size-14 shrink-0 sm:size-16"
                />
                <div className="min-w-0 flex-1">
                  <FieldTitle className="text-base sm:text-lg">Face</FieldTitle>
                  <FieldDescription className="mt-1 text-base sm:text-lg">
                    Shuffle until you find one you like.
                  </FieldDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  className="h-9 bg-muted/40 text-base sm:h-10 sm:text-lg"
                  onClick={() =>
                    form.setValue("avatar", nanoid(), { shouldDirty: true })
                  }
                >
                  <ShuffleIcon data-icon="inline-start" aria-hidden="true" />
                  Shuffle
                </Button>
              </div>

              {(
                [
                  { name: "name", label: "Name", placeholder: "Ada" },
                  {
                    name: "job",
                    label: "Job",
                    placeholder: "Research assistant",
                  },
                ] as const
              ).map(({ name, label, placeholder }) => {
                const id = `${formId}-${name}`
                return (
                  <Field key={name} data-invalid={!!errors[name]}>
                    <FieldLabel htmlFor={id} className="text-base sm:text-lg">
                      {label}
                    </FieldLabel>
                    <Input
                      id={id}
                      placeholder={placeholder}
                      required
                      disabled={isSubmitting}
                      aria-invalid={!!errors[name]}
                      aria-describedby={
                        errors[name] ? `${id}-error` : undefined
                      }
                      className="h-10 rounded-xl px-3 sm:h-11 md:text-lg"
                      {...form.register(name)}
                    />
                    <FieldError id={`${id}-error`} errors={[errors[name]]} />
                  </Field>
                )
              })}

              <Field data-invalid={!!errors.instructions}>
                <FieldLabel
                  htmlFor={`${formId}-instructions`}
                  className="text-base sm:text-lg"
                >
                  How it should work
                </FieldLabel>
                <Textarea
                  id={`${formId}-instructions`}
                  placeholder={presets[0].instructions}
                  disabled={isSubmitting}
                  aria-invalid={!!errors.instructions}
                  aria-describedby={
                    errors.instructions
                      ? `${formId}-instructions-error`
                      : undefined
                  }
                  className="min-h-28 rounded-xl px-3 sm:min-h-32 md:text-lg"
                  {...form.register("instructions")}
                />
                <FieldError
                  id={`${formId}-instructions-error`}
                  errors={[errors.instructions]}
                />
              </Field>
              <FieldError errors={[errors.root]} />
              {errors.root?.message && isUsageError(errors.root.message) && (
                <DialogClose
                  render={<Button type="button" variant="link" size="sm" />}
                  onClick={() => router.push("/usage")}
                >
                  View usage
                </DialogClose>
              )}
            </FieldGroup>
          </div>

          <DialogFooter className="mx-0 mb-0 flex-row flex-wrap justify-end rounded-none bg-muted/40 p-5 sm:p-6">
            {bot && (
              <AlertDialog
                open={confirmDelete}
                onOpenChange={(nextOpen, details) => {
                  if (!nextOpen && isDeleting) {
                    details.cancel()
                    return
                  }
                  setConfirmDelete(nextOpen)
                  setDeleteError(undefined)
                }}
              >
                <AlertDialogTrigger
                  render={
                    <Button
                      type="button"
                      variant="destructive"
                      size="lg"
                      disabled={isBusy}
                      className="mr-auto h-10 rounded-xl text-base sm:h-11 sm:text-lg"
                    />
                  }
                >
                  Delete bot
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="wrap-anywhere">
                      Delete {bot.name}?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently deletes the bot and its direct chats. The
                      bot will also be removed from any group chats.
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
                      {isDeleting ? "Deleting…" : "Delete bot"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isBusy}
                  className="h-10 rounded-xl text-base sm:h-11 sm:text-lg"
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              size="lg"
              disabled={isBusy}
              className="h-10 rounded-xl text-base sm:h-11 sm:text-lg"
            >
              {bot
                ? isSubmitting
                  ? "Saving…"
                  : "Save changes"
                : isSubmitting
                  ? "Creating…"
                  : "Create bot"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
