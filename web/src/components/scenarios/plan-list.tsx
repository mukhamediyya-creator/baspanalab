import { Trash2Icon } from "lucide-react"
import { useRef } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { planFigures } from "@/components/scenarios/plan-figures"
import { TOOLS } from "@/components/shell/nav"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { openPlan, PLAN_LIMIT, PLAN_PATHS, usePlans, writePlans, type Plan } from "@/lib/plans"

/** Lives inside the toast, so it always puts the plan back into the current list. */
function Undo({ plan, index, toastId }: { plan: Plan; index: number; toastId: string }) {
  const { t, tr } = useI18n()
  const plans = usePlans()
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={() => {
        toast.dismiss(toastId)
        if (plans.some((item) => item.id === plan.id)) return
        if (plans.length >= PLAN_LIMIT)
          toast.error(tr("30 сценарийден артық сақтауға болмайды.", "Можно хранить до 30 сценариев.", "You can keep up to 30 plans."))
        else if (!writePlans(plans.toSpliced(index, 0, plan))) toast.error(t("storageError"))
      }}
    >
      {tr("Қайтару", "Вернуть", "Undo")}
    </Button>
  )
}

export function PlanList({ plans }: { plans: Plan[] }) {
  const i18n = useI18n()
  const { t, tr, pick, date } = i18n
  const navigate = useNavigate()
  const list = useRef<HTMLUListElement>(null)

  function remove(plan: Plan, index: number) {
    if (!writePlans(plans.filter((item) => item.id !== plan.id))) return toast.error(t("storageError"))
    const toastId = `removed-${plan.id}`
    toast(tr("Сценарий өшірілді", "Сценарий удалён", "Plan deleted"), {
      id: toastId,
      description: plan.name,
      duration: 10_000,
      action: <Undo plan={plan} index={index} toastId={toastId} />,
    })
    // The pressed button is gone: keep keyboard users in the list.
    list.current?.focus()
  }

  return (
    <ul
      ref={list}
      tabIndex={-1}
      aria-label={tr("Сақталған сценарийлер", "Сохранённые сценарии", "Saved plans")}
      className="flex flex-col divide-y border-y outline-none"
    >
      {plans.map((plan, index) => {
        const tool = TOOLS.find((item) => item.to === PLAN_PATHS[plan.page])
        const figures = planFigures(plan, i18n)
        return (
          <li key={plan.id} className="grid items-center gap-x-8 gap-y-4 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-lg leading-snug font-semibold wrap-anywhere">{plan.name}</h2>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  {tool ? <tool.icon className="size-4" aria-hidden /> : null}
                  {tool ? pick(tool.label) : null}
                </span>
                <time dateTime={plan.date}>{date(plan.date)}</time>
              </p>
            </div>
            <dl className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-sm text-muted-foreground">{figures.label}</dt>
              <dd className="text-2xl font-bold tracking-tight wrap-anywhere tabular-nums">{figures.value}</dd>
              <dd className="text-sm text-muted-foreground">{figures.details}</dd>
            </dl>
            <div className="flex gap-2">
              <Button
                size="lg"
                className="h-11 px-5"
                aria-label={`${t("open")}: ${plan.name}`}
                onClick={() => void navigate(openPlan(plan))}
              >
                {t("open")}
              </Button>
              <Button
                size="lg"
                variant="ghost"
                className="h-11 px-4"
                aria-label={`${t("remove")}: ${plan.name}`}
                onClick={() => remove(plan, index)}
              >
                <Trash2Icon data-icon="inline-start" />
                {t("remove")}
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
