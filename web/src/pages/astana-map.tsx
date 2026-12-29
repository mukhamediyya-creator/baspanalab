import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, MapIcon, XIcon } from "lucide-react"
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import "leaflet/dist/leaflet.css"
import "@/components/map/map.css"
import {
  desktopNow,
  filterProjects,
  filterStore,
  useCatalog,
  useDesktop,
  viewStore,
  type Bounds,
  type Catalog,
  type Development,
  type Status,
} from "@/components/map/catalog"
import { CompareTray } from "@/components/map/compare"
import { SearchAndFilters } from "@/components/map/filters"
import { MapCanvas, type MapTarget } from "@/components/map/map-canvas"
import { ProjectDetails } from "@/components/map/project-details"
import { ProjectList, rowId } from "@/components/map/project-list"
import { StatusMark, useMapText } from "@/components/map/text"
import { Company } from "@/components/shared/company"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { catalogCounts, CONSTRUCTION_STATUSES, hasMapPoint, safeSourceUrl } from "@/core/astana-map-model.js"
import { cn } from "@/lib/utils"

const NONE: Development[] = []

function Legend({ projects, className }: { projects: Development[]; className?: string }) {
  const { status, tr, unconfirmed } = useMapText()
  const present = (CONSTRUCTION_STATUSES as Status[]).filter((value) =>
    projects.some((project) => !project.unconfirmed && project.status === value)
  )
  return (
    <ul className={cn("flex text-sm", className)} aria-label={tr("Карта белгілері", "Обозначения на карте", "Map legend")}>
      {present.map((value) => (
        <li key={value} className="flex items-center gap-2">
          <StatusMark status={value} />
          {status(value)}
        </li>
      ))}
      {projects.some((project) => project.unconfirmed) ? (
        <li className="flex items-center gap-2">
          <StatusMark status="unknown" />
          {unconfirmed}
        </li>
      ) : null}
    </ul>
  )
}

function Sources({ data }: { data: Catalog }) {
  const { m, tr, day, source } = useMapText()
  return (
    <section className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="flex max-w-2xl flex-col gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">
          {tr("Картада қандай ЖК көрсетіледі", "Что показано на карте", "What the map shows")}
        </h2>
        {["scopeHint", "coverage", "portfolioNote", "statusNote", "classNote", "inventoryNote"]
          .filter((key) => key !== "portfolioNote" || data.projects.some((project) => project.unconfirmed))
          .map((key) => (
          <p key={key} className="text-muted-foreground">
            {m(key)}
          </p>
        ))}
      </div>
      <div className="flex flex-col items-start gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">{m("sources")}</h2>
        <p className="text-muted-foreground">
          {m("checked")}: <time dateTime={data.collectedAt}>{day(data.collectedAt)}</time>
        </p>
        <ul className="flex flex-col gap-2.5">
          {data.sources.map((item) => (
            <li key={item.url}>
              <a
                href={safeSourceUrl(item.url) ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {source(item.name)}
              </a>
              {item.updatedAt ? (
                <span className="text-muted-foreground">
                  , {m("sourceUpdated").toLowerCase()}: {day(item.updatedAt)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        <Button asChild variant="outline" className="h-11">
          <a href="/astana-projects.json" download="BaspanaLab-Astana-projects.json">
            <DownloadIcon data-icon="inline-start" />
            {m("download")}
          </a>
        </Button>
      </div>
    </section>
  )
}

export default function AstanaMap() {
  const text = useMapText()
  const { m, tr, number, lang } = text
  const { data, failed, retry } = useCatalog()
  const filters = filterStore.use()
  const { selected } = viewStore.use()
  const desktop = useDesktop()
  const [panel, setPanel] = useState(true)
  const [details, setDetails] = useState(false)
  const [target, setTarget] = useState<MapTarget | null>(null)
  const [bounds, setBounds] = useState<Bounds | null>(null)
  const [mapHidden, setMapHidden] = useState(false)
  const listTop = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const projects = data?.projects ?? NONE

  const { query, developer, status, housingClass, district, maxPrice, inView } = useDeferredValue(filters)
  const matches = useMemo(
    () =>
      filterProjects(projects, { query, developer, status, housingClass, district, maxPrice }).sort((a, b) =>
        a.name.localeCompare(b.name, lang)
      ),
    [projects, query, developer, status, housingClass, district, maxPrice, lang]
  )
  const area = inView ? bounds : null
  const listed = useMemo(() => (area ? filterProjects(matches, { inView: true }, area) : matches), [matches, area])
  // The header counts developments on sale only.
  const counts = useMemo(() => catalogCounts(projects.filter((project) => !project.unconfirmed)), [projects])
  const chosen = projects.find((project) => project.id === selected) ?? null
  const open = details && chosen !== null

  useEffect(() => {
    document.title = `${tr("Астана картасы", "Карта Астаны", "Astana map")} · БаспанаLab`
  }, [tr])

  // On phones the list slides over the map: offer a way back once the map is covered.
  useEffect(() => {
    const mark = listTop.current
    if (!mark || desktop) return
    const observer = new IntersectionObserver(
      ([entry]) => setMapHidden(!entry.isIntersecting && entry.boundingClientRect.top < innerHeight / 2),
      { rootMargin: "-180px 0px 0px" }
    )
    observer.observe(mark)
    return () => observer.disconnect()
  }, [desktop])

  const select = useCallback((id: string) => {
    viewStore.set({ selected: id })
    // Bring the row beside the map into view; on phones that would scroll the page away from the map.
    if (desktopNow()) document.getElementById(rowId(id))?.closest("li")?.scrollIntoView({ block: "nearest" })
  }, [])
  const openDetails = useCallback((id: string) => {
    viewStore.set({ selected: id })
    setPanel(true)
    setDetails(true)
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }, [])
  const openFromList = useCallback(
    (id: string) => {
      openDetails(id)
      setTarget({ id, card: false })
    },
    [openDetails]
  )
  const backToMap = () => window.scrollTo({ top: 0, behavior: "smooth" })
  const showOnMap = useCallback(
    (id: string) => {
      // A development hidden by the filters has no pin until they are cleared.
      const { labels, ...active } = filterStore.get()
      const project = projects.find((item) => item.id === id)
      if (project && !filterProjects([project], { ...active, inView: false }).length) {
        filterStore.reset()
        filterStore.set({ labels })
      }
      viewStore.set({ selected: id })
      setDetails(false)
      setTarget({ id, card: true })
      if (!desktopNow()) window.scrollTo({ top: 0, behavior: "smooth" })
    },
    [projects]
  )
  const closeDetails = () => {
    setDetails(false)
    const id = selected
    requestAnimationFrame(() => id && document.getElementById(rowId(id))?.focus({ preventScroll: true }))
  }

  const list = (
    <>
      <header className="flex flex-col gap-4 px-5 pt-5 pb-1">
        <h1 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">{m("title").replace(/\.$/, "")}</h1>
        {data ? (
          <dl className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-4 text-sm">
            {(["total", "mapped", "developers"] as const).map((key) => (
              <div key={key} className="flex min-w-0 flex-col-reverse justify-end">
                <dt className="leading-snug wrap-break-word text-muted-foreground">{m(key)}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{number(counts[key])}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </header>
      <div className="sticky top-0 z-10 bg-card px-5 py-3 max-lg:top-18">
        <SearchAndFilters projects={projects} found={listed.length} desktop={desktop} />
      </div>
      {data ? (
        <>
          <div className="flex flex-col gap-3 px-5 pb-4">
            <p role="status" className="text-sm font-medium">
              {m("results", { count: number(listed.length), mapped: number(listed.filter(hasMapPoint).length) })}
            </p>
            <Legend projects={projects} className="flex-wrap gap-x-4 gap-y-1.5 text-muted-foreground lg:hidden" />
          </div>
          <h2 className="sr-only">{tr("Табылған ЖК", "Найденные ЖК", "Developments found")}</h2>
          <ProjectList projects={listed} selected={selected} onOpen={openFromList} onShow={showOnMap} />
        </>
      ) : failed ? (
        <Alert variant="destructive" className="mx-5 w-auto">
          <AlertDescription>{m("catalogError")}</AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={() => void retry()}>
              {tr("Қайталау", "Повторить", "Try again")}
            </Button>
          </AlertAction>
        </Alert>
      ) : (
        <div className="flex flex-col gap-3 px-5 pb-5" role="status" aria-label={m("loading")}>
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-36 rounded-3xl" />
          ))}
        </div>
      )}
    </>
  )

  return (
    <>
      <div
        className={cn(
          "relative flex flex-col lg:grid lg:h-[calc(100svh-4.5rem-1px)] lg:min-h-140",
          panel ? "lg:grid-cols-[26rem_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)]"
        )}
      >
        <aside
          id="map-panel"
          hidden={desktop && !panel}
          aria-label={tr("Табылған ЖК тізімі", "Список найденных ЖК", "List of developments")}
          className="relative z-10 min-h-0 bg-card max-lg:order-2 max-lg:-mt-7 max-lg:rounded-t-4xl max-lg:pb-4 max-lg:shadow-[0_-8px_24px_rgb(0_0_0/0.12)] lg:border-r"
        >
          <div ref={listTop} className="absolute top-0 h-px w-full" aria-hidden />
          <span aria-hidden className="mx-auto mt-3 block h-1.5 w-11 rounded-full bg-border lg:hidden" />
          {desktop ? (
            <ScrollArea inert={open} className="h-full *:data-[slot=scroll-area-viewport]:[&>div]:block!">
              {list}
            </ScrollArea>
          ) : (
            list
          )}
          {desktop && open && chosen && data ? (
            <div
              className="absolute inset-0 z-20 flex flex-col bg-card"
              onKeyDown={(event) => {
                if (event.key === "Escape") closeDetails()
              }}
            >
              <div className="px-3 pt-3">
                <Button variant="ghost" className="h-11" onClick={closeDetails}>
                  <ArrowLeftIcon data-icon="inline-start" />
                  {tr("Тізімге оралу", "К списку", "Back to the list")}
                </Button>
              </div>
              <ScrollArea className="min-h-0 flex-1 *:data-[slot=scroll-area-viewport]:[&>div]:block!">
                <div className="flex flex-col gap-3 px-5 pt-2 pb-4">
                  <Company name={chosen.developer} size="md" className="text-muted-foreground" />
                  <h2 ref={heading} tabIndex={-1} className="text-2xl leading-tight font-semibold tracking-tight outline-none">
                    {chosen.name}
                  </h2>
                </div>
                <ProjectDetails key={chosen.id} project={chosen} collectedAt={data.collectedAt} onShow={showOnMap} />
              </ScrollArea>
            </div>
          ) : null}
        </aside>

        <div className="relative max-lg:sticky max-lg:top-18 max-lg:order-1 max-lg:h-[54svh] max-lg:min-h-72">
          <MapCanvas
            projects={projects}
            visible={matches}
            listed={listed}
            selected={selected}
            labels={filters.labels}
            target={target}
            onSelect={select}
            onDetails={openDetails}
            onBounds={setBounds}
          />
          <Button
            variant="secondary"
            className="absolute top-1/2 left-0 h-16 w-7 -translate-y-1/2 rounded-l-none bg-card px-0 shadow-lg max-lg:hidden"
            aria-label={m("togglePanel")}
            aria-expanded={panel}
            aria-controls="map-panel"
            onClick={() => setPanel(!panel)}
          >
            {panel ? <ChevronLeftIcon /> : <ChevronRightIcon />}
          </Button>
          {data ? (
            <Legend
              projects={projects}
              className="pointer-events-none absolute bottom-4 left-4 flex-col gap-1.5 rounded-3xl bg-card/95 px-4 py-3 shadow-lg ring-1 ring-foreground/10 max-lg:hidden"
            />
          ) : null}
        </div>

        <div
          className={cn(
            "pointer-events-none z-20 flex flex-col items-center gap-2 px-3 max-lg:sticky max-lg:bottom-3 max-lg:order-3 max-lg:pb-3 lg:absolute lg:right-0 lg:bottom-28 xl:right-20 xl:bottom-5",
            panel ? "lg:left-104 xl:left-174" : "lg:left-0 xl:left-70"
          )}
        >
          {mapHidden && !desktop ? (
            <Button className="pointer-events-auto h-11 shadow-lg" onClick={backToMap}>
              <MapIcon data-icon="inline-start" />
              {tr("Картаға оралу", "К карте", "Back to the map")}
            </Button>
          ) : null}
          <CompareTray projects={projects} onShow={showOnMap} />
        </div>
      </div>

      {data ? <Sources data={data} /> : null}

      {data && chosen && !desktop ? (
        <Sheet open={open} onOpenChange={setDetails}>
          <SheetContent side="bottom" showCloseButton={false} aria-describedby={undefined} className="max-h-[88svh] gap-0 rounded-t-4xl">
            <div className="flex items-start justify-between gap-4 p-5 pb-4">
              <div className="flex min-w-0 flex-col gap-2">
                <Company name={chosen.developer} className="text-muted-foreground" />
                <SheetTitle className="text-2xl leading-tight font-semibold tracking-tight">{chosen.name}</SheetTitle>
              </div>
              <SheetClose asChild>
                <Button variant="secondary" size="icon-lg" className="size-11 shrink-0" aria-label={m("close")}>
                  <XIcon />
                </Button>
              </SheetClose>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain">
              <ProjectDetails key={chosen.id} project={chosen} collectedAt={data.collectedAt} onShow={showOnMap} />
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </>
  )
}
