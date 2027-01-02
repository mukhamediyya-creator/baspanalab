import { ExternalLinkIcon } from "@/components/icons"
import { useNavigate } from "react-router"
import { AreaTile } from "@/components/listings/area-tile"
import { calendarDay, hostName, safeUrl } from "@/components/listings/utils"
import { Button } from "@/components/ui/button"
import { mortgageStore } from "@/lib/calc"
import type { Listing } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

function FlatRow({ listing, largest }: { listing: Listing; largest: number }) {
  const { t, tr, number, money, date, translate } = useI18n()
  const navigate = useNavigate()
  const url = safeUrl(listing.source)
  const rooms = number(listing.rooms)
  const title = tr(
    `${rooms} бөлмелі пәтер, ${number(listing.area, 2)} m²`,
    `${rooms}-комнатная квартира, ${number(listing.area, 2)} m²`,
    `${rooms}-room flat, ${number(listing.area, 2)} m²`
  )
  const floor =
    listing.floor == null
      ? null
      : listing.floors
        ? tr(
            `${listing.floors} қабаттың ${listing.floor}-қабаты`,
            `${listing.floor}-й этаж из ${listing.floors}`,
            `Floor ${listing.floor} of ${listing.floors}`
          )
        : tr(`${listing.floor}-қабат`, `${listing.floor}-й этаж`, `Floor ${listing.floor}`)
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-4 py-6 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto] lg:items-center lg:gap-x-8">
      <AreaTile area={listing.area} largest={largest} />
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-lg leading-snug font-semibold">{title}</h3>
        <p>
          {translate(listing.city)}
          {floor ? `, ${floor.toLocaleLowerCase()}` : ""}
        </p>
        <p className="text-sm text-muted-foreground">
          {t("listingCaptured")}: <time dateTime={listing.captured_at}>{date(calendarDay(listing.captured_at))}</time>
        </p>
      </div>
      <div className="flex flex-col gap-1 max-lg:col-span-2 lg:text-right">
        <p className="text-2xl font-bold tracking-tight tabular-nums">{money(listing.price)}</p>
        <p className="text-sm text-muted-foreground tabular-nums">{money(listing.price / listing.area)} / m²</p>
      </div>
      <div className="flex flex-wrap gap-2 max-lg:col-span-2 lg:w-44 lg:flex-col">
        <Button
          variant="secondary"
          className="h-11 px-4 max-lg:flex-1"
          onClick={() => {
            mortgageStore.set({ price: listing.price })
            void navigate("/budget")
          }}
        >
          {t("calculateMortgage")}
          <span className="sr-only">, {title}</span>
        </Button>
        {url ? (
          <Button asChild variant="outline" className="h-11 px-4 max-lg:flex-1">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <span className="truncate">{hostName(url)}</span>
              <span className="sr-only">, {title}</span>
              <ExternalLinkIcon data-icon="inline-end" />
            </a>
          </Button>
        ) : null}
      </div>
    </li>
  )
}

export function FlatList({ listings, largest }: { listings: Listing[]; largest: number }) {
  return (
    <ul className="flex flex-col divide-y border-t">
      {listings.map((listing) => (
        <FlatRow key={listing.id} listing={listing} largest={largest} />
      ))}
    </ul>
  )
}
