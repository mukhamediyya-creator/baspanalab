import { useState } from "react"
import { useParams } from "react-router"
import { DemoViewers } from "@/components/company/demo-viewers"
import { CONTACTS } from "@/components/company/contacts"
import { ContactDock, useChat, WHATSAPP_COLOURS, WhatsAppIcon } from "@/components/company/whatsapp"
import { gbgProjects } from "@/components/gbg/data"
import { CityLink, CitySection } from "@/components/gbg/city-slot"
import { Construction } from "@/components/gbg/construction"
import { Monthly } from "@/components/gbg/monthly"
import { Nearby } from "@/components/gbg/nearby"
import { coverOf, Renders } from "@/components/gbg/renders"
import { LeadDialog } from "@/components/leads/lead-dialog"
import { Page, PageHeader, SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { gbgDetails } from "@/core/gbg-details.js"
import { useI18n } from "@/lib/i18n"
import NotFound from "@/pages/not-found"

type Text = [kk: string, ru: string, en: string]
type Plan = { rooms: number; image: string; price: number | null }
type Detail = { name: string; plans: Plan[] }

/** What the gbg.kz page of each development states, retold briefly. */
const ABOUT: Record<string, { lead: Text; facts: [Text, Text][]; source?: Text }> = {
  ozat: {
    lead: [
      "Астананың сол жағалауындағы 5 қабатты кешен. Аулада балалар алаңы, мини-футбол алаңы және воркаут аймағы бар.",
      "Пятиэтажный комплекс на левом берегу Астаны. Во дворе детская площадка, мини-футбольное поле и воркаут-зона.",
      "A five-storey development on the left bank of Astana with a playground, mini football pitch and workout area.",
    ],
    facts: [
      [
        ["Пәтер саны", "Квартир", "Flats"],
        ["204", "204", "204"],
      ],
      [
        ["Төбе биіктігі", "Высота потолков", "Ceiling height"],
        ["2,7 m", "2,7 м", "2.7 m"],
      ],
      [
        ["Әрлеу", "Отделка", "Finish"],
        ["Қара әрлеу", "Черновая", "Rough"],
      ],
      [
        ["Қаңқасы", "Каркас", "Frame"],
        ["Монолитті темірбетон", "Монолитный железобетон", "Monolithic concrete"],
      ],
      [
        ["Қасбеті", "Фасад", "Facade"],
        ["Фиброцемент панельдері", "Фиброцементные панели", "Fibre cement panels"],
      ],
      [
        ["Қауіпсіздік", "Безопасность", "Security"],
        ["Тәулік бойы бейнебақылау", "Видеонаблюдение 24/7", "24/7 video surveillance"],
      ],
    ],
  },
  kokjiek: {
    lead: [
      "Сарайшық ауданындағы комфорт класты кешен. Маңында LRT станциясы, Binom мектебі және Нұрлы Жол вокзалы бар.",
      "Комплекс комфорт-класса в районе Сарайшык. Рядом станция LRT, школа Binom и вокзал Нурлы Жол.",
      "A comfort-class development in Saraishyk, near an LRT station, Binom school and Nurly Zhol station.",
    ],
    facts: [
      [
        ["Төбе биіктігі", "Высота потолков", "Ceiling height"],
        ["3 m", "3 м", "3 m"],
      ],
      [
        ["Терезелер", "Окна", "Windows"],
        ["Үлкейтілген", "Увеличенные", "Enlarged"],
      ],
      [
        ["Әрлеу", "Отделка", "Finish"],
        ["Қара әрлеу", "Черновая", "Rough"],
      ],
      [
        ["Қаңқасы", "Каркас", "Frame"],
        ["Монолитті темірбетон", "Монолитный железобетон", "Monolithic concrete"],
      ],
      [
        ["Аула", "Двор", "Courtyard"],
        ["Көліксіз жабық аула", "Закрытый двор без машин", "Closed, car-free"],
      ],
      [
        ["Кіру", "Доступ", "Access"],
        ["Face ID домофоны", "Домофон с Face ID", "Face ID intercom"],
      ],
    ],
  },
  murager: {
    lead: [
      "GBG-дің Алматыдағы кешені. Алатау ауданында бес қабатты үйлер салынып жатыр, ішінде коммерциялық орындар болады.",
      "Комплекс GBG в Алматы. В Алатауском районе строятся пятиэтажные дома со встроенными коммерческими помещениями.",
      "A GBG development in Almaty: five-storey buildings with commercial premises, under construction in the Alatau district.",
    ],
    facts: [
      [
        ["Тапсырыс беруші", "Заказчик", "Client"],
        ["«Amanat Group Company» ЖШС", "ТОО «Amanat Group Company»", "Amanat Group Company LLP"],
      ],
      [
        ["Бас жобалаушы", "Генеральный проектировщик", "General designer"],
        ["«ASPN Project» ЖШС", "ТОО «ASPN Project»", "ASPN Project LLP"],
      ],
      [
        ["Құрылыстың басталуы", "Начало строительства", "Construction started"],
        ["2026 ж. II тоқсан", "II квартал 2026", "Q2 2026"],
      ],
      [
        ["Құрылыстың аяқталуы", "Окончание строительства", "Construction ends"],
        ["2027 ж. IV тоқсан", "IV квартал 2027", "Q4 2027"],
      ],
    ],
    source: [
      "Мәліметтер мен суреттер GBG берген жоба паспортынан 2.1.2027 алынған. Бағаны, пәтер жоспарларын және сатып алу шарттарын GBG-ден сұраңыз.",
      "Сведения и изображения взяты из паспорта проекта, который передал GBG, 2.1.2027. Цену, планировки и условия покупки уточняйте у GBG.",
      "Details and pictures come from the project passport GBG provided, 2 Jan 2027. Ask GBG for prices, layouts and purchase terms.",
    ],
  },
  "shyrai-residence": {
    lead: [
      "Shymkent City паркінің жанындағы бизнес класты 9 қабатты кешен.",
      "Девятиэтажный комплекс бизнес-класса рядом с парком Shymkent City.",
      "A nine-storey business-class development next to Shymkent City park.",
    ],
    facts: [
      [
        ["Төбе биіктігі", "Высота потолков", "Ceiling height"],
        ["3 m", "3 м", "3 m"],
      ],
      [
        ["Терезелер", "Окна", "Windows"],
        ["Үлкейтілген", "Увеличенные", "Enlarged"],
      ],
      [
        ["Әрлеу", "Отделка", "Finish"],
        ["Қара әрлеу", "Черновая", "Rough"],
      ],
      [
        ["Қаңқасы", "Каркас", "Frame"],
        ["Монолитті темірбетон", "Монолитный железобетон", "Monolithic concrete"],
      ],
      [
        ["Аула", "Двор", "Courtyard"],
        ["Көліксіз жабық аула", "Закрытый двор без автомобилей", "Closed, car-free"],
      ],
      [
        ["Демалыс", "Отдых", "Leisure"],
        ["Той Room, BBQ аймағы", "Той Room, BBQ-зона", "Toi Room, BBQ area"],
      ],
    ],
  },
}
const DETAILS = gbgDetails as Record<string, Detail>

export default function GbgProject() {
  const { slug = "" } = useParams()
  const { tr } = useI18n()
  const chatAbout = useChat()
  const [rooms, setRooms] = useState("")
  const [showAll, setShowAll] = useState(false)
  const detail = DETAILS[slug]
  const about = ABOUT[slug]
  const project = detail && gbgProjects(tr).find((item) => item.name === detail.name)
  if (!detail || !about || !project) return <NotFound />

  const cover = coverOf(slug)
  const counts = [...new Set(detail.plans.map((plan) => plan.rooms))]
  const picked = rooms || String(counts[0])
  const chat = chatAbout(CONTACTS.GBG.whatsapp, detail.name)
  const perMetre = (price: number) => `${price.toLocaleString("en-US")} ₸/m²`
  const priceOf = (count: number) => {
    const prices = detail.plans.flatMap((plan) => (plan.rooms === count && plan.price ? [plan.price] : []))
    return prices.length ? perMetre(Math.min(...prices)) : tr("Бағаны сұраңыз", "Цена по запросу", "Ask for the price")
  }
  const prices = detail.plans.flatMap((plan) => (plan.price ? [plan.price] : []))
  const from = prices.length
    ? tr(`${perMetre(Math.min(...prices))} бастап`, `от ${perMetre(Math.min(...prices))}`, `from ${perMetre(Math.min(...prices))}`)
    : tr("Бағасын GBG-ден сұраңыз", "Цену уточняйте у GBG", "Ask GBG for the price")
  const roomsLabel = (count: number) => tr(`${count} бөлмелі`, `${count}-комнатные`, `${count}-room`)
  const shownPlans = detail.plans.filter((plan) => String(plan.rooms) === picked)
  const book = (
    <>
      <LeadDialog kind="flat" project={detail.name} rooms={counts.length ? counts : undefined}>
        <Button size="lg" className="h-12 text-base">
          {tr("Өтінім қалдыру", "Оставить заявку", "Leave a request")}
        </Button>
      </LeadDialog>
      <Button asChild size="lg" className={`h-12 text-base ${WHATSAPP_COLOURS}`}>
        <a href={chat} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon className="size-5" />
          {tr("WhatsApp-та жазу", "Написать в WhatsApp", "Message on WhatsApp")}
        </a>
      </Button>
    </>
  )

  return (
    <Page>
      <PageHeader
        back={{ to: "/gbg", label: tr("Барлық кешендер", "Все комплексы", "All developments") }}
        title={detail.name}
        tab={detail.name}
        description={`${project.cityName}, ${project.address}`}
      />

      <div className="grid overflow-hidden rounded-xl bg-card ring-1 ring-border lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]">
        <img
          src={cover?.large ?? project.image}
          srcSet={cover ? `${cover.small} 800w, ${cover.large} 1600w` : undefined}
          sizes="(min-width: 1024px) 800px, 100vw"
          alt={detail.name}
          fetchPriority="high"
          className="aspect-[16/11] size-full bg-stage object-cover"
        />
        {/* Price and the next step stand beside the picture, so they are on the first screen. */}
        <div className="flex flex-col gap-6 p-6 sm:p-9">
          <div className="flex flex-col gap-1">
            <p className="font-semibold text-primary">
              {[tr("Қазір сатылымда", "Сейчас в продаже", "On sale now"), project.kind].filter(Boolean).join(", ")}
            </p>
            <p className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{from}</p>
            <DemoViewers />
          </div>
          <p className="text-lg">{tr(...about.lead)}</p>
          <dl className="flex flex-col divide-y border-y">
            {project.rows
              .filter((row) => row.id !== "price")
              .map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="text-right font-semibold tabular-nums">{row.value}</dd>
                </div>
              ))}
          </dl>
          {project.tags?.length ? <p className="text-muted-foreground">{project.tags.join(", ")}</p> : null}
          <div className="mt-auto flex flex-wrap gap-3">
            {book}
            <CityLink slug={slug} />
          </div>
        </div>
      </div>

      {detail.plans.length ? (
        <section className="flex flex-col gap-5 pt-20">
          <SectionTitle title={tr("Пәтер жоспарлары мен бағасы", "Планировки и цены", "Layouts and prices")} />
          <ToggleGroup
            type="single"
            variant="outline"
            size="lg"
            spacing={1}
            value={picked}
            onValueChange={(next) => {
              if (!next) return
              setRooms(next)
              setShowAll(false)
            }}
            className="flex-wrap"
            aria-label={tr("Бөлме саны", "Количество комнат", "Number of rooms")}
          >
            {counts.map((count) => (
              <ToggleGroupItem key={count} value={String(count)} className="h-11">
                {roomsLabel(count)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-3xl font-bold tracking-tight tabular-nums">{priceOf(Number(picked))}</p>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-6">
            {(showAll ? shownPlans : shownPlans.slice(0, 6)).map((plan) => (
              <li key={plan.image} className="flex flex-col gap-2">
                <a
                  href={plan.image}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden rounded-xl bg-white p-2 ring-1 ring-border outline-none hover:ring-primary focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <img
                    src={plan.image}
                    alt={`${detail.name}, ${roomsLabel(plan.rooms)}`}
                    loading="lazy"
                    className="aspect-square w-full object-contain"
                  />
                </a>
                {plan.price && perMetre(plan.price) !== priceOf(plan.rooms) ? (
                  <span className="font-semibold tabular-nums">{perMetre(plan.price)}</span>
                ) : null}
              </li>
            ))}
          </ul>
          {!showAll && shownPlans.length > 6 ? (
            <Button variant="outline" className="h-11 self-start" onClick={() => setShowAll(true)}>
              {tr("Барлық жоспарды көрсету", "Показать все планировки", "Show all layouts")} ({shownPlans.length})
            </Button>
          ) : null}
        </section>
      ) : null}

      <Monthly
        key={`monthly-${slug}`}
        slug={slug}
        name={detail.name}
        city={project.city === "shymkent" ? "shymkent" : "astana"}
        programIds={project.programIds}
        plans={detail.plans}
      />

      <CitySection key={`city-${slug}`} slug={slug} name={detail.name} />

      <Renders key={slug} slug={slug} name={detail.name} />

      <Nearby slug={slug} />

      <Construction />

      <section className="pt-20">
        <SectionTitle
          title={
            detail.plans.length
              ? tr("Үй қалай салынған", "Как построен дом", "How it is built")
              : tr("Жоба туралы", "О проекте", "About the project")
          }
        />
        <dl className="grid gap-x-16 border-t-2 border-foreground lg:grid-cols-2">
          {about.facts.map(([label, value]) => (
            <div key={label[2]} className="flex items-baseline justify-between gap-6 border-b py-4 text-lg">
              <dt className="text-muted-foreground">{tr(...label)}</dt>
              <dd className="text-right font-semibold">{tr(...value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex flex-col items-start gap-4 pt-12">
        <div className="flex flex-wrap gap-2">{book}</div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {about.source
            ? tr(...about.source)
            : tr(
                "Мәліметтер, жоспарлар мен бағалар GBG сайтынан 29.12.2026 алынған, суреттерді GBG 30.12.2026 берді. Баға мен бос пәтерді компаниядан растаңыз.",
                "Сведения, планировки и цены взяты с сайта GBG 29.12.2026, изображения переданы GBG 30.12.2026. Цену и наличие уточняйте у компании.",
                "Details, layouts and prices were taken from the GBG website on 29 Dec 2026; GBG provided the pictures on 30 Dec 2026. Confirm price and availability with the company."
              )}
        </p>
      </div>
      <ContactDock company="GBG" chat={chat} phone={CONTACTS.GBG.phone} />
    </Page>
  )
}
