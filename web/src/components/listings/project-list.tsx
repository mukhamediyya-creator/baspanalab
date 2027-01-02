import { ExternalLinkIcon, MapIcon } from "@/components/icons"
import { useMemo } from "react"
import { Link } from "react-router"
import { ASTANA, isCompany, MURAGER, projectCity } from "@/components/listings/filters"
import { siteNumbers, safeUrl } from "@/components/listings/utils"
import type { HubProject } from "@/components/hub/catalog"
import { ProjectList as HubList } from "@/components/hub/project-list"
import { CompanyLogo } from "@/components/shared/company"
import { SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { promotedFirst } from "@/core/hub.js"
import type { Project } from "@/lib/content"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const UNKNOWN = "Нақтылау қажет"

function ProjectRow({ project }: { project: Project }) {
  const { t, tr, translate } = useI18n()
  const url = project.source.startsWith("/") ? null : safeUrl(project.source)
  const text = (value: string) => siteNumbers(translate(value))
  const priced = project.price !== UNKNOWN
  return (
    <li className="grid gap-x-8 gap-y-4 py-6 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)_auto] md:items-center">
      <div className="flex min-w-0 items-start gap-4">
        {isCompany(project.developer) ? <CompanyLogo name={project.developer} size="lg" /> : null}
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-lg leading-snug font-semibold">{project.name}</h3>
          <p>{translate(project.developer)}</p>
          <p className="text-sm text-muted-foreground">{project === MURAGER ? tr(...MURAGER_ADDRESS) : translate(project.address)}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className={cn(priced ? "text-xl font-semibold" : "font-medium")}>
          {priced ? text(project.price) : tr("Бағасын сатушыдан нақтылаңыз", "Цену уточните у продавца", "Ask the seller for the price")}
        </p>
        {project.details ? <p className="text-sm">{text(project.details)}</p> : null}
        <p className="text-sm text-muted-foreground">
          {t("completion")}: {project.completion === UNKNOWN ? text(UNKNOWN).toLocaleLowerCase() : text(project.completion)}
        </p>
      </div>
      {project.source.startsWith("/") ? (
        <Button asChild className="h-11 px-4 max-md:justify-self-start">
          <Link to={project.source}>
            {tr("Кешенді көру", "Посмотреть ЖК", "See the development")}
            <span className="sr-only">, {project.name}</span>
          </Link>
        </Button>
      ) : url ? (
        <Button asChild variant="outline" className="h-11 px-4 max-md:justify-self-start">
          <a href={url} target="_blank" rel="noopener noreferrer">
            {t("projectSource")}
            <span className="sr-only">, {project.name}</span>
            <ExternalLinkIcon data-icon="inline-end" />
          </a>
        </Button>
      ) : null}
    </li>
  )
}

const MURAGER_ADDRESS: [string, string, string] = [
  MURAGER.address,
  "Алатауский район, западнее улицы Саина, севернее улицы Монке би",
  "Alatau district, west of Sain Street and north of Monke Bi Street",
]
/** Rows of the Astana catalogue shown here; all of them are on the page of the search. */
const SHOWN = 6

/** Astana from its full catalogue, then the other cities. GBG opens each city it builds in. */
export function ProjectList({ projects, astana }: { projects: Project[]; astana: HubProject[] }) {
  const { tr, lang, number, translate } = useI18n()
  const groups = useMemo(() => {
    const byCity = new Map<string, Project[]>()
    for (const project of projects) byCity.set(projectCity(project), [...(byCity.get(projectCity(project)) ?? []), project])
    return [...byCity].sort(([a], [b]) => translate(a).localeCompare(translate(b), lang))
  }, [projects, lang, translate])
  const cheapest = promotedFirst(astana.filter((project) => project.price).sort((a, b) => a.price! - b.price!)) as HubProject[]
  const count = (total: number) => tr(`Кешен саны: ${total}`, `Комплексов: ${total}`, `Developments: ${total}`)
  return (
    <div className="flex flex-col gap-16">
      {astana.length ? (
        <section>
          <SectionTitle title={translate(ASTANA)} description={count(astana.length)}>
            <Button asChild variant="outline" className="h-11 px-4">
              <Link to="/astana-map">
                <MapIcon data-icon="inline-start" />
                {tr("Картада көру", "Показать на карте", "See on the map")}
              </Link>
            </Button>
          </SectionTitle>
          <HubList rows={cheapest.slice(0, SHOWN).map((project) => ({ project }))} />
          <Button asChild size="lg" className="mt-6 h-12 text-base">
            <Link to="/homes">
              {tr(
                `Барлық ${number(astana.length)} кешеннен іздеу`,
                `Искать среди всех ${number(astana.length)} комплексов`,
                `Search all ${number(astana.length)} developments`
              )}
            </Link>
          </Button>
        </section>
      ) : null}
      {groups.map(([city, list]) => (
        <section key={city}>
          <SectionTitle title={translate(city)} description={count(list.length)} />
          <ul className="flex flex-col divide-y border-t">
            {list.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
