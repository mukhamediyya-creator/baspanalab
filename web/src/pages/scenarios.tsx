import { BookmarkIcon, InfoIcon } from "lucide-react"
import { Link } from "react-router"
import { Page, PageHeader } from "@/components/shared/page"
import { PlanList } from "@/components/scenarios/plan-list"
import { PlanTransfer } from "@/components/scenarios/plan-transfer"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { useI18n } from "@/lib/i18n"
import { PLAN_LIMIT, usePlans } from "@/lib/plans"

export default function Scenarios() {
  const { t, tr } = useI18n()
  const plans = usePlans()
  return (
    <Page>
      <PageHeader title={tr("Сақталған сценарийлер", "Сохранённые сценарии", "Saved plans")} description={t("scenariosIntro")}>
        <PlanTransfer />
      </PageHeader>
      <Alert role="note" className="mb-8">
        <InfoIcon />
        <AlertDescription>{t("localOnly")}</AlertDescription>
      </Alert>
      {plans.length ? (
        <>
          <p className="pb-4 text-sm text-muted-foreground tabular-nums">
            {tr(
              `Сақталғаны: ${plans.length}, ең көбі ${PLAN_LIMIT}`,
              `Сохранено ${plans.length} из ${PLAN_LIMIT}`,
              `${plans.length} of ${PLAN_LIMIT} saved`
            )}
          </p>
          <PlanList plans={plans} />
        </>
      ) : (
        <Empty className="min-h-96 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookmarkIcon />
            </EmptyMedia>
            <EmptyTitle>{tr("Әзірге сценарий жоқ", "Сценариев пока нет", "No plans yet")}</EmptyTitle>
            <EmptyDescription>{t("emptyText")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex-row flex-wrap justify-center gap-2">
            <Button asChild size="lg" className="h-11">
              <Link to="/budget">{tr("Ипотеканы есептеу", "Рассчитать ипотеку", "Calculate a mortgage")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11">
              <Link to="/savings">{tr("Жинақты есептеу", "Рассчитать накопления", "Calculate savings")}</Link>
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </Page>
  )
}
