import { Link, useLocation } from "react-router"
import { useHub, type HubProject } from "@/components/hub/catalog"
import { PartnerNote } from "@/components/hub/partner-note"
import { coverOf } from "@/components/gbg/renders"
import { LeadDialog } from "@/components/leads/lead-dialog"
import { useMapText } from "@/components/map/text"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isPromoted, pageOf } from "@/core/hub.js"

/** Exterior views that read well in the banner. */
const VIEWS: Record<string, number[]> = { ozat: [1, 2, 3, 5], kokjiek: [1, 2, 3, 4, 5] }
/** The same page always shows the same home and picture, and neighbouring pages show different ones. */
const numberOf = (path: string) => [...path].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7)
/** The GBG home for the top of a page that is not about any place in particular. */
export function ownFor(projects: HubProject[], path: string) {
  const own = projects.filter((project) => isPromoted(project) && project.price)
  return own[numberOf(path) % own.length]
}

/** A GBG development shown outside GBG's own pages, above the list of the other companies. */
export function Promoted({ project, reason, picked }: { project: HubProject; reason?: string; picked?: number }) {
  const text = useMapText()
  const { tr } = text
  const page = pageOf(project)
  const slug = page.replace("/gbg/", "")
  const { pathname } = useLocation()
  const views = VIEWS[slug] ?? [1]
  const cover = coverOf(slug, views[Math.floor(numberOf(pathname) / 2) % views.length])
  const rooms = project.units.map(([count]) => count)
  const price = picked ? project.units.find(([count]) => count === picked)?.[1] : project.price
  const facts = [
    rooms.length ? [tr("Бөлме", "Комнат", "Rooms"), rooms.join(", ")] : null,
    [tr("Класы", "Класс", "Class"), text.housingClass(project)],
    text.completion(project) ? [tr("Дайын болады", "Срок сдачи", "Completion"), text.completion(project)!] : null,
  ].filter((fact) => fact !== null)
  return (
    <aside className="grid overflow-hidden rounded-xl bg-card ring-1 ring-border lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      {cover ? (
        <Link to={page} tabIndex={-1} aria-hidden className="block aspect-[16/10] overflow-hidden lg:aspect-auto lg:min-h-[28rem]">
          <img
            src={cover.large}
            srcSet={`${cover.small} 800w, ${cover.large} 1600w`}
            sizes="(min-width: 1024px) 720px, 100vw"
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        </Link>
      ) : null}
      <div className="flex flex-col gap-6 p-6 sm:p-9">
        <div className="flex flex-col gap-2">
          <h3 className="text-4xl leading-none font-bold tracking-tight sm:text-5xl">
            <Link to={page} className="hover:text-primary">
              {project.name}
            </Link>
          </h3>
          <p className="text-lg text-muted-foreground">{["GBG", reason].filter(Boolean).join(", ")}</p>
        </div>
        <p className="flex flex-col">
          <span className="text-muted-foreground">
            {picked
              ? tr(`${picked} бөлмелі пәтер`, `${picked}-комнатная квартира`, `${picked}-room flat`)
              : tr("Пәтерлер", "Квартиры", "Flats")}
          </span>
          <span className="text-3xl font-bold tracking-tight tabular-nums">
            {price ? text.from(price) : tr("Бағаны сұраңыз", "Цена по запросу", "Ask for the price")}
          </span>
        </p>
        <dl className="flex flex-col divide-y border-y">
          {facts.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex flex-wrap gap-3">
          <LeadDialog kind="flat" project={project.name} rooms={rooms.length ? rooms : undefined}>
            <Button size="lg" className="h-12 text-base">
              {tr("Өтінім қалдыру", "Оставить заявку", "Leave a request")}
            </Button>
          </LeadDialog>
          <Button asChild variant="outline" size="lg" className="h-12 text-base">
            <Link to={page}>{tr("Кешенді көру", "Посмотреть ЖК", "See the development")}</Link>
          </Button>
        </div>
        <PartnerNote />
      </div>
    </aside>
  )
}

/** The same card on pages that do not work with the catalogue themselves. */
export function PromotedTop() {
  const { tr } = useMapText()
  const { data, failed } = useHub()
  const { pathname } = useLocation()
  if (failed) return null
  const project = data ? ownFor(data.projects, pathname) : undefined
  if (!data) return <Skeleton className="h-96" />
  return project ? <Promoted project={project} reason={tr("Астана", "Астана", "Astana")} /> : null
}

/** One line for narrow lists, shown when the visitor's own filters leave no GBG development in them. */
export function PromotedRow({ project }: { project: { id: string; name: string; price: number | null } }) {
  const text = useMapText()
  const page = pageOf(project)
  const cover = coverOf(page.replace("/gbg/", ""))
  return (
    <Link
      to={page}
      className="flex items-center gap-4 border-t bg-secondary/50 px-5 py-4 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
    >
      {cover ? <img src={cover.small} alt="" loading="lazy" className="size-20 shrink-0 rounded-md object-cover" /> : null}
      <span className="flex min-w-0 flex-col gap-1">
        <span className="font-semibold">GBG, {project.name}</span>
        {project.price ? <span className="text-sm tabular-nums">{text.from(project.price)}</span> : null}
      </span>
    </Link>
  )
}
