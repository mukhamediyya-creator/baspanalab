import { CircleAlertIcon } from "@/components/icons"
import { useState } from "react"
import { toast } from "sonner"
import { PasswordField, useFocusInvalid } from "@/components/account/fields"
import { errorCode, errorText } from "@/components/account/messages"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { changePassword } from "@/lib/account"
import { useI18n } from "@/lib/i18n"

export function ChangePassword({ email, onSession }: { email: string; onSession: () => void }) {
  const i18n = useI18n()
  const { tr } = i18n
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [failures, setFailures] = useState(0)
  const [busy, setBusy] = useState(false)
  const form = useFocusInvalid(failures)

  async function submit() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await changePassword(current, next)
      setCurrent("")
      setNext("")
      toast.success(tr("Пароль өзгертілді.", "Пароль изменён.", "Password changed."))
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
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          <h2>{tr("Парольді өзгерту", "Сменить пароль", "Change password")}</h2>
        </CardTitle>
        <CardDescription>
          {tr(
            "Өзгерткен соң басқа құрылғылардағы кіру жабылады.",
            "После смены на других устройствах придётся войти заново.",
            "Your other devices are signed out."
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={form}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          {/* Tells a password manager which account the new password belongs to. */}
          <input type="text" autoComplete="username" value={email} readOnly hidden />
          <FieldGroup className="gap-5">
            <PasswordField
              label={tr("Қазіргі пароль", "Текущий пароль", "Current password")}
              value={current}
              onChange={setCurrent}
              autoComplete="current-password"
              error={
                error === "credentials"
                  ? tr("Қазіргі пароль дұрыс емес.", "Текущий пароль неверен.", "The current password is wrong.")
                  : undefined
              }
            />
            <PasswordField
              label={tr("Жаңа пароль", "Новый пароль", "New password")}
              value={next}
              onChange={setNext}
              autoComplete="new-password"
              error={error === "password" ? errorText(error, i18n) : undefined}
            />
            {error && error !== "credentials" && error !== "password" ? (
              <Alert variant="destructive">
                <CircleAlertIcon aria-hidden />
                <AlertDescription>{errorText(error, i18n)}</AlertDescription>
              </Alert>
            ) : null}
            <Button type="submit" variant="secondary" className="h-11 px-4 sm:self-start" disabled={busy || !current || !next}>
              {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
              {tr("Өзгерту", "Сменить", "Change")}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
