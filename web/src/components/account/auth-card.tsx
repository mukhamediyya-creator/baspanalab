import { CircleAlertIcon } from "lucide-react"
import { useState } from "react"
import { PasswordField, TextField, useFocusInvalid } from "@/components/account/fields"
import { errorCode, errorText } from "@/components/account/messages"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { signIn, signUp } from "@/lib/account"
import { useI18n } from "@/lib/i18n"

export type AuthMode = "login" | "register"
type Values = { username: string; password: string; firstName: string; lastName: string; consent: boolean }
type FormProps = { mode: AuthMode; values: Values; onChange: (patch: Partial<Values>) => void; notice: string | null }

function AuthForm({ mode, values, onChange, notice }: FormProps) {
  const i18n = useI18n()
  const { tr } = i18n
  const [failure, setError] = useState<string | null>(null)
  const [tried, setTried] = useState(false)
  // The reason for a forced sign-out arrives after this form is on screen, so it is read on every render.
  const error = failure ?? (tried ? null : notice)
  const [failures, setFailures] = useState(0)
  const [busy, setBusy] = useState(false)
  const form = useFocusInvalid(failures)
  const register = mode === "register"
  const on = (...codes: string[]) => (error && codes.includes(error) ? errorText(error, i18n) : undefined)
  const inFields = on("username", "password", "name", "consent", "taken")

  async function submit() {
    if (busy) return
    setBusy(true)
    setTried(true)
    setError(null)
    const username = values.username.trim()
    try {
      if (register) await signUp({ ...values, username })
      else await signIn(username, values.password)
    } catch (reason) {
      setError(errorCode(reason))
      setFailures((count) => count + 1)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <FieldGroup className="gap-5 pt-4">
        {register ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              label={tr("Аты", "Имя", "First name")}
              value={values.firstName}
              onChange={(firstName) => onChange({ firstName })}
              autoComplete="given-name"
              maxLength={40}
              required
              invalid={!!on("name")}
            />
            <TextField
              label={tr("Тегі", "Фамилия", "Last name")}
              value={values.lastName}
              onChange={(lastName) => onChange({ lastName })}
              autoComplete="family-name"
              maxLength={40}
              required
              invalid={!!on("name")}
            />
            {on("name") ? <FieldError className="sm:col-span-2">{on("name")}</FieldError> : null}
          </div>
        ) : null}
        <TextField
          label={tr("Ник", "Ник", "Nickname")}
          value={values.username}
          onChange={(username) => onChange({ username })}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={24}
          required
          error={on("username", "taken")}
          invalid={!!on("credentials")}
          description={
            register
              ? tr(
                  "Ник ретінде ИИН немесе телефон жазбаңыз.",
                  "Не используйте ИИН или телефон как ник.",
                  "Do not use your IIN or phone as a nickname."
                )
              : undefined
          }
        />
        <PasswordField
          label={tr("Пароль", "Пароль", "Password")}
          value={values.password}
          onChange={(password) => onChange({ password })}
          autoComplete={register ? "new-password" : "current-password"}
          required
          error={on("password")}
          invalid={!!on("credentials")}
          description={
            register
              ? tr(
                  "Кемінде 8 таңба. Ұмытылған парольді қалпына келтіру мүмкін емес: пошта мен телефон сұрамаймыз. Оны жазып қойыңыз.",
                  "Не короче 8 символов. Забытый пароль восстановить нельзя: мы не спрашиваем почту и телефон. Запишите его.",
                  "At least 8 characters. A forgotten password cannot be recovered: we ask for no e-mail or phone. Write it down."
                )
              : undefined
          }
        />
        {register ? (
          <Field orientation="horizontal" data-invalid={on("consent") ? true : undefined} className="items-start">
            <Checkbox
              id="account-consent"
              className="mt-0.5 size-5"
              checked={values.consent}
              aria-invalid={on("consent") ? true : undefined}
              aria-describedby={on("consent") ? "account-consent-error" : undefined}
              onCheckedChange={(checked) => onChange({ consent: checked === true })}
            />
            <FieldContent>
              <FieldLabel htmlFor="account-consent" className="font-normal">
                <span>
                  {tr(
                    "Аты-жөнім, нигім және енгізген деректерімнің сақталуына келісемін.",
                    "Согласен на хранение моих имени, фамилии, ника и введённых данных.",
                    "I agree that my name, nickname and the data I enter are stored."
                  )}{" "}
                  {/* Opens in a new tab so that the half-filled form is not lost. */}
                  <a href="/privacy" target="_blank" rel="noopener" className="font-medium text-primary underline underline-offset-4">
                    {tr("Құпиялылық саясаты", "Политика конфиденциальности", "Privacy policy")}
                  </a>
                </span>
              </FieldLabel>
              {on("consent") ? <FieldError id="account-consent-error">{on("consent")}</FieldError> : null}
            </FieldContent>
          </Field>
        ) : null}
        {error && !inFields ? (
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden />
            <AlertDescription>{errorText(error, i18n)}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" size="lg" className="h-12 text-base" disabled={busy}>
          {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
          {register ? tr("Тіркелу", "Зарегистрироваться", "Create account") : tr("Кіру", "Войти", "Sign in")}
        </Button>
      </FieldGroup>
    </form>
  )
}

/** Sign in and sign up share the typed nickname and password, so switching does not lose them. */
export function AuthCard({ mode, onMode, notice }: { mode: AuthMode; onMode: (mode: AuthMode) => void; notice: string | null }) {
  const { tr } = useI18n()
  const [values, setValues] = useState<Values>({ username: "", password: "", firstName: "", lastName: "", consent: false })
  const props = { values, notice, onChange: (patch: Partial<Values>) => setValues((current) => ({ ...current, ...patch })) }
  return (
    <Card>
      <CardContent>
        <Tabs value={mode} onValueChange={(next) => onMode(next as AuthMode)}>
          <TabsList className="w-full group-data-horizontal/tabs:h-12">
            <TabsTrigger value="login" className="text-base">
              {tr("Кіру", "Войти", "Sign in")}
            </TabsTrigger>
            <TabsTrigger value="register" className="text-base">
              {tr("Тіркелу", "Регистрация", "Sign up")}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="login">
            <AuthForm mode="login" {...props} />
          </TabsContent>
          <TabsContent value="register">
            <AuthForm mode="register" {...props} notice={null} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
