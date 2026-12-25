import { ListChecksIcon, RotateCcwIcon, TriangleAlertIcon } from "lucide-react"
import { useMemo, useRef, useState } from "react"
import { EXTRA_ID, MatcherForm } from "@/components/matcher/form"
import { MatcherResults, RulesNote } from "@/components/matcher/results"
import { STATUSES, type Match } from "@/components/matcher/types"
import { Page, PageHeader } from "@/components/shared/page"
import { PageActions } from "@/components/shared/page-actions"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { matchMortgages, validateMatcherProfile } from "@/core/matcher-engine.js"
import { mt } from "@/core/matcher-text.js"
import { matcherStore } from "@/lib/calc"
import { useRules } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

export default function Matcher() {
  const { t, tr, lang } = useI18n()
  const { data: rules, loading, failed, retry } = useRules()
  const { profile, evaluated } = matcherStore.use()
  const [extraOpen, setExtraOpen] = useState(false)
  const results = useRef<HTMLDivElement>(null)
  const match = useMemo(
    () => (rules && evaluated && !validateMatcherProfile(profile).length ? (matchMortgages(profile, rules) as unknown as Match) : null),
    [rules, evaluated, profile]
  )
  const text = (key: string) => mt(key, lang) as string
  const name = t("matcher")

  function showResults() {
    results.current?.focus({ preventScroll: true })
    results.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }
  function answerMore() {
    setExtraOpen(true)
    document.getElementById(EXTRA_ID)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <Page>
      <PageHeader title={t("matcherTitle")} tab={name} description={t("matcherIntro")}>
        <PageActions page="matcher" name={name} share={false} rulesVersion={rules?.version} disabled={!rules || !evaluated} />
      </PageHeader>

      <MatcherForm
        ready={!!rules}
        extraOpen={extraOpen}
        onExtraOpenChange={setExtraOpen}
        onMatched={showResults}
        status={
          match
            ? tr(
                `Сәйкес келеді: ${match.groups.eligible.length}, дайындық керек: ${match.groups.conditional.length}, сәйкес емес: ${match.groups.ineligible.length}`,
                `Подходит: ${match.groups.eligible.length}, нужна подготовка: ${match.groups.conditional.length}, не подходит: ${match.groups.ineligible.length}`,
                `Fits: ${match.groups.eligible.length}, needs preparation: ${match.groups.conditional.length}, does not fit: ${match.groups.ineligible.length}`
              )
            : null
        }
      />

      <div ref={results} tabIndex={-1} className="flex flex-col gap-14 pt-12 outline-none">
        {match && rules ? (
          <MatcherResults match={match} rules={rules} savings={profile.downPayment as number} onAnswerMore={answerMore} />
        ) : failed ? (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertTitle>{text("loadError")}</AlertTitle>
            <AlertDescription>
              <Button variant="outline" className="mt-2 h-11" onClick={() => void retry()}>
                <RotateCcwIcon data-icon="inline-start" />
                {text("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        ) : loading ? (
          <div role="status" className="flex flex-col gap-5">
            <span className="sr-only">{text("loading")}</span>
            <Skeleton className="h-44 rounded-4xl" />
            <div className="grid gap-5 md:grid-cols-2">
              {STATUSES.slice(1).map((status) => (
                <Skeleton key={status} className="h-72 rounded-4xl" />
              ))}
            </div>
          </div>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ListChecksIcon />
              </EmptyMedia>
              <EmptyTitle>{text(evaluated ? "errors" : "empty")}</EmptyTitle>
              <EmptyDescription>{text("emptyHint")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {rules ? <RulesNote rules={rules} canSave={!!match} name={name} /> : null}
      </div>
    </Page>
  )
}
