import { Calculator } from "@/components/gbg/loan/calculator"
import { PROGRAMMES, type City, type Flat } from "@/components/gbg/loan/programmes"
import { Rates } from "@/components/gbg/loan/rates"
import { useHub } from "@/components/hub/catalog"
import { SectionTitle } from "@/components/shared/page"
import { pageOf } from "@/core/hub.js"
import { useI18n } from "@/lib/i18n"

/** The mortgage calculator of a development, with the programmes GBG sells it on. */
export function Monthly({
  slug,
  name,
  city,
  programIds,
  plans,
}: {
  slug: string
  name: string
  city: City
  programIds: string[]
  plans: { rooms: number; price: number | null }[]
}) {
  const { tr } = useI18n()
  const { data } = useHub()
  const units = data?.projects.find((project) => pageOf(project) === `/gbg/${slug}`)?.units ?? []
  const flats: Flat[] = units.flatMap(([rooms, , least, most]) => {
    const prices = plans.flatMap((plan) => (plan.rooms === rooms && plan.price ? [plan.price] : []))
    return least && prices.length ? [{ rooms, least, most: most ?? least, perMetre: Math.min(...prices) }] : []
  })
  const kinds = PROGRAMMES.filter((item) => programIds.includes(item.program))
  if (!kinds.length) return null
  return (
    <section className="flex flex-col gap-8 pt-16">
      <SectionTitle title={tr("Ипотека калькуляторы", "Ипотечный калькулятор", "Mortgage calculator")} />
      <Calculator name={name} city={city} kinds={kinds} flats={flats} />
      <Rates programIds={programIds} city={city} titled />
      <p className="max-w-3xl text-sm text-muted-foreground">
        {tr(
          "Есеп Отбасы банктің кестелері мен мысалдарымен жасалған (hcsbk.kz, 31.12.2026) және шамамен берілген. Пәтер бағасы GBG жариялаған ең төмен м² бағасымен есептелді. Банк табысыңызды да тексереді, «Наурыз» балл бойынша іріктеумен беріледі, соңғы шешімді банк қабылдайды.",
          "Расчёт сделан по таблицам и примерам Отбасы банка (hcsbk.kz, 31.12.2026) и является примерным. Цена квартиры посчитана по самой низкой опубликованной цене за м² у GBG. Банк проверит и ваш доход, «Наурыз» выдают по отбору на баллы, окончательное решение принимает банк.",
          "The estimate follows Otbasy Bank’s tables and examples (hcsbk.kz, 31 Dec 2026). Flat prices use GBG’s lowest published price per m². The bank also checks your income, Nauryz is granted by a points selection, and the final decision is the bank’s."
        )}
      </p>
    </section>
  )
}
