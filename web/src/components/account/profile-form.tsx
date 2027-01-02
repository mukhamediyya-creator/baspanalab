import { CircleAlertIcon, InfoIcon } from "@/components/icons"
import { useId, useState } from "react"
import { toast } from "sonner"
import { TextField, useFocusInvalid } from "@/components/account/fields"
import { errorCode, errorText } from "@/components/account/messages"
import { cityOptions, maritalOptions } from "@/components/account/options"
import { NumberField } from "@/components/shared/number-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { saveProfile, type Profile, type User } from "@/lib/account"
import { useI18n } from "@/lib/i18n"

const NONE = "none"

function ChoiceField({
  label,
  value,
  options,
  onChange,
  error,
}: {
  label: string
  value: string
  options: { id: string; label: string }[]
  onChange: (value: string) => void
  error?: string
}) {
  const { tr } = useI18n()
  const id = useId()
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value || NONE} onValueChange={(next) => onChange(next === NONE ? "" : next)}>
        <SelectTrigger id={id} className="h-12! w-full text-base" aria-invalid={error ? true : undefined}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={NONE}>{tr("Көрсетпеу", "Не указывать", "Not set")}</SelectItem>
            {options.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}

export function ProfileForm({ user, onSession }: { user: User; onSession: () => void }) {
  const i18n = useI18n()
  const { tr } = i18n
  const [values, setValues] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    income: user.profile.income ?? NaN,
    savings: user.profile.savings ?? NaN,
    age: user.profile.age ?? NaN,
    city: user.profile.city ?? "",
    marital: user.profile.marital ?? "",
  })
  const [error, setError] = useState<string | null>(null)
  const [failures, setFailures] = useState(0)
  const [busy, setBusy] = useState(false)
  const form = useFocusInvalid(failures)
  const set = (patch: Partial<typeof values>) => setValues((current) => ({ ...current, ...patch }))
  const on = (code: string) => (error === code ? errorText(code, i18n) : undefined)
  const inFields = error === "name" || error?.startsWith("profile:")

  async function submit() {
    if (busy) return
    setBusy(true)
    setError(null)
    // Empty fields are left out, which removes them from the saved profile.
    const profile: Profile = { city: values.city, marital: values.marital }
    for (const key of ["income", "savings", "age"] as const) if (Number.isFinite(values[key])) profile[key] = values[key]
    try {
      await saveProfile({ firstName: values.firstName, lastName: values.lastName, profile })
      toast.success(tr("Сақталды.", "Сохранено.", "Saved."))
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
          <h2>{tr("Деректерімді өзгерту", "Изменить мои данные", "Edit my data")}</h2>
        </CardTitle>
        <CardDescription>
          {tr(
            "Тек аты мен тегі міндетті. Қалғанын қаласаңыз ғана толтырасыз.",
            "Обязательны только имя и фамилия. Остальное заполняйте по желанию.",
            "Only the first and last name are required. The rest is up to you."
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
          <FieldGroup className="gap-6">
            {user.firstName && user.lastName ? null : (
              <Alert role="note">
                <InfoIcon aria-hidden />
                <AlertDescription>
                  {tr(
                    "Аты мен тегіңізді толтырып, «Сақтау» басыңыз.",
                    "Заполните имя и фамилию и нажмите «Сохранить».",
                    "Add your first and last name, then press Save."
                  )}
                </AlertDescription>
              </Alert>
            )}
            <div className="grid items-start gap-x-5 gap-y-6 sm:grid-cols-2">
              <TextField
                label={tr("Аты", "Имя", "First name")}
                value={values.firstName}
                onChange={(firstName) => set({ firstName })}
                autoComplete="given-name"
                maxLength={40}
                required
                invalid={!!on("name")}
              />
              <TextField
                label={tr("Тегі", "Фамилия", "Last name")}
                value={values.lastName}
                onChange={(lastName) => set({ lastName })}
                autoComplete="family-name"
                maxLength={40}
                required
                invalid={!!on("name")}
              />
              {on("name") ? <FieldError className="-mt-3 sm:col-span-2">{on("name")}</FieldError> : null}
              <NumberField
                label={tr("Айлық таза табыс", "Чистый доход в месяц", "Net monthly income")}
                money
                unit="₸"
                value={values.income}
                onChange={(income) => set({ income })}
                error={on("profile:income")}
              />
              <NumberField
                label={tr("Жинақ", "Накопления", "Savings")}
                money
                unit="₸"
                value={values.savings}
                onChange={(savings) => set({ savings })}
                error={on("profile:savings")}
              />
              <NumberField
                label={tr("Жасыңыз", "Возраст", "Age")}
                value={values.age}
                onChange={(age) => set({ age })}
                error={on("profile:age")}
              />
              <ChoiceField
                label={tr("Қала", "Город", "City")}
                value={values.city}
                options={cityOptions(i18n)}
                onChange={(city) => set({ city })}
                error={on("profile:city")}
              />
              <ChoiceField
                label={tr("Отбасы жағдайы", "Семейное положение", "Family status")}
                value={values.marital}
                options={maritalOptions(i18n)}
                onChange={(marital) => set({ marital })}
                error={on("profile:marital")}
              />
            </div>
            {error && !inFields ? (
              <Alert variant="destructive">
                <CircleAlertIcon aria-hidden />
                <AlertDescription>{errorText(error, i18n)}</AlertDescription>
              </Alert>
            ) : null}
            <Button type="submit" size="lg" className="h-12 px-6 text-base sm:self-start" disabled={busy}>
              {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
              {tr("Сақтау", "Сохранить", "Save")}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
