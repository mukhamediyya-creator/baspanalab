import { CircleAlertIcon } from "lucide-react"
import { useState } from "react"
import { PasswordField, TextField, useFocusInvalid } from "@/components/account/fields"
import { GoogleButton } from "@/components/account/google-button"
import { errorCode, errorText } from "@/components/account/messages"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { signIn, signInWithGoogle, signUp, useAccount } from "@/lib/account"
import { useI18n } from "@/lib/i18n"

export type AuthMode = "login" | "register"
type Values = { email: string; password: string; firstName: string; lastName: string; consent: boolean }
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
  const inFields = on("email", "password", "name", "consent", "taken")

  async function submit() {
    if (busy) return
    setBusy(true)
    setTried(true)
    setError(null)
    const email = values.email.trim()
    try {
      if (register) await signUp({ ...values, email })
      else await signIn(email, values.password)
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
          label="Email"
          value={values.email}
          onChange={(email) => onChange({ email })}
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          placeholder="name@gmail.com"
          required
          error={on("email", "taken")}
          invalid={!!on("credentials")}
          description={
            register
              ? undefined
              : tr(
                  "Бұрын никпен тіркелсеңіз, никіңізді жазыңыз.",
                  "Если регистрировались по нику, введите ник.",
                  "If you signed up with a nickname, enter it."
                )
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
                  "Кемінде 8 таңба. Ұмытылған парольді әзірге қалпына келтіру мүмкін емес, сондықтан сақтап қойыңыз.",
                  "Не короче 8 символов. Забытый пароль пока восстановить нельзя, поэтому сохраните его.",
                  "At least 8 characters. A forgotten password cannot be recovered yet, so keep it safe."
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
                    "Аты-жөнім, email және енгізген деректерімнің сақталуына келісемін.",
                    "Согласен на хранение моих имени, фамилии, почты и введённых данных.",
                    "I agree that my name, e-mail and the data I enter are stored."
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

/** One press signs in, or creates the account the first time. Shown under both tabs. */
function GoogleSignIn({ clientId }: { clientId: string }) {
  const i18n = useI18n()
  const { tr } = i18n
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="flex flex-col items-center gap-3 pt-5">
      <div className="flex w-full items-center gap-3 text-sm text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {tr("немесе", "или", "or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <GoogleButton
        clientId={clientId}
        onCredential={(credential) => {
          setError(null)
          signInWithGoogle(credential).catch((reason) => setError(errorCode(reason)))
        }}
      />
      {error ? (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>{errorText(error, i18n)}</AlertDescription>
        </Alert>
      ) : null}
      <p className="text-center text-sm text-muted-foreground">
        {tr(
          "Google арқылы кірсеңіз, аты-жөніңіз бен email-іңіздің сақталуына келісесіз.",
          "Входя через Google, вы соглашаетесь на хранение имени и адреса почты.",
          "By continuing with Google you agree that your name and e-mail are stored."
        )}{" "}
        <a href="/privacy" target="_blank" rel="noopener" className="font-medium text-primary underline underline-offset-4">
          {tr("Құпиялылық саясаты", "Политика конфиденциальности", "Privacy policy")}
        </a>
      </p>
    </div>
  )
}

/** Sign in and sign up share the typed e-mail and password, so switching does not lose them. */
export function AuthCard({ mode, onMode, notice }: { mode: AuthMode; onMode: (mode: AuthMode) => void; notice: string | null }) {
  const { tr } = useI18n()
  const { googleClientId } = useAccount()
  const [values, setValues] = useState<Values>({ email: "", password: "", firstName: "", lastName: "", consent: false })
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
        {googleClientId ? <GoogleSignIn clientId={googleClientId} /> : null}
      </CardContent>
    </Card>
  )
}
