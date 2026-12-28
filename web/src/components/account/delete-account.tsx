import { useState } from "react"
import { toast } from "sonner"
import { PasswordField, useFocusInvalid } from "@/components/account/fields"
import { errorCode, errorText } from "@/components/account/messages"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { deleteAccount } from "@/lib/account"
import { useI18n } from "@/lib/i18n"

export function DeleteAccount({ onDeleted, onSession }: { onDeleted: () => void; onSession: () => void }) {
  const i18n = useI18n()
  const { tr } = i18n
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [failures, setFailures] = useState(0)
  const [busy, setBusy] = useState(false)
  const form = useFocusInvalid(failures)

  async function submit() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(password)
      toast.success(tr("Тіркелгі мен деректер жойылды.", "Аккаунт и данные удалены.", "Account and data deleted."))
      onDeleted()
    } catch (reason) {
      const code = errorCode(reason)
      if (code === "session") return onSession()
      setError(code)
      setFailures((count) => count + 1)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col items-start gap-3 px-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex max-w-md flex-col gap-1">
        <h2 className="text-lg font-semibold">{tr("Тіркелгіні жою", "Удалить аккаунт", "Delete account")}</h2>
        <p className="text-sm text-muted-foreground">
          {tr(
            "Тіркелгі мен сақталған деректер біржола жойылады.",
            "Аккаунт и сохранённые данные будут удалены навсегда.",
            "Your account and saved data are deleted permanently."
          )}
        </p>
      </div>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          setPassword("")
          setError(null)
        }}
      >
        <AlertDialogTrigger asChild>
          <Button variant="destructive" className="h-11 px-4">
            {tr("Жою", "Удалить", "Delete")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <form
            ref={form}
            noValidate
            className="contents"
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>
                {tr("Тіркелгіні біржола жоясыз ба?", "Удалить аккаунт навсегда?", "Delete the account permanently?")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {tr(
                  "Аты-жөніңіз, email-іңіз және сақталған деректеріңіз жойылады. Оларды қайтару мүмкін емес.",
                  "Имя, почта и сохранённые данные будут удалены. Вернуть их нельзя.",
                  "Your name, e-mail and saved data are deleted. They cannot be brought back."
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <PasswordField
              label={tr("Растау үшін пароль", "Пароль для подтверждения", "Password to confirm")}
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              error={error ? errorText(error, i18n) : undefined}
            />
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11 px-4" disabled={busy}>
                {tr("Болдырмау", "Отмена", "Cancel")}
              </AlertDialogCancel>
              <Button type="submit" variant="destructive" className="h-11 px-4" disabled={busy || !password}>
                {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
                {tr("Біржола жою", "Удалить навсегда", "Delete permanently")}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
