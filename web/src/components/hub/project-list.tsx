import { Link } from "react-router"
import type { HubProject } from "@/components/hub/catalog"
import { useMapText } from "@/components/map/text"
import { CompanyLogo } from "@/components/shared/company"
import { pageOf } from "@/core/hub.js"
import { cn } from "@/lib/utils"

export type ProjectRow = { project: HubProject; price?: number; monthly?: string; note?: string }

/** Still listed as being built a full quarter after its stated date. A fact about the date, not a judgement of the company. */
function overdue({ status, quarters }: HubProject) {
  const now = new Date()
  const month = now.getMonth() - 3
  const quarter = (now.getFullYear() + Math.floor(month / 12)) * 10 + Math.floor(((month + 12) % 12) / 3) + 1
  return status === "building" && quarters.length > 0 && quarters[quarters.length - 1] < quarter
}

/** Developments as rows, so prices stand under each other and are easy to compare. The whole row opens the page. */
export function ProjectList({ rows, company = true }: { rows: ProjectRow[]; company?: boolean }) {
  const text = useMapText()
  const { tr, money } = text
  const about = (project: HubProject) =>
    [text.housingClass(project), project.district ? text.districtLong(project.district) : null].filter(Boolean).join(", ")
  const ready = (project: HubProject) => {
    const { status, quarters } = project
    if (status === "completed") return text.statusShort(status)
    const when = text.completion({ quarters }) ?? text.statusShort(status)
    return overdue(project) ? tr(`${when}, мерзімі өткен`, `${when}, срок прошёл`, `${when}, date has passed`) : when
  }
  const monthly = rows.some((row) => row.monthly)
  const grid = cn(
    "md:grid md:items-center md:gap-x-6",
    monthly
      ? "md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_minmax(0,1fr)_9rem] lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_9.5rem_8rem]"
      : "md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_10.5rem]"
  )
  return (
    <div>
      <div aria-hidden className={cn("hidden border-b-2 border-foreground pb-3 text-sm font-semibold", grid)}>
        <span>{tr("Тұрғын үй кешені", "Жилой комплекс", "Development")}</span>
        <span>{tr("Класы мен ауданы", "Класс и район", "Class and district")}</span>
        <span>{tr("Дайын болуы", "Готовность", "Completion")}</span>
        <span className="text-right">{tr("Бағасы", "Цена от", "Price from")}</span>
        {monthly ? <span className="text-right max-lg:hidden">{tr("Айына", "В месяц", "A month")}</span> : null}
      </div>
      <ul className="max-md:border-t-2 max-md:border-foreground">
        {rows.map(({ project, price = project.price, monthly: payment, note }) => (
          <li key={project.id} className="border-b">
            <Link
              to={pageOf(project)}
              className={cn(
                "group flex flex-col gap-2 py-4 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring md:-mx-4 md:px-4",
                grid
              )}
            >
              <span className="flex min-w-0 items-center gap-4">
                {company ? (
                  <span className="grid w-20 shrink-0 place-items-center">
                    <CompanyLogo name={project.developer} size="sm" />
                  </span>
                ) : null}
                <span className="flex min-w-0 flex-col">
                  <span className="text-lg leading-snug font-semibold group-hover:text-primary">{project.name}</span>
                  {company || note ? (
                    <span className="truncate text-muted-foreground">
                      {[company ? project.developer : null, note].filter(Boolean).join(", ")}
                    </span>
                  ) : null}
                </span>
              </span>
              <span className="text-muted-foreground md:hidden">{[about(project), ready(project)].join(", ")}</span>
              <span className="text-muted-foreground max-md:hidden">{about(project)}</span>
              <span className="text-muted-foreground max-md:hidden">{ready(project)}</span>
              <span className="flex flex-wrap items-baseline justify-between gap-x-3 md:flex-col md:items-end">
                <span className={cn("tabular-nums", price ? "text-lg font-bold" : "text-muted-foreground")}>
                  {price ? (
                    <>
                      <span className="md:hidden">{text.from(price)}</span>
                      <span className="max-md:hidden">{money(price)}</span>
                    </>
                  ) : (
                    tr("жарияланбаған", "не опубликована", "not published")
                  )}
                </span>
                {payment ? (
                  <span className="text-muted-foreground tabular-nums lg:hidden">
                    {tr(`айына ${payment}`, `${payment} в месяц`, `${payment} a month`)}
                  </span>
                ) : null}
              </span>
              {monthly ? <span className="text-right text-lg tabular-nums max-lg:hidden">{payment}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
