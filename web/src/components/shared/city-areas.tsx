import { useEffect, useMemo, useRef } from "react"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { Flat3D } from "@/components/shared/flat-3d"
import { LoadError } from "@/components/shared/load-error"
import { SectionTitle } from "@/components/shared/page"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cityAreas } from "@/core/cities.js"
import { placeStore } from "@/lib/calc"
import { useContent } from "@/lib/content"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type CityArea = { city: string; price: number; area: number }

/** Pick a city and see how large a flat the same sum buys there. */
export function CityAreas({ sum }: { sum: number }) {
  const { tr, number, translate, month } = useI18n()
  const { data, failed, retry } = useContent()
  const { city, market } = placeStore.use()
  const list = useMemo((): CityArea[] => cityAreas(sum, data?.prices, market), [sum, data, market])
  const chosen = list.find((row) => row.city === city) ?? list[0]
  const largest = list[0]?.area ?? 1
  const listRef = useRef<HTMLUListElement>(null)
  const chosenCity = chosen?.city

  // Keep the chosen city in view inside the scrolling list without moving the page.
  useEffect(() => {
    const box = listRef.current
    const row = box?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!box || !row || box.scrollHeight <= box.clientHeight) return
    const top = row.offsetTop - box.offsetTop
    if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTo({ top: top - box.clientHeight / 2, behavior: "smooth" })
  }, [chosenCity, list])

  return (
    <>
      <SectionTitle
        title={tr("Осы сомаға қанша шаршы метр", "Сколько квадратов на эту сумму", "How many square metres this sum buys")}
        description={
          data
            ? tr(
                `Қалалардың орташа бағасы бойынша, ${month(data.pricesPeriod)}.`,
                `По средним ценам городов, ${month(data.pricesPeriod)}.`,
                `At average city prices, ${month(data.pricesPeriod)}.`
              )
            : undefined
        }
      >
        <ToggleGroup
          type="single"
          variant="outline"
          value={market}
          onValueChange={(next) => next && placeStore.set({ market: next as "new" | "resale" })}
          aria-label={tr("Нарық", "Рынок", "Market")}
        >
          <ToggleGroupItem value="new">{tr("Жаңа үй", "Новостройки", "New builds")}</ToggleGroupItem>
          <ToggleGroupItem value="resale">{tr("Қайталама", "Вторичка", "Resale")}</ToggleGroupItem>
        </ToggleGroup>
      </SectionTitle>
      {failed ? (
        <LoadError onRetry={() => void retry()} />
      ) : !data ? (
        <Skeleton className="h-96 rounded-4xl" />
      ) : !chosen ? (
        <p className="text-muted-foreground">
          {tr(
            "Үйдің бағасын жазыңыз, қалалар осы жерде шығады.",
            "Укажите цену жилья, и города появятся здесь.",
            "Enter a home price and the cities appear here."
          )}
        </p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="flex flex-col gap-3 max-lg:sticky max-lg:top-20 max-lg:z-10 lg:sticky lg:top-24">
            <Flat3D
              area={chosen.area}
              fit={largest}
              className="rounded-4xl max-lg:shadow-lg"
              canvasClassName="h-[min(19rem,36vh)] lg:h-[30rem]"
              caption={
                <span className="flex flex-col text-foreground">
                  <span className="font-medium">{translate(chosen.city)}</span>
                  <AnimatedNumber
                    className="text-4xl leading-tight font-bold tracking-tight lg:text-5xl"
                    value={chosen.area}
                    format={(value) => `${number(value, 1)} m²`}
                  />
                </span>
              }
            />
            <p className="text-sm text-muted-foreground max-lg:hidden">
              {tr(
                "Еденнің бір шаршысы 1 m². Пәтерді тінтуірмен айналдырыңыз. Пішіні шартты, нақты жоспар әр үйде әртүрлі.",
                "Одна клетка пола равна 1 m². Квартиру можно вращать мышью. Форма условная, реальная планировка у каждого дома своя.",
                "One floor tile is 1 m². Drag the flat to turn it. The shape is illustrative; real layouts differ."
              )}
            </p>
          </div>
          <ul
            ref={listRef}
            className="relative flex flex-col gap-1 lg:max-h-[32rem] lg:overflow-y-auto lg:pr-2"
            aria-label={tr("Қаланы таңдаңыз", "Выберите город", "Choose a city")}
          >
            {list.map((row) => {
              const active = row.city === chosen.city
              return (
                <li key={row.city}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => placeStore.set({ city: row.city })}
                    className={cn(
                      "grid min-h-11 w-full grid-cols-[7rem_minmax(0,1fr)_4.75rem] items-center gap-3 rounded-2xl px-3 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40",
                      active && "bg-secondary font-semibold hover:bg-secondary"
                    )}
                  >
                    <span className="truncate">{translate(row.city)}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-foreground/8" aria-hidden>
                      <span
                        className={cn("block h-full rounded-full transition-[width] duration-500", active ? "bg-primary" : "bg-chart-3")}
                        style={{ width: `${Math.max(4, (row.area / largest) * 100)}%` }}
                      />
                    </span>
                    <span className="text-right tabular-nums">{number(row.area, 1)} m²</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </>
  )
}
