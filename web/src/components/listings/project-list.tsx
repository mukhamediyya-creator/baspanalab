import { ExternalLinkIcon, MapIcon } from "lucide-react"
import { useMemo } from "react"
import { Link } from "react-router"
import { ASTANA, isCompany, projectCity } from "@/components/listings/filters"
import { siteNumbers, safeUrl } from "@/components/listings/utils"
import { CompanyLogo } from "@/components/shared/company"
import { SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import type { Project } from "@/lib/content"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const UNKNOWN = "Нақтылау қажет"

function ProjectRow({ project }: { project: Project }) {
  const { t, tr, translate } = useI18n()
  const url = safeUrl(project.source)
  const text = (value: string) => siteNumbers(translate(value))
  const priced = project.price !== UNKNOWN
  return (
    <li className="grid gap-x-8 gap-y-4 py-6 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)_auto] md:items-center">
      <div className="flex min-w-0 items-start gap-4">
        {isCompany(project.developer) ? <CompanyLogo name={project.developer} size="lg" /> : null}
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-lg leading-snug font-semibold">{project.name}</h3>
          <p>{translate(project.developer)}</p>
          <p className="text-sm text-muted-foreground">{translate(project.address)}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className={cn(priced ? "text-xl font-semibold" : "font-medium")}>
          {priced ? text(project.price) : tr("Бағасын сатушыдан нақтылаңыз", "Цену уточните у продавца", "Ask the seller for the price")}
        </p>
        <p className="text-sm">{text(project.details)}</p>
        <p className="text-sm text-muted-foreground">
          {t("completion")}: {project.completion === UNKNOWN ? text(UNKNOWN).toLocaleLowerCase() : text(project.completion)}
        </p>
      </div>
      {url ? (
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

export function ProjectList({ projects }: { projects: Project[] }) {
  const { tr, lang, translate } = useI18n()
  const groups = useMemo(() => {
    const byCity = new Map<string, Project[]>()
    for (const project of projects) byCity.set(projectCity(project), [...(byCity.get(projectCity(project)) ?? []), project])
    return [...byCity].sort(([a], [b]) => translate(a).localeCompare(translate(b), lang))
  }, [projects, lang, translate])
  return (
    <div className="flex flex-col gap-12">
      {groups.map(([city, list]) => (
        <section key={city}>
          <SectionTitle
            title={translate(city)}
            description={tr(`Кешен саны: ${list.length}`, `Комплексов: ${list.length}`, `Developments: ${list.length}`)}
          >
            {city === ASTANA ? (
              <Button asChild variant="secondary" className="h-11 px-4">
                <Link to="/astana-map">
                  <MapIcon data-icon="inline-start" />
                  {tr("Астананың жаңа үйлері картада", "Новостройки Астаны на карте", "New Astana homes on a map")}
                </Link>
              </Button>
            ) : null}
          </SectionTitle>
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
