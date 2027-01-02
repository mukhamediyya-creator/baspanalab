import { CircleCheckIcon, CircleAlertIcon } from "@/components/icons"
import { useId, useState, type FormEvent, type ReactNode } from "react"
import { Link, useLocation } from "react-router"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useI18n } from "@/lib/i18n"

type Kind = "flat" | "match" | "partner"
type Problem = "name" | "phone" | "company" | "consent" | "limit" | "form"
type Props = {
  /** A flat in this development, help with choosing, or a developer who wants to join. */
  kind: Kind
  project?: string
  rooms?: number[]
  children: ReactNode
}

function LeadForm({ kind, project = "", rooms = [1, 2, 3, 4], onSent }: Omit<Props, "children"> & { onSent: () => void }) {
  const { tr, lang } = useI18n()
  const { pathname } = useLocation()
  const id = useId()
  const [values, setValues] = useState({ name: "", phone: "", company: "", rooms: "", consent: false, website: "" })
  const [problem, setProblem] = useState<Problem | null>(null)
  const [busy, setBusy] = useState(false)
  const change = (patch: Partial<typeof values>) => {
    setValues((now) => ({ ...now, ...patch }))
    setProblem(null)
  }
  const messages: Record<Problem, string> = {
    name: tr("Атыңызды жазыңыз.", "Напишите ваше имя.", "Enter your name."),
    phone: tr(
      "Нөмірді толық жазыңыз: +7 701 234 56 78.",
      "Введите номер полностью: +7 701 234 56 78.",
      "Enter the full number: +7 701 234 56 78."
    ),
    company: tr("Компания атауын жазыңыз.", "Напишите название компании.", "Enter the company name."),
    consent: tr("Хабарласу үшін келісім керек.", "Чтобы вам позвонили, нужно согласие.", "We need your consent to call you."),
    limit: tr(
      "Қазір жіберілмеді. Бір сағаттан кейін қайталаңыз.",
      "Сейчас отправить не получилось. Повторите через час.",
      "It could not be sent now. Try again in an hour."
    ),
    form: tr(
      "Өтінім жіберілмеді. Интернетті тексеріп, қайта басыңыз.",
      "Заявка не отправилась. Проверьте интернет и нажмите ещё раз.",
      "The request was not sent. Check your connection and try again."
    ),
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setProblem(null)
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, kind, project, page: pathname, lang, rooms: values.rooms ? Number(values.rooms) : null }),
      })
      if (response.ok) return onSent()
      const { error } = (await response.json().catch(() => ({}))) as { error?: string }
      const known = error && error in messages ? (error as Problem) : "form"
      setProblem(known)
      document.getElementById(`${id}-${known}`)?.focus()
    } catch {
      setProblem("form")
    } finally {
      setBusy(false)
    }
  }
  const invalid = (field: Problem) => (problem === field ? { "aria-invalid": true, "aria-describedby": `${id}-${field}-error` } : {})
  const error = (field: Problem) => (problem === field ? <FieldError id={`${id}-${field}-error`}>{messages[field]}</FieldError> : null)
  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <FieldGroup className="gap-5">
        <Field data-invalid={problem === "name" || undefined}>
          <FieldLabel htmlFor={`${id}-name`}>{tr("Атыңыз", "Ваше имя", "Your name")}</FieldLabel>
          <Input
            id={`${id}-name`}
            className="h-12 text-base"
            autoComplete="given-name"
            maxLength={60}
            value={values.name}
            onChange={(event) => change({ name: event.target.value })}
            {...invalid("name")}
          />
          {error("name")}
        </Field>
        <Field data-invalid={problem === "phone" || undefined}>
          <FieldLabel htmlFor={`${id}-phone`}>{tr("Телефон нөміріңіз", "Ваш телефон", "Your phone number")}</FieldLabel>
          <Input
            id={`${id}-phone`}
            className="h-12 text-base tabular-nums"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+7 701 234 56 78"
            maxLength={24}
            value={values.phone}
            onChange={(event) => change({ phone: event.target.value })}
            {...invalid("phone")}
          />
          {error("phone")}
        </Field>
        {kind === "partner" ? (
          <Field data-invalid={problem === "company" || undefined}>
            <FieldLabel htmlFor={`${id}-company`}>{tr("Компания", "Компания", "Company")}</FieldLabel>
            <Input
              id={`${id}-company`}
              className="h-12 text-base"
              autoComplete="organization"
              maxLength={80}
              value={values.company}
              onChange={(event) => change({ company: event.target.value })}
              {...invalid("company")}
            />
            {error("company")}
          </Field>
        ) : (
          <Field>
            <FieldTitle id={`${id}-rooms`}>{tr("Неше бөлме керек?", "Сколько комнат нужно?", "How many rooms?")}</FieldTitle>
            <ToggleGroup
              type="single"
              variant="outline"
              size="lg"
              spacing={1}
              value={values.rooms}
              onValueChange={(next) => change({ rooms: next })}
              aria-labelledby={`${id}-rooms`}
            >
              {rooms.map((count) => (
                <ToggleGroupItem key={count} value={String(count)} className="size-11">
                  {count}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
        )}
        {/* People do not see this field; scripts fill it in. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="sr-only"
          value={values.website}
          onChange={(event) => change({ website: event.target.value })}
        />
        <Field orientation="horizontal" data-invalid={problem === "consent" || undefined} className="items-start">
          <Checkbox
            id={`${id}-consent`}
            className="mt-0.5"
            checked={values.consent}
            onCheckedChange={(checked) => change({ consent: checked === true })}
            {...invalid("consent")}
          />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor={`${id}-consent`} className="font-normal text-muted-foreground">
              {kind === "partner"
                ? tr(
                    "БаспанаLab менімен осы нөмір арқылы хабарласқанына келісемін.",
                    "Разрешаю БаспанаLab связаться со мной по этому номеру.",
                    "I agree that BaspanaLab may contact me on this number."
                  )
                : tr(
                    "Атым мен нөмірімді БаспанаLab сақтап, маған қоңырау шалу үшін GBG компаниясына бергеніне келісемін.",
                    "Разрешаю БаспанаLab сохранить моё имя и номер и передать их компании GBG, чтобы мне позвонили.",
                    "I agree that BaspanaLab keeps my name and number and passes them to GBG so that they can call me."
                  )}
            </FieldLabel>
            <Link to="/privacy" className="text-sm text-primary underline-offset-4 hover:underline">
              {tr("Деректер қалай сақталады", "Как хранятся данные", "How the data is kept")}
            </Link>
            {error("consent")}
          </div>
        </Field>
        {problem === "limit" || problem === "form" ? (
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden />
            <AlertDescription>{messages[problem]}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" className="h-12 text-base" disabled={busy}>
          {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
          {tr("Өтінімді жіберу", "Отправить заявку", "Send the request")}
        </Button>
      </FieldGroup>
    </form>
  )
}

/** A button of the page's own, and the short form behind it. */
export function LeadDialog({ children, ...props }: Props) {
  const { tr } = useI18n()
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const { kind, project } = props
  const title =
    kind === "partner"
      ? tr("Кешеніңізді қосу", "Разместить ваш ЖК", "List your development")
      : kind === "match"
        ? tr("GBG пәтерін таңдауға көмек", "Помощь с выбором квартиры GBG", "Help with choosing a GBG flat")
        : tr(`${project}: пәтер туралы өтінім`, `${project}: заявка на квартиру`, `${project}: ask about a flat`)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setSent(false)
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        {sent ? (
          <div className="flex flex-col items-center gap-4 py-6 text-center" role="status">
            <CircleCheckIcon className="size-12 text-success" aria-hidden />
            <DialogTitle className="text-xl">{tr("Өтінім қабылданды", "Заявка принята", "Request received")}</DialogTitle>
            <DialogDescription className="max-w-sm text-base">
              {tr("Жазған нөміріңізге хабарласады.", "Вам позвонят по указанному номеру.", "You will get a call on the number you gave.")}
            </DialogDescription>
            <DialogClose asChild>
              <Button variant="secondary" className="h-11">
                {tr("Жабу", "Закрыть", "Close")}
              </Button>
            </DialogClose>
          </div>
        ) : (
          <>
            <DialogHeader className="pr-10">
              <DialogTitle className="text-xl">{title}</DialogTitle>
              <DialogDescription>
                {kind === "partner"
                  ? tr(
                      "Нөміріңізді қалдырыңыз, шарттарын айтып береміз.",
                      "Оставьте номер, расскажем об условиях.",
                      "Leave your number and we will explain the terms."
                    )
                  : tr(
                      "Нөміріңізді қалдырыңыз. GBG бағасы мен бос пәтерлерді айтып береді.",
                      "Оставьте номер. GBG расскажет о цене и свободных квартирах.",
                      "Leave your number. GBG will tell you about prices and free flats."
                    )}
              </DialogDescription>
            </DialogHeader>
            <LeadForm {...props} onSent={() => setSent(true)} />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
