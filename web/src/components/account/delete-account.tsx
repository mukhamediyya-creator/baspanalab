import { useState } from "react"
import { toast } from "sonner"
import { PasswordField, useFocusInvalid } from "@/components/account/fields"
import { GoogleButton } from "@/components/account/google-button"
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
import { deleteAccount, useAccount } from "@/lib/account"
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
  const { user, googleClientId } = useAccount()
  // A Google account has no password to type: signing in with Google again is the confirmation.
  const withGoogle = !!user && !user.hasPassword && !!googleClientId

  async function submit(proof: { password: string } | { credential: string } = { password }) {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(proof)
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
              if (!withGoogle) void submit()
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
            {withGoogle ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm">
                  {tr(
                    "Растау үшін Google арқылы қайта кіріңіз. Басқан бойда тіркелгі жойылады.",
                    "Для подтверждения войдите через Google ещё раз. Аккаунт удалится сразу.",
                    "To confirm, sign in with Google again. The account is deleted at once."
                  )}
                </p>
                <GoogleButton clientId={googleClientId} onCredential={(credential) => void submit({ credential })} />
                {error ? <p className="text-sm text-destructive">{errorText(error, i18n)}</p> : null}
              </div>
            ) : (
              <PasswordField
                label={tr("Растау үшін пароль", "Пароль для подтверждения", "Password to confirm")}
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                error={error ? errorText(error, i18n) : undefined}
              />
            )}
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11 px-4" disabled={busy}>
                {tr("Болдырмау", "Отмена", "Cancel")}
              </AlertDialogCancel>
              {withGoogle ? null : (
                <Button type="submit" variant="destructive" className="h-11 px-4" disabled={busy || !password}>
                  {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
                  {tr("Біржола жою", "Удалить навсегда", "Delete permanently")}
                </Button>
              )}
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
