import { BookmarkIcon, InfoIcon } from "lucide-react"
import { useEffect } from "react"
import { Link } from "react-router"
import { Page, PageHeader } from "@/components/shared/page"
import { PlanList } from "@/components/scenarios/plan-list"
import { PlanTransfer } from "@/components/scenarios/plan-transfer"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { useI18n } from "@/lib/i18n"
import { PLAN_LIMIT, syncPlans, usePlans, usePlanSync } from "@/lib/plans"

export default function Scenarios() {
  const { t, tr } = useI18n()
  const plans = usePlans()
  const { owner, waiting } = usePlanSync()
  // Picks up what was saved on another device since the site was opened.
  useEffect(() => void syncPlans(), [])
  return (
    <Page>
      <PageHeader title={tr("Сақталған сценарийлер", "Сохранённые сценарии", "Saved plans")} description={t("scenariosIntro")}>
        <PlanTransfer />
      </PageHeader>
      <Alert role="note" className="mb-8">
        <InfoIcon />
        <AlertDescription>
          {!owner ? (
            <span>
              {t("localOnly")}{" "}
              <Link to="/account">
                {tr(
                  "Кірсеңіз, сценарийлер аккаунтқа сақталып, басқа құрылғыдан да көрінеді.",
                  "Войдите, и сценарии сохранятся в аккаунте и будут видны на других устройствах.",
                  "Sign in to keep plans in your account and see them on your other devices."
                )}
              </Link>
            </span>
          ) : waiting ? (
            tr(
              "Соңғы өзгерістер аккаунтқа әлі жетпеді. Интернет қосылғанда жіберіледі.",
              "Последние изменения ещё не дошли до аккаунта. Они отправятся, когда появится связь.",
              "The latest changes have not reached your account yet. They will be sent when you are back online."
            )
          ) : (
            tr(
              "Сценарийлер аккаунтыңызда сақталады. Шыққанда бұл браузерден өшеді.",
              "Сценарии хранятся в вашем аккаунте. При выходе они удаляются из этого браузера.",
              "Your plans are kept in your account. Signing out removes them from this browser."
            )
          )}
        </AlertDescription>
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
