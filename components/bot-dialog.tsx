"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, ShuffleIcon } from "lucide-react"
import { nanoid } from "nanoid"
import { type ReactNode, useId, useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import { createBot } from "@/actions/bot"
import { ChatAvatar } from "@/components/chat-avatar"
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
import { Textarea } from "@/components/ui/textarea"
import { createBotSchema, type CreateBotValues } from "@/lib/db/bot-validation"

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
  trigger,
}: {
  initialAvatar: string
  trigger?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const formId = useId()
  const form = useForm<CreateBotValues>({
    resolver: zodResolver(createBotSchema),
    defaultValues: {
      name: "",
      job: "",
      instructions: "",
      avatar: initialAvatar,
    },
  })
  const avatar = useWatch({ control: form.control, name: "avatar" })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: CreateBotValues) {
    try {
      const result = await createBot(values)
      if (!result.ok) {
        form.setError("root", { message: result.error })
        return
      }
    } catch {
      form.setError("root", { message: "Could not create the bot. Try again." })
      return
    }

    setOpen(false)
    form.reset({ name: "", job: "", instructions: "", avatar: nanoid() })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (!nextOpen && isSubmitting) {
          details.cancel()
          return
        }
        setOpen(nextOpen)
        if (!nextOpen) form.reset()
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
                New bot
              </DialogTitle>
              <DialogDescription className="text-base sm:text-lg">
                Give it a face, a name, and a job to do.
              </DialogDescription>
            </DialogHeader>

            <FieldGroup className="sm:gap-6">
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
            </FieldGroup>
          </div>

          <DialogFooter className="mx-0 mb-0 flex-row justify-end rounded-none bg-muted/40 p-5 sm:p-6">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSubmitting}
                  className="h-10 rounded-xl text-base sm:h-11 sm:text-lg"
                />
              }
            >
              Cancel
            </DialogClose>
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="h-10 rounded-xl text-base sm:h-11 sm:text-lg"
            >
              {isSubmitting ? "Creating…" : "Create bot"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
