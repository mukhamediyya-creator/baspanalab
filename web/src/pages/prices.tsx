import { useMemo } from "react"
import { useNavigate } from "react-router"
import { LoadError } from "@/components/shared/load-error"
import { CityAnswer } from "@/components/prices/city-answer"
import { PriceSource } from "@/components/prices/price-source"
import { PriceRanking } from "@/components/prices/ranking"
import { AREA_BOUNDS, priceOf, pricesStore, validArea } from "@/components/prices/state"
import { NumberField } from "@/components/shared/number-field"
import { Page, PageHeader } from "@/components/shared/page"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { mortgageStore, placeStore } from "@/lib/calc"
import { useContent, type PriceRow } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

export default function Prices() {
  const { t, tr, lang, number, month, translate } = useI18n()
  const navigate = useNavigate()
  const { data, failed, retry } = useContent()
  const { city, market } = placeStore.use()
  const { area } = pricesStore.use()
  const prices = data?.prices
  const cities = useMemo(
    () => [...(prices ?? [])].sort((a, b) => translate(a.city).localeCompare(translate(b.city), lang)),
    [prices, lang, translate]
  )
  const chosen = prices?.find((row) => row.city === city) ?? prices?.[0]
  const place = chosen && prices ? prices.filter((row) => priceOf(row, market) > priceOf(chosen, market)).length + 1 : 0

  const calculate = (row: PriceRow) => {
    if (!validArea(area)) return
    placeStore.set({ city: row.city })
    mortgageStore.set({ price: Math.round(priceOf(row, market) * area) })
    void navigate("/budget")
  }

  return (
    <Page>
      <PageHeader
        title={tr(
          "Қалаңызда шаршы метр қанша тұрады",
          "Сколько стоит квадратный метр в вашем городе",
          "What a square metre costs in your city"
        )}
        tab={tr("Қала бағалары", "Цены по городам", "City prices")}
        description={
          data
            ? // The Russian month ends with "г.", so it never closes a sentence here.
              tr(
                `20 қаланың ${month(data.pricesPeriod)} айындағы орташа бағалары. Қала мен ауданды таңдаңыз, пәтердің шамамен құнын есептейміз.`,
                `Средние цены за ${month(data.pricesPeriod)} в 20 городах. Выберите город и площадь, и мы посчитаем примерную стоимость квартиры.`,
                `Average prices for ${month(data.pricesPeriod)} in 20 cities. Choose a city and an area and we estimate what a flat costs.`
              )
            : t("pricesIntro")
        }
      />
      {!data || !chosen ? (
        failed ? (
          <LoadError onRetry={() => void retry()} />
        ) : (
          <div
            className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[26rem_minmax(0,1fr)]"
            role="status"
            aria-label={t("loading")}
          >
            <Skeleton className="h-96 rounded-4xl" />
            <Skeleton className="h-[40rem] rounded-4xl" />
          </div>
        )
      ) : (
        <>
          <div className="grid items-start gap-x-10 gap-y-12 lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[26rem_minmax(0,1fr)]">
            {/* Sticky only where the whole column fits, otherwise its button would stay out of reach. */}
            <div className="flex flex-col gap-6 lg:[@media(min-height:54rem)]:sticky lg:[@media(min-height:54rem)]:top-24">
              <Card role="group" aria-label={tr("Сіздің пәтеріңіз", "Ваша квартира", "Your flat")}>
                <CardContent>
                  <FieldGroup className="gap-5">
                    <Field>
                      <FieldLabel htmlFor="price-city">{t("city")}</FieldLabel>
                      <Select value={chosen.city} onValueChange={(next) => placeStore.set({ city: next })}>
                        <SelectTrigger id="price-city" className="h-12! w-full text-base">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {cities.map((row) => (
                              <SelectItem key={row.city} value={row.city}>
                                {translate(row.city)}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field>
                      <FieldTitle id="price-market" className="leading-snug">
                        {tr("Нарық", "Рынок", "Market")}
                      </FieldTitle>
                      <ToggleGroup
                        type="single"
                        variant="outline"
                        value={market}
                        onValueChange={(next) => next && placeStore.set({ market: next as "new" | "resale" })}
                        aria-labelledby="price-market"
                      >
                        <ToggleGroupItem value="new" className="h-11 flex-1">
                          {tr("Жаңа үй", "Новостройки", "New builds")}
                        </ToggleGroupItem>
                        <ToggleGroupItem value="resale" className="h-11 flex-1">
                          {tr("Қайталама", "Вторичка", "Resale")}
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </Field>
                    <NumberField
                      label={t("area")}
                      value={area}
                      onChange={(next) => pricesStore.set({ area: next })}
                      unit="m²"
                      slider={{ min: 20, max: 150, step: 1 }}
                      error={
                        validArea(area)
                          ? undefined
                          : tr(
                              `${number(AREA_BOUNDS[0])} мен ${number(AREA_BOUNDS[1])} m² аралығында жазыңыз`,
                              `Введите от ${number(AREA_BOUNDS[0])} до ${number(AREA_BOUNDS[1])} m²`,
                              `Enter ${number(AREA_BOUNDS[0])} to ${number(AREA_BOUNDS[1])} m²`
                            )
                      }
                    />
                  </FieldGroup>
                </CardContent>
              </Card>
              <CityAnswer
                row={chosen}
                market={market}
                area={area}
                place={place}
                total={data.prices.length}
                onCalculate={() => calculate(chosen)}
              />
            </div>
            <PriceRanking
              prices={data.prices}
              market={market}
              city={chosen.city}
              onSelect={(next) => placeStore.set({ city: next })}
              onCalculate={calculate}
            />
          </div>
          <PriceSource data={data} />
        </>
      )}
    </Page>
  )
}
