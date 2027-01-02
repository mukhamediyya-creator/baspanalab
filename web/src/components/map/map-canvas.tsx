import { LocateFixedIcon, MapIcon, MinusIcon, PlusIcon } from "@/components/icons"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { viewStore, type Bounds, type Development } from "@/components/map/catalog"
import { CompareButton } from "@/components/map/compare"
import type { Engine } from "@/components/map/engine"
import { StatusBadge, UnconfirmedBadge, useMapText } from "@/components/map/text"
import { Company } from "@/components/shared/company"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

/** A request to move the map. A new object repeats the move even for the same development. */
export type MapTarget = { id: string; card: boolean }

function PinCard({ project, onDetails, onClose }: { project: Development; onDetails: () => void; onClose: () => void }) {
  const text = useMapText()
  const { m, tr } = text
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => box.current?.focus({ preventScroll: true }), [project.id])
  return (
    <div
      ref={box}
      role="dialog"
      aria-label={project.name}
      tabIndex={-1}
      className="flex flex-col gap-3 p-4 outline-none"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        event.stopPropagation()
        onClose()
      }}
    >
      <Company name={project.developer} className="text-muted-foreground" />
      <div className="flex flex-col gap-0.5">
        <h3 className="text-base leading-snug font-semibold">{project.name}</h3>
        <span className="text-muted-foreground">{project.address || m("unknownAddress")}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {project.unconfirmed ? <UnconfirmedBadge /> : <StatusBadge status={project.status} />}
        <Badge variant="secondary" className="h-6">
          {text.housingClass(project)}
        </Badge>
        <Badge variant="outline" className="h-6">
          {project.unconfirmed ? text.stage(project.status) : text.finishes(project.finishes)}
        </Badge>
      </div>
      {project.price ? (
        <span className="text-lg font-semibold tabular-nums">{text.from(project.price)}</span>
      ) : (
        <span className="text-muted-foreground">{m("cmpPriceUnknown")}</span>
      )}
      <div className="flex gap-2">
        <Button className="h-11 flex-1" onClick={onDetails}>
          {tr("Толығырақ", "Подробнее", "Details")}
        </Button>
        {project.unconfirmed ? null : <CompareButton id={project.id} name={project.name} className="h-11 flex-1" />}
      </div>
    </div>
  )
}

type Props = {
  /** The whole catalogue, for pins. */
  projects: Development[]
  /** What the filters leave on the map. */
  visible: Development[]
  /** What the list shows, for "fit found". */
  listed: Development[]
  selected: string | null
  labels: boolean
  target: MapTarget | null
  onSelect: (id: string) => void
  onDetails: (id: string) => void
  onBounds: (bounds: Bounds) => void
}

export function MapCanvas({ projects, visible, listed, selected, labels, target, onSelect, onDetails, onBounds }: Props) {
  const text = useMapText()
  const { m, tr } = text
  const container = useRef<HTMLDivElement>(null)
  const [engine, setEngine] = useState<Engine | null>(null)
  const [failed, setFailed] = useState(false)
  const [tiles, setTiles] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const [card, setCard] = useState<string | null>(null)
  const opened = visible.find((project) => project.id === card)

  // Leaflet is a separate file: the list appears first and stays usable if the map cannot load.
  useEffect(() => {
    let gone = false
    let created: Engine | null = null
    import("@/components/map/engine")
      .then(({ createEngine }) => {
        if (gone || !container.current) return
        const { center, zoom } = viewStore.get()
        created = createEngine(container.current, {
          center,
          zoom,
          onMove: (view) => {
            viewStore.set({ center: view.center, zoom: view.zoom })
            onBounds(view.bounds)
          },
          onPopup: setCard,
          onTiles: setTiles,
        })
        setEngine(created)
      })
      .catch(() => {
        if (!gone) setFailed(true)
      })
    return () => {
      gone = true
      created?.destroy()
      setEngine(null)
    }
  }, [attempt, onBounds])

  useEffect(() => {
    engine?.setProjects(projects, {
      pin: (project) =>
        [
          project.name,
          project.developer,
          project.unconfirmed ? text.unconfirmed : text.statusShort(project.status),
          text.housingClass(project),
        ].join(", "),
      cluster: (count) =>
        tr(
          `${count} ЖК осы маңда, жақындату үшін басыңыз`,
          `${count} ЖК рядом, нажмите, чтобы приблизить`,
          `${count} developments here, select to zoom in`
        ),
    })
  }, [engine, projects, text, tr])
  useEffect(() => {
    engine?.setVisible(visible.map((project) => project.id))
  }, [engine, projects, text, visible])
  useEffect(() => engine?.setActive(selected), [engine, selected])
  useEffect(() => engine?.setLabels(labels), [engine, labels])
  useEffect(() => {
    if (target) engine?.show(target.id, target.card)
  }, [engine, target])

  // The card is drawn by React inside Leaflet's popup, so the popup is measured after it.
  useLayoutEffect(() => {
    if (!engine || !card) return
    if (opened) engine.updatePopup()
    else engine.closePopup()
  }, [engine, card, opened, text])
  useEffect(() => {
    if (card) onSelect(card)
  }, [card, onSelect])

  return (
    <section aria-label={m("mapLabel")} aria-describedby="map-hint" className="relative isolate size-full overflow-hidden bg-stage">
      <p id="map-hint" className="sr-only">
        {m("mapHint")}
      </p>
      <div ref={container} className="absolute inset-0" />
      {engine && opened
        ? createPortal(
            <PinCard
              project={opened}
              onDetails={() => {
                engine.closePopup()
                onDetails(opened.id)
              }}
              onClose={() => {
                engine.closePopup()
                engine.focusPin(opened.id)
              }}
            />,
            engine.popupNode
          )
        : null}

      {engine ? (
        <>
          <div className="absolute top-3 right-3 z-1000 flex gap-2 sm:top-4 sm:right-4">
            <span className="rounded-4xl bg-card shadow-sm ring-1 ring-foreground/10">
              <Button
                variant="ghost"
                className="h-11 max-sm:w-11 max-sm:px-0!"
                onClick={() => engine.fit(listed.map((project) => project.id))}
                disabled={!listed.length}
                title={m("fit")}
              >
                <LocateFixedIcon data-icon="inline-start" />
                <span className="max-sm:sr-only">{tr("Табылғанды көрсету", "Показать найденные", "Fit results")}</span>
              </Button>
            </span>
            <span className="rounded-4xl bg-card shadow-sm ring-1 ring-foreground/10">
              <Button variant="ghost" className="h-11" onClick={engine.city}>
                <MapIcon data-icon="inline-start" />
                {tr("Бүкіл Астана", "Вся Астана", "All Astana")}
                <span className="sr-only">. {m("fullCity")}</span>
              </Button>
            </span>
          </div>
          <div className="absolute z-1000 flex rounded-4xl bg-card shadow-sm ring-1 ring-foreground/10 max-lg:top-3 max-lg:left-3 max-lg:flex-row-reverse sm:max-lg:top-4 sm:max-lg:left-4 lg:right-4 lg:bottom-10 lg:flex-col">
            <Button variant="ghost" size="icon" className="size-11" aria-label={m("zoomIn")} onClick={engine.zoomIn}>
              <PlusIcon />
            </Button>
            <Button variant="ghost" size="icon" className="size-11" aria-label={m("zoomOut")} onClick={engine.zoomOut}>
              <MinusIcon />
            </Button>
          </div>
          {tiles ? null : (
            <Alert className="absolute inset-x-3 top-18 z-1000 mx-auto w-auto max-w-md shadow-sm">
              <AlertDescription>{m("tilesError")}</AlertDescription>
            </Alert>
          )}
        </>
      ) : failed ? (
        <div className="absolute inset-0 grid place-items-center p-4">
          <Alert variant="destructive" className="max-w-md">
            <AlertDescription>
              {tr(
                "Карта жүктелмеді. Тізім мен дереккөздер жұмыс істейді.",
                "Карта не загрузилась. Список и ссылки на источники работают.",
                "The map did not load. The list and source links still work."
              )}
            </AlertDescription>
            <AlertAction>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setFailed(false)
                  setAttempt(attempt + 1)
                }}
              >
                {tr("Қайталау", "Повторить", "Try again")}
              </Button>
            </AlertAction>
          </Alert>
        </div>
      ) : (
        <p role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-muted-foreground">
          <Spinner />
          {tr("Карта жүктелуде", "Загружаем карту", "Loading the map")}
        </p>
      )}
    </section>
  )
}
