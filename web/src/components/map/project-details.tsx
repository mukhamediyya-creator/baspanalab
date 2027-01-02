import { ChevronDownIcon, ExternalLinkIcon, MapPinIcon, TriangleAlertIcon } from "@/components/icons"
import { useState } from "react"
import { Link } from "react-router"
import { useHub } from "@/components/hub/catalog"
import type { Development, Offer } from "@/components/map/catalog"
import { quarterKey } from "@/components/map/catalog"
import { CompareButton } from "@/components/map/compare"
import { StatusBadge, UnconfirmedBadge, useMapText } from "@/components/map/text"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { classText } from "@/core/astana-map-i18n.js"
import { hasMapPoint, safeSourceUrl } from "@/core/astana-map-model.js"
import { pageOf } from "@/core/hub.js"

const OFFERS_SHOWN = 4
const linkStyle = "inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"

function SourceLink({ url, children }: { url: string | null; children: React.ReactNode }) {
  const safe = safeSourceUrl(url)
  if (!safe) return <span>{children}</span>
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className={linkStyle}>
      {children}
      <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
    </a>
  )
}

function OfferRow({ offer, fallback }: { offer: Offer; fallback: string }) {
  const text = useMapText()
  const { m, number } = text
  const done = quarterKey(offer.completionLabel)
  const facts = [
    text.statusShort(offer.status),
    text.finishes(offer.finishOptions?.length ? offer.finishOptions : ["unknown"]).toLowerCase(),
    offer.completionLabel ? `${m("plannedCompletion").toLowerCase()}: ${done ? text.quarter(done) : offer.completionLabel}` : null,
    Number.isFinite(offer.availableUnits) ? `${m("availableUnits").toLowerCase()}: ${number(offer.availableUnits as number)}` : null,
  ]
  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold">{offer.name || fallback}</span>
        <span className={offer.priceFrom ? "font-semibold tabular-nums" : "text-muted-foreground"}>
          {offer.priceFrom ? text.from(offer.priceFrom) : m("cmpPriceUnknown")}
        </span>
      </div>
      <p className="text-muted-foreground">{facts.filter(Boolean).join(", ")}</p>
      <p>
        <SourceLink url={offer.saleEvidence.url}>{m("developerOffer")}</SourceLink>
      </p>
    </li>
  )
}

/** Everything known about one development. The company and the name are in the panel or sheet header above it. */
export function ProjectDetails({
  project,
  collectedAt,
  onShow,
}: {
  project: Development
  collectedAt: string
  onShow: (id: string) => void
}) {
  const text = useMapText()
  const { m, tr, money, number } = text
  const [allOffers, setAllOffers] = useState(false)
  const official = safeSourceUrl(project.officialUrl)
  const site = official ?? safeSourceUrl(project.primarySaleUrl)
  const { data: hub } = useHub()
  const listed = hub?.projects.find((item) => item.id === project.id)
  const page = listed ? pageOf(listed) : null
  const offers = allOffers ? project.offers : project.offers.slice(0, OFFERS_SHOWN)
  const facts: [string, string | null][] = [
    [m("address"), project.address || m("unknownAddress")],
    [m("district"), project.district ? text.district(project.district) : null],
    [m("housingClass"), text.housingClass(project)],
    [m("registryClass"), project.registryClass],
    [m("finishing"), project.unconfirmed ? null : text.finishes(project.finishes)],
    [m("plannedCompletion"), project.unconfirmed ? null : (text.completion(project) ?? m("cmpNoDate"))],
    [m("sourceStatus"), project.statusLabel ?? null],
  ]
  return (
    <div className="flex flex-col gap-6 px-5 pb-6 text-sm">
      <div className="flex flex-wrap gap-1.5">
        {project.unconfirmed ? <UnconfirmedBadge /> : <StatusBadge status={project.status} />}
        <Badge variant="secondary" className="h-6">
          {text.housingClass(project)}
        </Badge>
        {project.unconfirmed ? (
          <Badge variant="secondary" className="h-6">
            {text.stage(project.status)}
          </Badge>
        ) : (
          <Badge variant="outline" className="h-6">
            {m("primaryOnly")}
          </Badge>
        )}
      </div>

      {project.unconfirmed ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertDescription>
            {tr(
              "Компаниядан қазір пәтер сатылып жатқаны расталмаған. Бағасы мен бос пәтерді компаниядан сұраңыз.",
              "Текущая продажа квартир застройщиком не подтверждена. Цену и наличие уточняйте в компании.",
              "A current apartment sale by the developer is not confirmed. Ask the company about price and availability."
            )}
          </AlertDescription>
        </Alert>
      ) : null}
      {project.coordinatesApproximate ? (
        <p className="text-muted-foreground">
          {tr("Картадағы орны шамамен көрсетілген.", "Место на карте указано приблизительно.", "The map position is approximate.")}
        </p>
      ) : null}

      <div className={project.unconfirmed ? "hidden" : "flex flex-col gap-1"}>
        {project.price ? (
          <p className="text-2xl font-bold tracking-tight tabular-nums">{text.from(project.price)}</p>
        ) : (
          <p className="text-lg font-semibold">{m("cmpPriceUnknown")}</p>
        )}
        {project.price && project.priceMax && project.priceMax > project.price ? (
          <p className="text-muted-foreground tabular-nums">
            {m("cmpRange")}: {money(project.price)} – {money(project.priceMax)}
          </p>
        ) : null}
        {project.updated.length ? (
          <p className="text-muted-foreground">
            {m("saleAsOf")}: {project.updated.map(text.day).join(", ")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {site ? (
          <Button asChild className="h-11">
            <a href={site} target="_blank" rel="noopener noreferrer">
              {official ? tr("Компания сайты", "Сайт застройщика", "Developer website") : m("offerSource")}
              <ExternalLinkIcon data-icon="inline-end" />
            </a>
          </Button>
        ) : null}
        {project.unconfirmed || !page ? null : (
          <Button asChild variant="secondary" className="h-11">
            <Link to={page}>{tr("Кешен беті", "Страница ЖК", "Its page")}</Link>
          </Button>
        )}
        {hasMapPoint(project) ? (
          <Button variant="secondary" className="h-11" onClick={() => onShow(project.id)}>
            <MapPinIcon data-icon="inline-start" />
            {m("showOnMap")}
          </Button>
        ) : null}
        {project.unconfirmed ? null : <CompareButton id={project.id} name={project.name} className="h-11" />}
      </div>

      {project.conflicts?.length ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertDescription>{m("conflict")}</AlertDescription>
        </Alert>
      ) : null}
      {hasMapPoint(project) ? null : <p className="text-muted-foreground">{m("noPoint")}</p>}

      <dl className="flex flex-col gap-3">
        {facts.map(([label, value]) =>
          value ? (
            <div key={label} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium wrap-break-word">{value}</dd>
            </div>
          ) : null
        )}
      </dl>

      <section className={project.unconfirmed ? "hidden" : "flex flex-col gap-1"}>
        <h3 className="text-base font-semibold">
          {m("primaryOffers")}, {number(project.offers.length)}
        </h3>
        <ul className="divide-y">
          {offers.map((offer) => (
            <OfferRow key={offer.id} offer={offer} fallback={project.name} />
          ))}
        </ul>
        {project.offers.length > OFFERS_SHOWN ? (
          <Button variant="secondary" className="h-11 self-start" aria-expanded={allOffers} onClick={() => setAllOffers(!allOffers)}>
            {allOffers
              ? tr("Қысқарту", "Свернуть", "Show fewer")
              : tr(
                  `Барлық ${number(project.offers.length)} үйді көрсету`,
                  `Показать все: ${number(project.offers.length)}`,
                  `Show all ${number(project.offers.length)}`
                )}
          </Button>
        ) : null}
        <p className="pt-2 text-muted-foreground">{m("inventoryNote")}</p>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">{m("sources")}</h3>
        <ul className="flex flex-col gap-1.5">
          {project.sources.map((source) => (
            <li key={source.url}>
              <SourceLink url={source.url}>{text.source(source.name)}</SourceLink>
            </li>
          ))}
        </ul>
        {project.sourceFacts?.length ? (
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="-ml-3 h-11">
                {m("sourceValues")}
                <ChevronDownIcon data-icon="inline-end" />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="flex flex-col gap-1.5">
                {project.sourceFacts.map((fact) => {
                  const values = [
                    fact.statusLabel ??
                      (fact.status
                        ? text.statusShort(fact.status === "construction" ? "building" : (fact.status as Development["status"]))
                        : null),
                    fact.finish,
                    fact.housingClass ? classText(fact.housingClass, text.lang) : null,
                    fact.registryClass ? `${fact.registryClass} (${m("registryShort")})` : null,
                    fact.developer,
                  ]
                  return (
                    <li key={fact.source + fact.url} className="text-muted-foreground">
                      <SourceLink url={fact.url}>{text.source(fact.source)}</SourceLink>: {values.filter(Boolean).join(", ")}
                    </li>
                  )
                })}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        ) : null}
        <p className="text-muted-foreground">
          {m("checked")}: {text.day(project.checkedAt ?? project.offers[0]?.saleEvidence.checkedAt ?? collectedAt)}
        </p>
      </section>
    </div>
  )
}
