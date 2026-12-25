import { AnimatedNumber } from "@/components/shared/animated-number"
import { BrandCard } from "@/components/shared/brand-card"
import { priceOf, validArea, type Market } from "@/components/prices/state"
import { Button } from "@/components/ui/button"
import type { PriceRow } from "@/lib/content"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** The answer of the page: what a flat of this size costs in the chosen city, new and resale side by side. */
export function CityAnswer({
  row,
  market,
  area,
  place,
  total,
  onCalculate,
}: {
  row: PriceRow
  market: Market
  area: number
  place: number
  total: number
  onCalculate: () => void
}) {
  const { t, tr, number, money, translate } = useI18n()
  const valid = validArea(area)
  const city = translate(row.city)
  const size = number(area, 2)
  const sum = valid ? priceOf(row, market) * area : NaN
  const gap = valid ? Math.round((row.resale_price - row.new_price) * area) : 0
  // The currency sign stays on the same line as its number.
  const difference = money(Math.abs(gap)).replace(" ", "\u00a0")
  const highest = Math.max(row.new_price, row.resale_price)
  const markets: { id: Market; label: string; price: number }[] = [
    { id: "new", label: t("newMarket"), price: row.new_price },
    { id: "resale", label: t("resaleMarket"), price: row.resale_price },
  ]
  return (
    <BrandCard className="gap-5 sm:p-6">
      <div className="flex flex-col gap-2" aria-live="polite">
        <h2 className="text-brand-muted">
          {!valid
            ? city
            : market === "new"
              ? tr(`${city}, ${size} m² жаңа пәтер`, `${city}, новая квартира ${size} m²`, `${city}, a new ${size} m² flat`)
              : tr(`${city}, ${size} m² қайталама пәтер`, `${city}, вторичная квартира ${size} m²`, `${city}, a resale ${size} m² flat`)}
        </h2>
        <AnimatedNumber
          className="text-4xl leading-none font-bold tracking-tight sm:text-5xl lg:text-4xl xl:text-5xl"
          value={sum}
          format={money}
        />
        <p className="text-brand-muted">
          {valid
            ? tr(
                `Бағасы бойынша ${total} қалада ${place}-орын`,
                `${place}-е место по цене из ${total} городов`,
                `Number ${place} by price of ${total} cities`
              )
            : tr(
                "Ауданды жазсаңыз, құны осы жерде шығады.",
                "Укажите площадь, и стоимость появится здесь.",
                "Enter an area and the cost appears here."
              )}
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <dl className="flex flex-col gap-4 text-sm">
          {markets.map((item) => (
            <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2">
              <dt className="text-brand-muted">{item.label}</dt>
              <dd className="font-semibold tabular-nums">{money(item.price)} / m²</dd>
              <span className="col-span-2 h-2 overflow-hidden rounded-full bg-brand-foreground/15" aria-hidden>
                <span
                  className={cn(
                    "block h-full rounded-full transition-[width] duration-500",
                    item.id === market ? "bg-lime" : "bg-brand-muted"
                  )}
                  style={{ width: `${(item.price / highest) * 100}%` }}
                />
              </span>
            </div>
          ))}
        </dl>
        {gap ? (
          <p className="text-sm text-brand-muted">
            {gap > 0
              ? tr(
                  `Осындай қайталама пәтер орта есеппен ${difference} қымбат.`,
                  `Вторичка такой же площади в среднем дороже на ${difference}.`,
                  `A resale flat of this size costs ${difference} more on average.`
                )
              : tr(
                  `Осындай қайталама пәтер орта есеппен ${difference} арзан.`,
                  `Вторичка такой же площади в среднем дешевле на ${difference}.`,
                  `A resale flat of this size costs ${difference} less on average.`
                )}
          </p>
        ) : null}
      </div>
      <Button size="lg" className="h-12 bg-lime text-base text-lime-foreground hover:bg-lime/85" disabled={!valid} onClick={onCalculate}>
        {t("calculateMortgage")}
      </Button>
    </BrandCard>
  )
}
