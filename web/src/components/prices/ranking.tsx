import { SearchIcon, SearchXIcon, XIcon } from "lucide-react"
import { useMemo } from "react"
import { matchesCity, priceOf, pricesStore, validArea, type Market, type PriceSort } from "@/components/prices/state"
import { SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { PriceRow } from "@/lib/content"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

function PriceBar({ share, active }: { share: number; active: boolean }) {
  return (
    <span className="block h-2.5 w-full overflow-hidden rounded-full bg-foreground/8" aria-hidden>
      <span
        className={cn("block h-full rounded-full transition-[width] duration-500", active ? "bg-primary" : "bg-chart-3")}
        style={{ width: `${share * 100}%` }}
      />
    </span>
  )
}

/** Every city on one scale that starts at zero, so the length of a bar can be compared directly. */
export function PriceRanking({
  prices,
  market,
  city,
  onSelect,
  onCalculate,
}: {
  prices: PriceRow[]
  market: Market
  city: string
  onSelect: (city: string) => void
  onCalculate: (row: PriceRow) => void
}) {
  const { t, tr, lang, number, money, translate } = useI18n()
  const { area, query, sort } = pricesStore.use()
  const valid = validArea(area)
  const highest = Math.max(1, ...prices.map((row) => priceOf(row, market)))
  const rows = useMemo(() => {
    const found = prices.filter((row) => matchesCity(row.city, query))
    return found.sort((a, b) =>
      sort === "name"
        ? translate(a.city).localeCompare(translate(b.city), lang)
        : (priceOf(a, market) - priceOf(b, market)) * (sort === "asc" ? 1 : -1)
    )
  }, [prices, query, sort, market, lang, translate])
  const cost = (row: PriceRow) => (valid ? money(priceOf(row, market) * area) : "—")
  const costTitle = valid
    ? tr(`${number(area, 2)} m² пәтер`, `Квартира ${number(area, 2)} m²`, `${number(area, 2)} m² flat`)
    : t("apartmentPrice")
  const clear = () => pricesStore.set({ query: "" })

  return (
    <section>
      <SectionTitle
        title={tr("Қалаларды салыстыру", "Сравнение городов", "Compare cities")}
        description={
          market === "new"
            ? tr(
                "Жаңа тұрғын үйдің орташа бағасы. Жолақ неғұрлым ұзын болса, шаршы метр соғұрлым қымбат.",
                "Средняя цена нового жилья. Чем длиннее полоса, тем дороже квадратный метр.",
                "Average price of new homes. The longer the bar, the more a square metre costs."
              )
            : tr(
                "Қайталама тұрғын үйдің орташа бағасы. Жолақ неғұрлым ұзын болса, шаршы метр соғұрлым қымбат.",
                "Средняя цена вторичного жилья. Чем длиннее полоса, тем дороже квадратный метр.",
                "Average price of resale homes. The longer the bar, the more a square metre costs."
              )
        }
      />
      <div className="grid gap-4 pb-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
        <Field>
          <FieldLabel htmlFor="city-search">{t("searchCity")}</FieldLabel>
          <InputGroup className="h-12">
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              id="city-search"
              value={query}
              autoComplete="off"
              placeholder={tr("Мысалы, Ақтау", "Например, Актау", "For example, Aktau")}
              onChange={(event) => pricesStore.set({ query: event.target.value })}
            />
            {query ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-sm" aria-label={tr("Іздеуді тазалау", "Очистить поиск", "Clear search")} onClick={clear}>
                  <XIcon />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        </Field>
        <Field>
          <FieldLabel htmlFor="city-sort">{t("sort")}</FieldLabel>
          <Select value={sort} onValueChange={(next) => pricesStore.set({ sort: next as PriceSort })}>
            <SelectTrigger id="city-sort" className="h-12! w-full text-base">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="desc">{t("highFirst")}</SelectItem>
                <SelectItem value="asc">{t("lowFirst")}</SelectItem>
                <SelectItem value="name">{tr("Әліпби бойынша", "По алфавиту", "Alphabetical")}</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <p className="sr-only" role="status">
        {tr(`Көрсетілген қалалар: ${rows.length}`, `Показано городов: ${rows.length}`, `Cities shown: ${rows.length}`)}
      </p>

      {rows.length ? (
        <>
          <ul className="flex flex-col divide-y md:hidden">
            {rows.map((row) => (
              <li key={row.city} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4">
                <span className={cn("text-base font-medium", row.city === city && "font-semibold text-primary")}>
                  {translate(row.city)}
                </span>
                <span className="font-semibold tabular-nums">{money(priceOf(row, market))} / m²</span>
                <span className="col-span-2">
                  <PriceBar share={priceOf(row, market) / highest} active={row.city === city} />
                </span>
                <span className="text-sm text-muted-foreground">
                  {costTitle}
                  <span className="block font-medium text-foreground tabular-nums">{cost(row)}</span>
                </span>
                <Button variant="secondary" className="h-11 px-4" disabled={!valid} onClick={() => onCalculate(row)}>
                  {tr("Ипотека", "Ипотека", "Mortgage")}
                  <span className="sr-only">, {translate(row.city)}</span>
                </Button>
              </li>
            ))}
          </ul>
          <div className="max-md:hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>{t("city")}</TableHead>
                  <TableHead className="w-full">
                    <span className="sr-only">{tr("Салыстыру", "Сравнение", "Comparison")}</span>
                  </TableHead>
                  <TableHead className="text-right">{tr("1 m² бағасы", "Цена 1 m²", "Price of 1 m²")}</TableHead>
                  <TableHead className="text-right">{costTitle}</TableHead>
                  <TableHead>
                    <span className="sr-only">{t("calculateMortgage")}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const active = row.city === city
                  return (
                    // The whole row reacts to the mouse; the city button does the same for the keyboard.
                    <TableRow
                      key={row.city}
                      data-state={active ? "selected" : undefined}
                      className="cursor-pointer"
                      onClick={() => onSelect(row.city)}
                    >
                      <TableCell className="py-1.5">
                        <button
                          type="button"
                          aria-pressed={active}
                          className={cn(
                            "-mx-2 min-h-11 cursor-pointer rounded-xl px-2 text-left font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                            active && "font-semibold"
                          )}
                        >
                          {translate(row.city)}
                        </button>
                      </TableCell>
                      <TableCell className="py-1.5">
                        <PriceBar share={priceOf(row, market) / highest} active={active} />
                      </TableCell>
                      <TableCell className="py-1.5 text-right font-semibold tabular-nums">{money(priceOf(row, market))}</TableCell>
                      <TableCell className="py-1.5 text-right tabular-nums">{cost(row)}</TableCell>
                      <TableCell className="py-1.5">
                        <Button variant={active ? "default" : "ghost"} disabled={!valid} onClick={() => onCalculate(row)}>
                          {tr("Ипотека", "Ипотека", "Mortgage")}
                          <span className="sr-only">, {translate(row.city)}</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>{t("noResults")}</EmptyTitle>
            <EmptyDescription>
              {tr(
                "Қала атауын тексеріңіз. Қазақша, орысша және ағылшынша жазуға болады.",
                "Проверьте название. Можно писать на казахском, русском и английском.",
                "Check the name. Kazakh, Russian and English all work."
              )}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" className="h-11" onClick={clear}>
              {tr("Барлық қаланы көрсету", "Показать все города", "Show all cities")}
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </section>
  )
}
