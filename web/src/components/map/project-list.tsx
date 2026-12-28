import { ExternalLinkIcon, MapPinIcon, SearchXIcon } from "lucide-react"
import { memo, useState } from "react"
import { filterStore, type Development } from "@/components/map/catalog"
import { CompareButton } from "@/components/map/compare"
import { StatusBadge, UnconfirmedBadge, useMapText } from "@/components/map/text"
import { Company } from "@/components/shared/company"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { hasMapPoint, safeSourceUrl } from "@/core/astana-map-model.js"
import { cn } from "@/lib/utils"

const STEP = 30
export const rowId = (id: string) => `zhk-${id}`

type Actions = { onOpen: (id: string) => void; onShow: (id: string) => void }

const Row = memo(function Row({ project, selected, onOpen, onShow }: Actions & { project: Development; selected: boolean }) {
  const text = useMapText()
  const { m, tr } = text
  const official = safeSourceUrl(project.officialUrl)
  const link = official ?? safeSourceUrl(project.primarySaleUrl)
  return (
    <li className={cn("relative flex flex-col gap-3 px-5 py-4 hover:bg-muted/70", selected && "bg-secondary hover:bg-secondary")}>
      <div className="flex items-center justify-between gap-3">
        <Company name={project.developer} className="text-sm text-muted-foreground" />
        {project.unconfirmed ? <UnconfirmedBadge /> : <StatusBadge status={project.status} />}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-base leading-snug font-semibold">
          <button
            type="button"
            id={rowId(project.id)}
            aria-current={selected || undefined}
            onClick={() => onOpen(project.id)}
            className="text-left outline-none after:absolute after:inset-0 focus-visible:after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/60 focus-visible:after:ring-inset"
          >
            {project.name}
          </button>
        </h3>
        <p className="text-sm text-muted-foreground">{project.address || m("unknownAddress")}</p>
        <p className="text-sm text-muted-foreground">
          {[
            text.housingClass(project),
            project.district ? text.districtLong(project.district) : null,
            (project.unconfirmed ? text.stage(project.status) : text.finishes(project.finishes)).toLowerCase(),
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {project.price ? (
          <p className="text-lg font-semibold tabular-nums">{text.from(project.price)}</p>
        ) : (
          <p className="text-sm text-muted-foreground">{m("cmpPriceUnknown")}</p>
        )}
        <div className="relative z-1 ml-auto flex gap-1.5">
          {hasMapPoint(project) ? (
            <Button
              variant="outline"
              size="icon"
              className="max-lg:size-11"
              aria-label={`${m("showOnMap")}: ${project.name}`}
              title={m("showOnMap")}
              onClick={() => onShow(project.id)}
            >
              <MapPinIcon />
            </Button>
          ) : null}
          {link ? (
            // On phones this link is one tap away in the details, so the price keeps its line.
            <Button asChild variant="outline" size="icon" className="max-lg:size-11 max-sm:hidden">
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${m(official ? "officialSite" : "offerSource")}: ${project.name}`}
                title={official ? tr("Компания сайты", "Сайт застройщика", "Developer website") : m("offerSource")}
              >
                <ExternalLinkIcon />
              </a>
            </Button>
          ) : null}
          {project.unconfirmed ? null : <CompareButton id={project.id} name={project.name} className="max-lg:h-11" />}
        </div>
      </div>
    </li>
  )
})

export function ProjectList({ projects, selected, ...actions }: Actions & { projects: Development[]; selected: string | null }) {
  const { m, tr } = useMapText()
  // A new search starts from the first page again.
  const [page, setPage] = useState({ projects, count: STEP })
  const count = page.projects === projects ? page.count : STEP
  if (!projects.length)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>{m("empty")}</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" className="h-11" onClick={filterStore.reset}>
            {m("reset")}
          </Button>
        </EmptyContent>
      </Empty>
    )
  return (
    <>
      <ul className="divide-y border-t">
        {projects.slice(0, count).map((project) => (
          <Row key={project.id} project={project} selected={project.id === selected} {...actions} />
        ))}
      </ul>
      {count < projects.length ? (
        <div className="border-t p-5">
          <Button variant="secondary" className="h-11 w-full" onClick={() => setPage({ projects, count: count + STEP })}>
            {tr(
              `Тағы ${Math.min(STEP, projects.length - count)} ЖК көрсету`,
              `Показать ещё ${Math.min(STEP, projects.length - count)}`,
              `Show ${Math.min(STEP, projects.length - count)} more`
            )}
          </Button>
        </div>
      ) : null}
    </>
  )
}
