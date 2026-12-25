import { useState } from "react"
import { PasswordField, useFocusInvalid } from "@/components/account/fields"
import { errorMessage, signInOwner } from "@/components/admin/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"

export function AdminLogin({ notice }: { notice: string | null }) {
  const [token, setToken] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [failures, setFailures] = useState(0)
  const [busy, setBusy] = useState(false)
  const form = useFocusInvalid(failures)
  async function submit() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await signInOwner(token.trim())
    } catch (reason) {
      setError(errorMessage(reason))
      setFailures((count) => count + 1)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle className="text-lg">
          <h2>Вход владельца</h2>
        </CardTitle>
        <CardDescription>Войдите, чтобы обновить данные сайта.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={form}
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <FieldGroup className="gap-5">
            <PasswordField
              label="Ключ владельца"
              value={token}
              onChange={setToken}
              autoComplete="current-password"
              required
              minLength={16}
              error={error ?? notice ?? undefined}
              description="Ключ задаётся при публикации сайта (секрет ADMIN_TOKEN). Он хранится только в этой вкладке."
            />
            <Button type="submit" className="h-12 text-base" disabled={busy}>
              {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
              Войти
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
