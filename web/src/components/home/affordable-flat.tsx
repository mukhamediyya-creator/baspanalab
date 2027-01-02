import { Link, useNavigate } from "react-router"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { Flat3D } from "@/components/shared/flat-3d"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { mortgageStore, PAYMENT_LIMITS, paymentStore, placeStore, priceForPayment, usableTerms } from "@/lib/calc"
import { useContent } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

/** One slider answers the question people come with: what flat does my monthly payment buy? */
export function AffordableFlat() {
  const { tr, money, number, compact, translate, years } = useI18n()
  const navigate = useNavigate()
  const { monthly } = paymentStore.use()
  const { city, market } = placeStore.use()
  const terms = usableTerms(mortgageStore.use())
  const { data, failed } = useContent()

  const { down, rate, years: term } = terms
  const row = data?.prices.find((item) => item.city === city) ?? data?.prices[0]
  const perMetre = row ? (market === "new" ? row.new_price : row.resale_price) : NaN
  const priceFor = (payment: number) => priceForPayment(payment, terms)
  const price = priceFor(monthly)
  const area = price / perMetre

  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[1fr_auto] lg:gap-y-8">
      <div className="flex flex-col gap-4 lg:self-end">
        <h2 className="text-3xl leading-[1.08] sm:text-5xl">
          {tr(
            "Төлеміңізге қалаңызда қанша метр келеді?",
            "Сколько метров даёт ваш платёж в вашем городе?",
            "How much space does your payment buy in your city?"
          )}
        </h2>
        <p className="max-w-lg text-lg text-muted-foreground">
          {tr(
            "Қаланы таңдап, төлемді жылжытыңыз. Пәтер көз алдыңызда өседі не кішірейеді.",
            "Выберите город и подвигайте платёж. Квартира вырастет или уменьшится у вас на глазах.",
            "Choose a city and move the payment. The flat grows or shrinks as you watch."
          )}
        </p>
      </div>

      <div className="flex flex-col gap-5 max-lg:order-3 lg:pb-6">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span id="monthly-label" className="font-medium">
              {tr("Айлық төлем", "Платёж в месяц", "Monthly payment")}
            </span>
            <span className="text-3xl font-bold tracking-tight tabular-nums">{money(monthly)}</span>
          </div>
          <Slider
            className="py-3"
            aria-labelledby="monthly-label"
            {...PAYMENT_LIMITS}
            value={[monthly]}
            onValueChange={([next]) => paymentStore.set({ monthly: next })}
          />
        </div>
        <Field>
          <FieldLabel htmlFor="home-city">{tr("Қала", "Город", "City")}</FieldLabel>
          <Select value={row?.city ?? city} onValueChange={(next) => placeStore.set({ city: next })} disabled={!data}>
            <SelectTrigger id="home-city" className="h-12! w-full text-base">
              <SelectValue placeholder={translate(city)} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {(data?.prices ?? []).map((item) => (
                  <SelectItem key={item.city} value={item.city}>
                    {translate(item.city)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <div className="flex flex-wrap gap-3">
          <Button
            size="lg"
            className="h-12 px-6 text-base"
            onClick={() => {
              mortgageStore.set({
                price: Math.round(price / 100_000) * 100_000,
                down,
                rate,
                years: term,
              })
              void navigate("/budget")
            }}
          >
            {tr("Толық есебін көру", "Посмотреть полный расчёт", "See the full calculation")}
          </Button>
          <Button asChild variant="link" size="lg" className="h-12 px-2 text-base">
            <Link to="/prices">{tr("20 қаланың бағасы", "Цены в 20 городах", "Prices in 20 cities")}</Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {tr(
            `Есеп шарты: жылына ${number(rate, 2)}%, ${years(term)}, ${number(down, 1)}% жарна. Толық есепте өзгерте аласыз.`,
            `Условия расчёта: ${number(rate, 2)}% годовых, ${years(term)}, взнос ${number(down, 1)}%. Их можно изменить в полном расчёте.`,
            `Assumes ${number(rate, 2)}% a year, ${years(term)} and a ${number(down, 1)}% deposit. You can change this in the full calculation.`
          )}
        </p>
      </div>

      {row ? (
        <Flat3D
          area={area}
          fit={Math.max(area, Math.min(priceFor(PAYMENT_LIMITS.max) / perMetre, 140))}
          className="rounded-xl max-lg:order-2 lg:col-start-2 lg:row-span-2 lg:row-start-1"
          canvasClassName="mt-20 h-64 sm:mt-0 sm:h-[28rem] lg:h-full lg:min-h-[36rem]"
          caption={
            <span className="flex flex-col text-foreground">
              <span className="font-medium">{translate(row.city)}</span>
              <AnimatedNumber
                className="text-5xl leading-none font-bold tracking-tight sm:text-7xl"
                value={area}
                format={(value) => `${number(value, value < 100 ? 1 : 0)} m²`}
              />
              <span className="pt-2 text-muted-foreground">
                {tr("бағасы шамамен", "примерно за", "for about")}{" "}
                <AnimatedNumber value={price} format={(value) => `${compact(value)} ₸`} />
              </span>
            </span>
          }
        />
      ) : failed ? (
        <div className="grid min-h-72 place-items-center rounded-xl bg-stage p-8 text-center text-muted-foreground max-lg:order-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {tr(
            "Қала бағалары жүктелмеді. Бетті қайта жүктеңіз.",
            "Цены по городам не загрузились. Перезагрузите страницу.",
            "City prices did not load. Reload the page."
          )}
        </div>
      ) : (
        <Skeleton className="min-h-80 rounded-xl max-lg:order-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-h-[36rem]" />
      )}
    </div>
  )
}
