import { DownloadIcon } from "@/components/icons"
import type { MouseEvent } from "react"
import { ProgrammeCard, ProgrammeRow } from "@/components/matcher/programme"
import { STATUSES, type Match, type Status } from "@/components/matcher/types"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { BrandCard } from "@/components/shared/brand-card"
import { SectionTitle } from "@/components/shared/page"
import { PageActions } from "@/components/shared/page-actions"
import { Button } from "@/components/ui/button"
import { mt } from "@/core/matcher-text.js"
import type { Rules } from "@/lib/content"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** The slash stays with the words before it when the line breaks. */
const statusTitle = (status: Status, lang: string) => mt(status, lang).replace(" / ", "\u00a0/ ")

function jump(event: MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(event.currentTarget.hash.slice(1))
  if (!target) return
  event.preventDefault()
  target.focus({ preventScroll: true })
  target.scrollIntoView({ behavior: "smooth", block: "start" })
}

function Summary({ match }: { match: Match }) {
  const { lang, tr, money } = useI18n()
  const best = STATUSES.find((status) => match.groups[status].length)
  return (
    <BrandCard className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
      <div className="flex flex-col gap-2">
        <h2 className="text-brand-muted">{mt("capacity", lang)}</h2>
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <AnimatedNumber
            className="text-4xl leading-none font-bold tracking-tight sm:text-6xl"
            value={match.availablePayment}
            format={(value) => money(Math.ceil(value))}
          />
          <span className="text-lg">{tr("айына", "в месяц", "a month")}</span>
        </p>
        <p className="text-brand-muted">
          {tr(
            "Таза табыстың 50%-ынан қазіргі кредит төлемдері шегерілді.",
            "50% чистого дохода минус платежи по действующим кредитам.",
            "50% of net income minus your existing loan payments."
          )}
        </p>
      </div>
      <ul className="-mx-3 flex flex-col gap-2">
        {STATUSES.map((status) => (
          <li key={status}>
            <a
              href={`#matcher-${status}`}
              onClick={jump}
              className="flex min-h-12 items-center gap-4 rounded-2xl px-3 py-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-lime"
            >
              <span
                className={cn(
                  "grid h-10 min-w-10 place-items-center rounded-full px-2 text-lg font-bold tabular-nums",
                  status === best ? "bg-lime text-lime-foreground" : "bg-brand-foreground/15"
                )}
              >
                {match.groups[status].length}
              </span>
              <span className="font-medium">{statusTitle(status, lang)}</span>
            </a>
          </li>
        ))}
      </ul>
    </BrandCard>
  )
}

function Group({
  status,
  match,
  savings,
  verifiedAt,
  onAnswerMore,
}: {
  status: Status
  match: Match
  savings: number
  verifiedAt: string
  onAnswerMore: () => void
}) {
  const { lang, tr } = useI18n()
  const results = match.groups[status]
  // Codes ending in "Unknown" are checks that wait for an answer from the visitor.
  const unanswered = status === "conditional" && results.some((result) => result.checks.some((check) => check.code.endsWith("Unknown")))
  return (
    <section id={`matcher-${status}`} tabIndex={-1} aria-label={mt(status, lang)} className="outline-none">
      <SectionTitle
        title={`${statusTitle(status, lang)}: ${results.length}`}
        description={mt(results.length ? `${status}Hint` : "none", lang)}
      >
        {unanswered ? (
          <Button variant="secondary" size="lg" className="h-11" onClick={onAnswerMore}>
            {tr("Қосымша сұрақтарға жауап беру", "Ответить на доп. вопросы", "Answer more questions")}
          </Button>
        ) : null}
      </SectionTitle>
      {!results.length ? null : status === "ineligible" ? (
        <ul className="divide-y border-y">
          {results.map((result) => (
            <ProgrammeRow key={result.id} result={result} savings={savings} verifiedAt={verifiedAt} />
          ))}
        </ul>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-2">
          {results.map((result) => (
            <ProgrammeCard key={result.id} result={result} savings={savings} verifiedAt={verifiedAt} />
          ))}
        </div>
      )}
    </section>
  )
}

export function MatcherResults({
  match,
  rules,
  savings,
  onAnswerMore,
}: {
  match: Match
  rules: Rules
  savings: number
  onAnswerMore: () => void
}) {
  const { lang } = useI18n()
  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-col gap-4">
        <Summary match={match} />
        <p className="max-w-3xl text-sm text-muted-foreground">{mt("sortHint", lang)}</p>
      </div>
      {STATUSES.map((status) => (
        <Group key={status} status={status} match={match} savings={savings} verifiedAt={rules.verifiedAt} onAnswerMore={onAnswerMore} />
      ))}
    </div>
  )
}

/** What the screening is worth, how fresh the rules are, and the rules themselves. */
export function RulesNote({ rules, canSave, name }: { rules: Rules; canSave: boolean; name: string }) {
  const { lang, date } = useI18n()
  return (
    <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex max-w-2xl flex-col gap-2 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">{mt("disclaimer", lang)}</p>
        <p>{mt("dtiHint", lang)}</p>
        <p>
          {mt("checked", lang)}: {date(`${rules.verifiedAt}T00:00`)}
          <br />
          {mt("version", lang)}: {rules.version}
        </p>
      </div>
      <div className="flex flex-wrap gap-2" data-print="hide">
        <Button asChild variant="outline">
          <a href="/mortgage-rules.json" download="BaspanaLab-mortgage-rules.json">
            <DownloadIcon data-icon="inline-start" />
            {mt("ruleDownload", lang)}
          </a>
        </Button>
        {canSave ? <PageActions page="matcher" name={name} share={false} rulesVersion={rules.version} /> : null}
      </div>
    </section>
  )
}
