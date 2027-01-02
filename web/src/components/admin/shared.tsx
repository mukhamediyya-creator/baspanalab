import { CircleAlertIcon, PencilIcon, Trash2Icon } from "@/components/icons"
import { useState, type FormEvent, type ReactNode } from "react"
import { toast } from "sonner"
import { errorMessage } from "@/components/admin/api"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"

export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon" className="size-11" aria-label={`Изменить: ${name}`} onClick={onEdit}>
        <PencilIcon />
      </Button>
      <Button variant="ghost" size="icon" className="size-11 text-destructive" aria-label={`Удалить: ${name}`} onClick={onDelete}>
        <Trash2Icon />
      </Button>
    </div>
  )
}

/** Side panel with a form. Closes only after a successful save or by its own buttons. */
export function EditorSheet({
  title,
  description,
  submitLabel,
  onClose,
  onSave,
  children,
}: {
  title: string
  description: string
  submitLabel: string
  onClose: () => void
  onSave: () => Promise<void>
  children: ReactNode
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await onSave()
      onClose()
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet open onOpenChange={(open) => !open && !busy && onClose()}>
      <SheetContent
        lang="ru"
        className="data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => void submit(event)}>
          <SheetHeader className="pr-16">
            <SheetTitle className="text-xl">{title}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-1">{children}</div>
          <SheetFooter>
            {error ? (
              <Alert variant="destructive">
                <CircleAlertIcon aria-hidden />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <Button type="submit" className="h-12 text-base" disabled={busy}>
              {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
              {submitLabel}
            </Button>
            <Button type="button" variant="ghost" className="h-11" disabled={busy} onClick={onClose}>
              Отмена
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

export function ConfirmDelete({
  title,
  description,
  onClose,
  onConfirm,
}: {
  title: string
  description: string
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  async function remove() {
    setBusy(true)
    try {
      await onConfirm()
      onClose()
    } catch (reason) {
      toast.error(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AlertDialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <AlertDialogContent lang="ru">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11 px-4" disabled={busy}>
            Отмена
          </AlertDialogCancel>
          <Button variant="destructive" className="h-11 px-4" disabled={busy} onClick={() => void remove()}>
            {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
            Удалить
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
