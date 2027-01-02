import type { ReactNode } from "react"
import { Link } from "react-router"
import { coverOf } from "@/components/gbg/renders"
import type { HubProject } from "@/components/hub/catalog"
import { useOwnHomes } from "@/components/home/own-homes"
import { useMapText } from "@/components/map/text"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { pageOf } from "@/core/hub.js"
import { SITE_FACTS } from "@/core/site-facts.js"
import { useI18n } from "@/lib/i18n"

/** The comparison table in small, on the two GBG homes on sale in Astana. */
function CompareExample({ homes }: { homes: HubProject[] }) {
  const text = useMapText()
  const { tr, number, money } = text
  const rows: [string, (home: HubProject) => ReactNode][] = [
    [
      tr("1 бөлмелі пәтер", "1-комнатная", "1-room flat"),
      (home) => <span className="text-lg font-bold sm:text-xl">{money(home.units[0][1]!)}</span>,
    ],
    [tr("Ауданы", "Площадь", "Area"), (home) => `${number(home.units[0][2]!, 1)} – ${number(home.units[0][3]!, 1)} m²`],
    [tr("Дайын болады", "Срок сдачи", "Completion"), (home) => text.completion(home)],
    [tr("Қай ауданда", "Район", "District"), (home) => text.district(home.district)],
    [tr("Класы", "Класс", "Class"), (home) => text.housingClass(home)],
  ]
  return (
    <table className="w-full table-fixed text-left">
      <caption className="sr-only">{tr("Мысал: GBG-дің екі үйі", "Пример: два дома GBG", "Example: two GBG homes")}</caption>
      <thead>
        <tr>
          {homes.map((home) => {
            const cover = coverOf(pageOf(home).replace("/gbg/", ""))
            return (
              <th key={home.id} scope="col" className="p-0 align-top">
                {cover ? (
                  <img src={cover.small} alt="" width="800" height="500" loading="lazy" className="aspect-[16/11] w-full object-cover" />
                ) : null}
                <Link
                  to={pageOf(home)}
                  className="block px-4 pt-4 pb-3 text-xl font-bold tracking-tight outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:px-6 sm:text-2xl"
                >
                  {home.name}
                </Link>
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label} className="border-t">
            {homes.map((home) => (
              <td key={home.id} className="px-4 py-2.5 align-baseline font-semibold tabular-nums sm:px-6">
                <span className="block text-sm font-normal text-muted-foreground">{label}</span>
                {value(home)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** From the question to the request: what a visitor does here, in order, and the two homes it usually ends with. */
export function Path() {
  const { tr } = useI18n()
  const { homes, failed } = useOwnHomes()
  const steps = [
    [
      "/budget",
      tr("Төлеміңізді жазасыз", "Пишете свой платёж", "Enter your payment"),
      tr(
        "Айына қанша төлей алатыныңызды қойсаңыз, қандай бағаға жететіні бірден шығады.",
        "Укажите, сколько готовы платить в месяц, и сразу увидите, на какую цену хватит.",
        "Say what you can pay a month and see at once what price it covers."
      ),
    ],
    [
      "/matcher",
      tr("Ипотеканы таңдайсыз", "Выбираете ипотеку", "Choose the mortgage"),
      tr(
        "Табысыңыз бен отбасыңызға қай бағдарлама келетінін және неге екенін оқисыз.",
        "Читаете, какая программа подходит под ваш доход и семью и почему.",
        "Read which programme fits your income and family, and why."
      ),
    ],
    [
      "/compare",
      tr("Үйлерді салыстырасыз", "Сравниваете дома", "Compare the homes"),
      tr(
        `${SITE_FACTS.compared} компанияның пәтерлерін қатар қойып, бағасын, ауданын және мерзімін көресіз.`,
        `Ставите рядом квартиры ${SITE_FACTS.compared} компаний: цена, площадь и срок сдачи.`,
        `Put flats of ${SITE_FACTS.compared} companies side by side: price, area and completion.`
      ),
    ],
    [
      "/gbg",
      tr("Өтінім қалдырасыз", "Оставляете заявку", "Leave a request"),
      tr(
        "GBG үйі ұнаса, нөміріңізді қалдырасыз. Келісіміңізбен ғана GBG-ге береміз.",
        "Понравился дом GBG, оставьте номер. Передадим его в GBG только с вашего согласия.",
        "If you like a GBG home, leave your number. We pass it to GBG only with your consent."
      ),
    ],
  ]
  return (
    <section className="rounded-3xl bg-stage px-4 py-12 sm:rounded-4xl sm:px-8 sm:py-16 lg:px-12 lg:py-20">
      <h2 className="mx-auto max-w-3xl pb-10 text-center text-3xl leading-[1.08] sm:text-5xl lg:pb-14">
        {tr("Сұрақтан пәтерге дейін төрт қадам", "Четыре шага от вопроса до квартиры", "Four steps from the question to the flat")}
      </h2>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] lg:gap-5">
        <ol className="grid gap-4 sm:grid-cols-2 lg:gap-5">
          {steps.map(([to, title, text], index) => (
            <li key={to}>
              <Link
                to={to}
                className="group flex h-full flex-col gap-3 rounded-2xl bg-card p-6 shadow-lift outline-none hover:bg-field focus-visible:ring-3 focus-visible:ring-ring"
              >
                <span className="text-5xl leading-none font-bold tracking-tight text-primary tabular-nums lg:pb-5">{index + 1}</span>
                <span className="text-xl leading-tight font-bold tracking-tight group-hover:text-primary">{title}</span>
                <span className="text-muted-foreground">{text}</span>
              </Link>
            </li>
          ))}
        </ol>
        <div className="flex flex-col overflow-hidden rounded-2xl bg-card shadow-lift">
          {homes.length ? <CompareExample homes={homes} /> : failed ? null : <Skeleton className="min-h-112 flex-1" />}
          <div className="mt-auto border-t p-4 sm:px-6">
            <Button asChild variant="outline" size="lg" className="h-12 w-full text-base">
              <Link to="/compare">{tr("Басқа үйлермен салыстыру", "Сравнить с другими домами", "Compare with other homes")}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
