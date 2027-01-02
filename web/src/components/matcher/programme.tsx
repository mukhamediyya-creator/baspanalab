import {
  CheckIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CircleQuestionMarkIcon,
  CircleXIcon,
  ExternalLinkIcon,
} from "@/components/icons"
import type { ReactNode } from "react"
import type { Check, MatchResult, Status } from "@/components/matcher/types"
import { CompanyLogo } from "@/components/shared/company"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { programmeNotes } from "@/core/matcher-i18n.js"
import { matcherReason, mt } from "@/core/matcher-text.js"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const looks = {
  eligible: { icon: CircleCheckIcon, className: "bg-success-soft text-success" },
  conditional: { icon: CircleAlertIcon, className: "bg-warning-soft text-warning" },
  ineligible: { icon: CircleXIcon, className: "bg-danger-soft text-destructive" },
}
/** Things the visitor has to bring. Everything else on the list is a question to settle. */
const TO_PREPARE = new Set([
  "downShortfall",
  "priceCap",
  "higherDownRemovesCap",
  "loanCap",
  "openDeposit",
  "depositShortfall",
  "depositMonths",
  "assessmentLow",
  "income6",
  "incomeEvidence",
])

function StatusBadge({ status }: { status: Status }) {
  const { tr } = useI18n()
  const { icon: Icon, className } = looks[status]
  const words = {
    eligible: tr("Сәйкес келеді", "Подходит", "Fits"),
    conditional: tr("Дайындық керек", "Нужна подготовка", "Needs preparation"),
    ineligible: tr("Сәйкес емес", "Не подходит", "Does not fit"),
  }
  return (
    <Badge className={cn("h-7 px-3 text-sm", className)}>
      <Icon data-icon="inline-start" />
      {words[status]}
    </Badge>
  )
}

/** Amounts are rounded up, the same way the reasons round them. */
function useAmounts() {
  const { number, money } = useI18n()
  const up = (value: number) => money(Math.ceil(value))
  const range = (low: number, high: number) => (Math.abs(low - high) < 0.01 ? up(high) : `${number(Math.ceil(low))}–${up(high)}`)
  return { up, range }
}

function Reasons({ title, checks, icon: Icon, className }: { title?: string; checks: Check[]; icon: typeof CheckIcon; className: string }) {
  const i18n = useI18n()
  if (!checks.length) return null
  return (
    <div className="flex flex-col gap-2">
      {title ? <h4 className="font-semibold">{title}</h4> : null}
      <ul className="flex flex-col gap-2">
        {checks.map((check) => (
          <li key={check.code} className="flex gap-2.5">
            <Icon className={cn("mt-0.5 size-4 shrink-0", className)} aria-hidden />
            <span>{matcherReason(check, i18n.lang)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Facts({ result, savings, withPayment }: { result: MatchResult; savings: number; withPayment?: boolean }) {
  const { lang, tr, number, years } = useI18n()
  const { up, range } = useAmounts()
  const { estimate, program } = result
  const bank = mt("bankCalculation", lang)
  const low = estimate?.minRate ?? program.rate.min
  const high = estimate?.maxRate ?? program.rate.max
  const facts: [label: string, value: string, note?: string][] = [
    ...(withPayment
      ? ([[mt("payment", lang), estimate ? range(estimate.low.payment, estimate.high.payment) : bank]] as [string, string][])
      : []),
    [
      mt("minDown", lang),
      `${up(result.minDown)} (${number(result.downPercent, 2)}%)`,
      `${tr("Сізде", "У вас", "You have")} ${up(savings)}`,
    ],
    [mt("interest", lang), estimate ? range(estimate.low.interest, estimate.high.interest) : bank],
    [mt("rate", lang), low === high ? `${number(high, 2)}%` : `${number(low, 2)}–${number(high, 2)}%`],
    [mt("gesv", lang), program.rate.gesv],
    [mt("term", lang), years(result.years)],
    ...(estimate
      ? ([
          [mt("dti", lang), `${number(estimate.debtRatio * 100, 2)}%`, tr("бағдар 50%-ға дейін", "ориентир до 50%", "guide is up to 50%")],
        ] as [string, string, string][])
      : []),
  ]
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-4 xl:grid-cols-[5fr_7fr_5fr]">
      {facts.map(([label, value, note]) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
          {note ? <dd className="text-muted-foreground tabular-nums">{note}</dd> : null}
        </div>
      ))}
    </dl>
  )
}

function Disclosure({ label, defaultOpen, children }: { label: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="flex w-full flex-col">
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="group/details -ml-3 h-auto min-h-11 max-w-[calc(100%+1.5rem)] self-start text-left whitespace-normal"
        >
          {label}
          <ChevronDownIcon data-icon="inline-end" className="transition-transform group-data-[state=open]/details:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-5 pt-2 pb-3">{children}</CollapsibleContent>
    </Collapsible>
  )
}

function Details({
  label,
  result,
  verifiedAt,
  children,
}: {
  label: string
  result: MatchResult
  verifiedAt: string
  children?: ReactNode
}) {
  const { lang, pick, date } = useI18n()
  const { program, estimate, checks } = result
  const notes = (program.notes ?? []).map((key) => (programmeNotes as Record<string, string[]>)[key]).filter(Boolean)
  return (
    <Disclosure label={label}>
      {children}
      <Reasons checks={checks.filter((check) => check.kind === "pass")} icon={CheckIcon} className="text-success" />
      <div className="flex flex-col gap-2 text-muted-foreground">
        <p>{mt(estimate ? "calcHint" : "stagedHint", lang)}</p>
        {notes.map((note) => (
          <p key={note[0]}>{pick(note)}</p>
        ))}
      </div>
      <ul className="flex flex-col items-start">
        {program.sources.map((source) => (
          <li key={source.url}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
            >
              {source.title.replaceAll(" · ", ", ")}
              <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
            </a>
          </li>
        ))}
        <li className="text-muted-foreground">
          {mt("checked", lang)}: {date(`${verifiedAt}T00:00`)}
        </li>
      </ul>
    </Disclosure>
  )
}

function Title({ result, size }: { result: MatchResult; size: "sm" | "md" }) {
  const { lang } = useI18n()
  return (
    <div className="flex flex-wrap items-start gap-3">
      <CompanyLogo name={result.program.bank} size={size} />
      <div className="flex min-w-0 flex-1 basis-40 flex-col gap-0.5">
        <h3 className="text-base leading-snug font-semibold">
          {(result.program.name[lang] ?? result.program.name.kk).replaceAll(" · ", ", ")}
        </h3>
        <p className="text-sm text-muted-foreground">{result.program.bank}</p>
      </div>
      <StatusBadge status={result.status} />
    </div>
  )
}

/** A programme that fits, or could fit after some preparation. */
export function ProgrammeCard({ result, savings, verifiedAt }: { result: MatchResult; savings: number; verifiedAt: string }) {
  const { lang, tr } = useI18n()
  const { range } = useAmounts()
  const { program, estimate, checks } = result
  const open = checks.filter((check) => check.kind === "conditional")
  const confirm = open.filter((check) => !TO_PREPARE.has(check.code))
  return (
    <Card data-match-program={program.id} data-match-status={result.status}>
      <CardHeader>
        <Title result={result} size="md" />
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground">{mt("payment", lang)}</p>
          {estimate ? (
            <p className="text-3xl font-bold tracking-tight tabular-nums">{range(estimate.low.payment, estimate.high.payment)}</p>
          ) : (
            <p className="text-xl font-semibold">{mt("bankCalculation", lang)}</p>
          )}
        </div>
        <Facts result={result} savings={savings} />
        <Reasons
          title={tr("Не дайындау керек", "Что подготовить", "What to prepare")}
          checks={open.filter((check) => TO_PREPARE.has(check.code))}
          icon={CircleAlertIcon}
          className="text-warning"
        />
      </CardContent>
      <CardFooter className="flex-col items-stretch">
        {confirm.length ? (
          <Disclosure
            label={`${tr("Нені нақтылау керек", "Что уточнить", "What to confirm")}: ${confirm.length}`}
            defaultOpen={confirm.length < 4}
          >
            <Reasons checks={confirm} icon={CircleQuestionMarkIcon} className="text-muted-foreground" />
          </Disclosure>
        ) : null}
        <Details label={mt("sources", lang)} result={result} verifiedAt={verifiedAt} />
      </CardFooter>
    </Card>
  )
}

/** A programme that does not fit: why, in one glance. Its numbers stay one tap away. */
export function ProgrammeRow({ result, savings, verifiedAt }: { result: MatchResult; savings: number; verifiedAt: string }) {
  const { tr } = useI18n()
  const { program, checks } = result
  return (
    <li
      className="grid gap-x-8 gap-y-4 py-6 text-sm lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
      data-match-program={program.id}
      data-match-status={result.status}
    >
      <Title result={result} size="sm" />
      <div className="flex flex-col gap-2">
        <Reasons checks={checks.filter((check) => check.kind === "ineligible")} icon={CircleXIcon} className="text-destructive" />
        <Details label={tr("Есебі мен дереккөздері", "Расчёт и источники", "Numbers and sources")} result={result} verifiedAt={verifiedAt}>
          <Facts result={result} savings={savings} withPayment />
          <Reasons
            title={tr("Тағы нені нақтылау керек", "Что ещё уточнить", "What else to confirm")}
            checks={checks.filter((check) => check.kind === "conditional")}
            icon={CircleQuestionMarkIcon}
            className="text-muted-foreground"
          />
        </Details>
      </div>
    </li>
  )
}
