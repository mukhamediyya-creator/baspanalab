import { ChevronDownIcon, RotateCcwIcon } from "@/components/icons"
import { useEffect, type FormEvent, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { CheckField, ChoiceField, SelectField } from "@/components/matcher/fields"
import { NumberField } from "@/components/shared/number-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { Separator } from "@/components/ui/separator"
import { MATCHER_CITIES, MATCHER_DEFAULTS, validateMatcherProfile } from "@/core/matcher-engine.js"
import { limits, mt } from "@/core/matcher-text.js"
import { matcherStore, type MatcherProfile } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Name = keyof MatcherProfile
type FieldIssue = { field: string; code: string }

/** Questions a programme may ask about but which the visitor can leave open. */
const EXTRA: Name[] = [
  "builtYear",
  "area",
  "finished",
  "settlement",
  "partnerProperty",
  "noHome18",
  "noHome60",
  "activeMortgage",
  "previous72025",
  "gender",
  "householdIncome",
  "housingPayments",
  "socialQueue",
  "military",
  "civilServant",
  "budgetWorker",
  "youngSpecialist",
]
/** Answers that belong to an Otbasy deposit and mean nothing without one. */
const DEPOSIT: Name[] = ["depositBalance", "depositMonths", "assessment"]

const initial = MATCHER_DEFAULTS as unknown as MatcherProfile
export const EXTRA_ID = "matcher-extra"

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <FieldSet className="min-w-0">
      <FieldLegend className="text-lg! font-semibold">{title}</FieldLegend>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <FieldGroup className="gap-5">{children}</FieldGroup>
    </FieldSet>
  )
}

export function MatcherForm({
  ready,
  extraOpen,
  onExtraOpenChange,
  onMatched,
  status,
}: {
  /** The rules have arrived, so answers can be checked. */
  ready: boolean
  extraOpen: boolean
  onExtraOpenChange: (open: boolean) => void
  onMatched: () => void
  status?: ReactNode
}) {
  const { lang, tr, number: format } = useI18n()
  const { profile, evaluated } = matcherStore.use()
  const text = (key: string) => mt(key, lang) as string
  const issues: FieldIssue[] = evaluated ? validateMatcherProfile(profile) : []

  const set = (patch: Partial<MatcherProfile>) => matcherStore.set((state) => ({ profile: { ...state.profile, ...patch } }))
  const error = (name: Name) => {
    const issue = issues.find((item) => item.field === name)
    if (!issue) return undefined
    if (issue.code === "householdIncome") return text("householdIncomeError")
    const range = (limits as Record<string, number[]>)[name]
    return issue.code === "invalid" && range
      ? `${text("invalid")}: ${format(range[0])}–${name === "builtYear" ? range[1] : format(range[1])}`
      : text(issue.code)
  }
  const shared = (name: Name) => ({ id: `match-${name}`, label: text(name), error: error(name) })

  // Every question reads and writes one field of the profile, so the controls are built by name.
  const numeric = (
    name: Name,
    options: { label?: string; unit?: string; money?: boolean; description?: string; optional?: boolean } = {}
  ) => {
    const { optional, ...rest } = options
    return (
      <NumberField
        {...shared(name)}
        {...rest}
        required={!optional}
        value={profile[name] as number | null}
        onChange={(value) => set({ [name]: Number.isNaN(value) ? null : value })}
      />
    )
  }
  const choice = (name: Name, values: (string | [string, string])[]) => (
    <ChoiceField
      {...shared(name)}
      value={profile[name] as string}
      onChange={(value) => set({ [name]: value })}
      options={values.map((item) => (typeof item === "string" ? { value: item, label: text(item) } : { value: item[0], label: item[1] }))}
    />
  )
  const unsure: [string, string] = ["unknown", tr("Білмеймін", "Не знаю", "Not sure")]
  const yesNo = (name: Name) => choice(name, ["yes", "no", unsure])
  const check = (name: Name, patch?: (checked: boolean) => Partial<MatcherProfile>) => (
    <CheckField {...shared(name)} checked={profile[name] === true} onChange={(checked) => set({ [name]: checked, ...patch?.(checked) })} />
  )

  const answered = EXTRA.filter((name) => profile[name] !== initial[name]).length
  const extraHasIssue = issues.some((issue) => EXTRA.includes(issue.field as Name))
  const showExtra = extraOpen || extraHasIssue
  useEffect(() => {
    // An error opens the optional questions; fixing it must not close them under the visitor.
    if (extraHasIssue) onExtraOpenChange(true)
  }, [extraHasIssue, onExtraOpenChange])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    // The errors and the results must be on the page before focus or scroll can move to them.
    flushSync(() => matcherStore.set({ evaluated: true }))
    const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"]')
    if (invalid) invalid.focus()
    else onMatched()
  }

  return (
    <form noValidate onSubmit={submit}>
      <Card>
        <CardContent className="flex flex-col gap-8">
          <div className="grid gap-x-8 gap-y-10 lg:grid-cols-3">
            <Group title={text("finances")}>
              {numeric("income", { unit: "₸", money: true })}
              {numeric("debtPayments", { unit: "₸", money: true })}
              {numeric("downPayment", { unit: "₸", money: true, description: text("fundsHint") })}
              {yesNo("officialIncome6")}
              {check("hasDeposit", (checked) => (checked ? {} : Object.fromEntries(DEPOSIT.map((name) => [name, null]))))}
              {profile.hasDeposit ? (
                <>
                  {numeric("depositBalance", { unit: "₸", money: true, optional: true })}
                  <div className="grid grid-cols-2 items-end gap-3">
                    {numeric("depositMonths", { unit: text("monthUnit"), optional: true })}
                    {numeric("assessment", { optional: true })}
                  </div>
                  <FieldDescription>{text("optional")}</FieldDescription>
                </>
              ) : null}
            </Group>
            <Group title={text("home")}>
              {numeric("price", { unit: "₸", money: true })}
              {numeric("years", { unit: text("yearUnit") })}
              <SelectField
                {...shared("city")}
                value={profile.city as string}
                onChange={(city) => set({ city })}
                options={MATCHER_CITIES.map(([id, kk, ru, en]) => ({ value: id, label: tr(kk, ru, en) }))}
              />
              {choice("market", ["new", "resale"])}
              {choice("propertyKind", ["apartment", "house"])}
            </Group>
            <Group title={text("family")}>
              <div className="grid grid-cols-2 items-start gap-3">
                {numeric("age", { unit: text("yearUnit") })}
                {numeric("children", { label: tr("18-ге дейінгі бала", "Детей до 18 лет", "Children under 18") })}
              </div>
              {choice("marital", ["single", "married", "singleParent"])}
              {choice("citizenship", ["citizen", "kandas", "other", "resident", unsure])}
              {check("neverOwned")}
            </Group>
          </div>

          <Separator />

          <Collapsible id={EXTRA_ID} open={showExtra} onOpenChange={onExtraOpenChange}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="-mx-3 h-auto w-[calc(100%+1.5rem)] justify-between gap-4 py-3 text-left whitespace-normal">
                <span className="flex flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold">
                    {tr("Нәтижені нақтылайтын сұрақтар", "Вопросы, которые уточнят результат", "Questions that sharpen the result")}
                    {answered ? (
                      <Badge variant="secondary">{tr(`${answered} жауап берілді`, `Отвечено: ${answered}`, `${answered} answered`)}</Badge>
                    ) : null}
                  </span>
                  <span className="font-normal text-muted-foreground">
                    {tr(
                      "Міндетті емес. Жауабын білмесеңіз, өзгертпей қалдырыңыз.",
                      "Необязательно. Если не знаете ответа, оставьте как есть.",
                      "Optional. Leave a question as it is if you do not know the answer."
                    )}
                  </span>
                </span>
                <ChevronDownIcon data-icon="inline-end" className={cn("transition-transform", showExtra && "rotate-180")} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="grid gap-x-8 gap-y-10 pt-6 lg:grid-cols-3">
              <Group title={tr("Баспана тарихы", "История жилья", "Housing history")} hint={text("familyHint")}>
                {yesNo("noHome18")}
                {yesNo("noHome60")}
                {yesNo("activeMortgage")}
                {yesNo("previous72025")}
              </Group>
              <Group title={tr("Таңдаған үйіңіз", "Выбранное жильё", "The home you chose")}>
                <div className="grid grid-cols-2 items-end gap-3">
                  {numeric("builtYear", { optional: true })}
                  {numeric("area", { unit: "м²", optional: true })}
                </div>
                {yesNo("finished")}
                {yesNo("partnerProperty")}
                {choice("settlement", [["city", text("cityType")], "mono", "rural", "district"])}
              </Group>
              <Group title={tr("Мәртебе және жеңілдік", "Статус и льготы", "Status and benefits")}>
                {numeric("householdIncome", { unit: "₸", money: true, optional: true })}
                {choice("gender", ["female", "male", ["unspecified", tr("Көрсетпеу", "Не указывать", "Prefer not to say")]])}
                {yesNo("housingPayments")}
                <div className="flex flex-col gap-2">
                  {check("socialQueue")}
                  {check("military")}
                  {check("civilServant")}
                  {check("budgetWorker")}
                  {check("youngSpecialist")}
                </div>
                <FieldDescription>{text("statusNote")}</FieldDescription>
              </Group>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-4">
          <Separator />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-2xl flex-col gap-1">
              <div role="status" className={cn("text-base font-semibold empty:hidden", issues.length && "text-destructive")}>
                {issues.length ? text("errors") : status}
              </div>
              <p className="text-muted-foreground">{text("privacy")}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button type="button" variant="ghost" size="lg" className="h-11" onClick={matcherStore.reset}>
                <RotateCcwIcon data-icon="inline-start" />
                {text("reset")}
              </Button>
              <Button type="submit" size="lg" className="h-11 grow px-6" disabled={!ready}>
                {text("submit")}
              </Button>
            </div>
          </div>
        </CardFooter>
      </Card>
    </form>
  )
}
