import type { ReactNode } from "react"
import { Link } from "react-router"
import type { HubProject } from "@/components/hub/catalog"
import { PartnerNote } from "@/components/hub/partner-note"
import { LeadDialog } from "@/components/leads/lead-dialog"
import { useMapText } from "@/components/map/text"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { CompanyLogo } from "@/components/shared/company"
import { Flat3D } from "@/components/shared/flat-3d"
import { NumberField } from "@/components/shared/number-field"
import { Button } from "@/components/ui/button"
import { flatFor, isOwn } from "@/core/compare.js"
import { pageOf } from "@/core/hub.js"
import { createStore } from "@/lib/store"
import { cn } from "@/lib/utils"

type Flat = { key: string; project: HubProject; rooms: number; price: number; least: number; most: number }
type House = { project: HubProject; flats: Flat[] }
type Bought = {
  cheapest: Flat
  short: number
  best: (Flat & { perMetre: number; area: number; left: number }) | null
}
type Offer = { house: House; own: boolean; bought: Bought }

const LIMITS = { min: 10_000_000, max: 100_000_000, step: 500_000 }
/** The sum, the GBG home and the other home beside it stay while the visitor moves between pages. */
const budgetStore = createStore<{ money: number; last: number; own: string | null; other: string | null }>({
  money: 25_000_000,
  // The last finished sum: the flats stay on the page while another one is being typed.
  last: 25_000_000,
  own: null,
  other: null,
})

/** One home: the flat this money buys in it, drawn to scale, with furniture that can be moved. */
function Bought3D({ offer, fit, onEnough }: { offer: Offer; fit: number; onEnough: (money: number) => void }) {
  const text = useMapText()
  const { tr, money, number, compact } = text
  const { project, flats } = offer.house
  const { best, cheapest, short } = offer.bought
  const roomsOf = (rooms: number) => tr(`${rooms} бөлме`, `${rooms}-комнатная`, `${rooms} ${rooms === 1 ? "room" : "rooms"}`)
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl bg-card ring-1 ring-border">
      <div className="flex items-center gap-4 p-5">
        <CompanyLogo name={project.developer} />
        <div className="min-w-0">
          <h3 className="text-2xl leading-tight font-bold tracking-tight">{project.name}</h3>
          <p className="truncate text-muted-foreground">{offer.own ? "GBG" : project.developer}</p>
        </div>
      </div>
      {best ? (
        <>
          <Flat3D
            area={best.area}
            fit={fit}
            rooms={best.rooms}
            movable={project.id}
            className="rounded-none"
            canvasClassName="mt-20 h-80 sm:mt-14 sm:h-[30rem]"
            caption={
              <span className="flex flex-col text-foreground">
                <AnimatedNumber
                  className="text-5xl leading-none font-bold tracking-tight"
                  value={best.area}
                  format={(value) => `${number(value, 1)} m²`}
                />
                <span className="pt-1.5 text-lg">{roomsOf(best.rooms)}</span>
              </span>
            }
          />
          <dl className="flex flex-col divide-y px-5 pt-2">
            {(
              [
                [tr("1 m² шамамен", "1 m² примерно", "1 m² is about"), money(Math.round(best.perMetre / 1000) * 1000)],
                [
                  tr("Ақшадан артылады", "Останется", "Left over"),
                  best.left < 50_000 ? tr("артылмайды", "ничего", "nothing") : `${compact(best.left)} ₸`,
                ],
                [
                  tr("Дайын болады", "Срок сдачи", "Completion"),
                  project.status === "completed" ? text.statusShort("completed") : (text.completion(project) ?? "–"),
                ],
              ] as [string, ReactNode][]
            ).map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-start justify-center gap-4 bg-stage p-6 sm:p-9">
          <p className="text-3xl leading-tight font-bold tracking-tight text-balance">
            {tr(`Тағы ${compact(short)} ₸ керек`, `Не хватает ${compact(short)} ₸`, `${compact(short)} ₸ short`)}
          </p>
          <p className="max-w-sm text-lg text-muted-foreground">
            {tr(
              `Мұндағы ең арзан пәтер ${roomsOf(cheapest.rooms)}, ${number(cheapest.least, 1)} m², ${money(cheapest.price)}.`,
              `Самая недорогая квартира здесь: ${roomsOf(cheapest.rooms)}, ${number(cheapest.least, 1)} m², ${money(cheapest.price)}.`,
              `The least expensive flat here: ${roomsOf(cheapest.rooms)}, ${number(cheapest.least, 1)} m², ${money(cheapest.price)}.`
            )}
          </p>
          <Button
            variant="outline"
            className="h-11 bg-card"
            onClick={() => onEnough(Math.ceil(cheapest.price / LIMITS.step) * LIMITS.step)}
          >
            {tr("Осы соманы қою", "Поставить эту сумму", "Use this sum")}
          </Button>
        </div>
      )}
      <div className="mt-auto flex flex-wrap gap-3 p-5">
        {offer.own ? (
          <LeadDialog kind="flat" project={project.name} rooms={flats.map((flat) => flat.rooms)}>
            <Button className="h-11">{tr("Өтінім қалдыру", "Оставить заявку", "Leave a request")}</Button>
          </LeadDialog>
        ) : null}
        <Button asChild variant="outline" className="h-11">
          <Link to={pageOf(project)}>
            {tr("Кешенді көру", "Посмотреть ЖК", "See the development")}
            <span className="sr-only">: {project.name}</span>
          </Link>
        </Button>
      </div>
    </article>
  )
}

/** A sum of money in, real flats out: how many square metres and rooms it buys in every home of the comparison. */
export function BudgetFlats({ houses }: { houses: House[] }) {
  const text = useMapText()
  const { tr, number, compact } = text
  const { money, last: sum, own, other } = budgetStore.use()
  const valid = (value: number) => Number.isFinite(value) && value > 0
  const change = (next: number) => budgetStore.set(valid(next) ? { money: next, last: next } : { money: next })
  const offers = houses.flatMap((house): Offer[] => {
    const bought = flatFor(house.flats, sum) as Bought | null
    return bought ? [{ house, own: isOwn(house.flats[0].key), bought }] : []
  })
  const first = offers.find((offer) => offer.own && offer.house.project.id === own) ?? offers.find((offer) => offer.own)
  const second = offers.find((offer) => offer.house.project.id === other)
  const shown = [first, second].filter((offer) => offer !== undefined)
  const fit = Math.max(...shown.map(({ bought }) => bought.best?.area ?? 0))
  const widest = Math.max(1, ...offers.map(({ bought }) => bought.best?.area ?? 0))
  return (
    <section className="flex flex-col gap-6">
      <div className="grid items-end gap-x-12 gap-y-5 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl leading-tight sm:text-4xl">
            {tr("Ақшаңызға қандай пәтер шығады?", "Какую квартиру дадут ваши деньги?", "What flat does your money buy?")}
          </h2>
          <p className="max-w-xl text-lg text-muted-foreground">
            {tr(
              "Соманы жазыңыз. Әр үйден неше шаршы метр, неше бөлме шығатыны бірден көрінеді.",
              "Напишите сумму. Сразу видно, сколько метров и комнат выйдет в каждом доме.",
              "Enter a sum and see at once how many metres and rooms it buys in each home."
            )}
          </p>
        </div>
        <NumberField
          money
          label={tr("Пәтерге қанша ақшаңыз бар", "Сколько у вас на квартиру", "What you have for a flat")}
          unit="₸"
          value={money}
          onChange={change}
          slider={LIMITS}
          error={
            valid(money)
              ? undefined
              : tr("Соманы жазыңыз, мысалы 25,000,000.", "Введите сумму, например 25,000,000.", "Enter a sum, for example 25,000,000.")
          }
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {shown.map((offer) => (
          <Bought3D key={offer.own ? "own" : "other"} offer={offer} fit={fit} onEnough={change} />
        ))}
        {second ? null : (
          <div className="grid min-h-48 place-items-center rounded-xl border-2 border-dashed border-input p-8 text-center">
            <div className="flex max-w-xs flex-col gap-2">
              <p className="text-2xl font-bold tracking-tight">{tr("Қасына үй қойыңыз", "Поставьте дом рядом", "Put a home beside it")}</p>
              <p className="text-lg text-muted-foreground">
                {tr(
                  "Төмендегі тізімнен басқа компанияның үйін басыңыз.",
                  "Нажмите в списке ниже на дом другой компании.",
                  "Press another company’s home in the list below."
                )}
              </p>
            </div>
          </div>
        )}
      </div>
      <p className="text-muted-foreground">
        {tr(
          "Жиһазды ұстап, басқа жерге жылжытыңыз. Бос жерінен ұстасаңыз, пәтер айналады. Бір шаршы плитка 1 m².",
          "Возьмите мебель и переставьте. Если потянуть за пустое место, квартира повернётся. Одна плитка равна 1 m².",
          "Take a piece of furniture and move it. Drag an empty spot to turn the flat. One floor tile is 1 m²."
        )}
      </p>
      <div>
        <h3 className="border-b-2 border-foreground pb-3 text-lg font-bold">
          {tr(
            `${compact(sum)} ₸ әр үйден не береді`,
            `Что дают ${compact(sum)} ₸ в каждом доме`,
            `What ${compact(sum)} ₸ buys in each home`
          )}
        </h3>
        <ul>
          {offers.map((offer) => {
            const { project } = offer.house
            const { best, short } = offer.bought
            const on = offer === first || offer === second
            return (
              <li key={project.id} className="border-b">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => budgetStore.set(offer.own ? { own: project.id } : { other: offer === second ? null : project.id })}
                  className={cn(
                    "grid min-h-16 w-full grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring sm:px-3 md:grid-cols-[5rem_minmax(0,13rem)_minmax(0,1fr)_12rem]",
                    on ? "bg-secondary" : "hover:bg-muted"
                  )}
                >
                  <span className="grid place-items-center">
                    <CompanyLogo name={project.developer} size="sm" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-lg leading-snug font-semibold">{project.name}</span>
                    <span className="truncate text-sm text-muted-foreground">{offer.own ? "GBG" : project.developer}</span>
                  </span>
                  <span className="h-2.5 overflow-hidden rounded-sm bg-track/50 max-md:hidden" aria-hidden>
                    <span
                      className="block h-full rounded-sm bg-chart-1 transition-[width] duration-300"
                      style={{ width: `${((best?.area ?? 0) / widest) * 100}%` }}
                    />
                  </span>
                  <span className="pr-1 text-right tabular-nums">
                    {best ? (
                      <>
                        <span className="text-lg font-bold">{number(best.area, 1)} m²</span>
                        <span className="block text-sm text-muted-foreground">
                          {tr(`${best.rooms} бөлме`, `${best.rooms}-комнатная`, `${best.rooms} ${best.rooms === 1 ? "room" : "rooms"}`)}
                        </span>
                      </>
                    ) : (
                      <span className="block text-sm text-muted-foreground max-sm:max-w-24">
                        {tr(`тағы ${compact(short)} ₸ керек`, `не хватает ${compact(short)} ₸`, `${compact(short)} ₸ short`)}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="flex max-w-3xl flex-col gap-2 text-sm text-muted-foreground">
        <PartnerNote />
        <p>
          {tr(
            "Есеп шамамен: әр үйдің жарияланған ең төмен бағасымен саналды. Бөлмелердің орналасуы мен жиһаз мысал ретінде салынған, нақты жоспарды компаниядан сұраңыз.",
            "Расчёт примерный: по самой низкой опубликованной цене в каждом доме. Расположение комнат и мебель показаны для примера, точную планировку спросите у компании.",
            "An estimate by the lowest published price in each home. The layout and furniture are an example; ask the company for the real plan."
          )}
        </p>
      </div>
    </section>
  )
}
