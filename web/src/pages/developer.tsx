import { ExternalLinkIcon } from "@/components/icons"
import { useParams } from "react-router"
import { byName, useHub } from "@/components/hub/catalog"
import { ProjectList } from "@/components/hub/project-list"
import { ownFor, Promoted } from "@/components/hub/promoted"
import { useMapText } from "@/components/map/text"
import { CompanyLogo } from "@/components/shared/company"
import { LoadError } from "@/components/shared/load-error"
import { Page, PageHeader } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { developerPage } from "@/core/hub.js"
import NotFound from "@/pages/not-found"

/** The developer's own site, when all of its developments are described on one. */
function siteOf(links: (string | null)[]) {
  const hosts = new Set(links.flatMap((link) => (link ? [new URL(link).origin] : [])))
  return hosts.size === 1 ? [...hosts][0] : null
}

export default function Developer() {
  const { slug = "" } = useParams()
  const text = useMapText()
  const { tr } = text
  const { data, failed, retry } = useHub()
  if (!data) return <Page>{failed ? <LoadError onRetry={() => void retry()} /> : <Skeleton className="h-[60dvh] rounded-4xl" />}</Page>
  const projects = data.projects.filter((project) => developerPage(project.developer) === `/developers/${slug}`).sort(byName)
  if (!projects.length) return <NotFound />
  const name = projects[0].developer
  const site = siteOf(projects.map((project) => project.site))
  const promoted = ownFor(data.projects, `/developers/${slug}`)
  return (
    <Page>
      <PageHeader
        back={{ to: "/developers", label: tr("Барлық компаниялар", "Все застройщики", "All developers") }}
        mark={<CompanyLogo name={name} size="lg" />}
        title={name}
        description={tr(
          `Астанада сатылымдағы кешендері: ${projects.length}.`,
          `Комплексов в продаже в Астане: ${projects.length}.`,
          `Developments on sale in Astana: ${projects.length}.`
        )}
      >
        {site ? (
          <Button asChild variant="secondary" className="h-11">
            <a href={site} target="_blank" rel="noopener noreferrer">
              {tr("Компания сайты", "Сайт застройщика", "Developer website")}
              <ExternalLinkIcon data-icon="inline-end" />
            </a>
          </Button>
        ) : null}
      </PageHeader>
      {promoted ? (
        <div className="pb-14">
          <Promoted project={promoted} />
        </div>
      ) : null}
      <ProjectList rows={projects.map((project) => ({ project }))} company={false} />
      <p className="max-w-3xl pt-12 text-sm text-muted-foreground">
        {tr(
          `Мәліметтер ашық дереккөздерден ${text.date(data.collectedAt)} алынған. Бұл компанияның ресми беті емес.`,
          `Сведения взяты из открытых источников ${text.date(data.collectedAt)}. Это не официальная страница компании.`,
          `The details come from public sources on ${text.date(data.collectedAt)}. This is not the company’s official page.`
        )}
      </p>
    </Page>
  )
}
