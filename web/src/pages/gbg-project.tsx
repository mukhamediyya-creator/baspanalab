import { ArrowLeftIcon } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router"
import { DemoViewers } from "@/components/company/demo-viewers"
import { CONTACTS } from "@/components/company/contacts"
import { useChat, WHATSAPP_COLOURS, WhatsAppIcon } from "@/components/company/whatsapp"
import { gbgProjects } from "@/components/gbg/data"
import { Page, PageHeader, SectionTitle } from "@/components/shared/page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { gbgDetails } from "@/core/gbg-details.js"
import { useI18n } from "@/lib/i18n"
import NotFound from "@/pages/not-found"

type Text = [kk: string, ru: string, en: string]
type Plan = { rooms: number; image: string; price: number | null }
type Detail = { name: string; plans: Plan[]; gallery: string[] }

/** What the gbg.kz page of each development states, retold briefly. */
const ABOUT: Record<string, { lead: Text; facts: [Text, Text][] }> = {
  ozat: {
    lead: [
      "Астананың сол жағалауындағы 5 қабатты кешен. Аулада балалар алаңы, мини-футбол алаңы және воркаут аймағы бар.",
      "Пятиэтажный комплекс на левом берегу Астаны. Во дворе детская площадка, мини-футбольное поле и воркаут-зона.",
      "A five-storey development on the left bank of Astana with a playground, mini football pitch and workout area.",
    ],
    facts: [
      [["Пәтер саны", "Квартир", "Flats"], ["204", "204", "204"]],
      [["Төбе биіктігі", "Высота потолков", "Ceiling height"], ["2,7 m", "2,7 м", "2.7 m"]],
      [["Әрлеу", "Отделка", "Finish"], ["Қара әрлеу", "Черновая", "Rough"]],
      [["Қаңқасы", "Каркас", "Frame"], ["Монолитті темірбетон", "Монолитный железобетон", "Monolithic concrete"]],
      [["Қасбеті", "Фасад", "Facade"], ["Фиброцемент панельдері", "Фиброцементные панели", "Fibre cement panels"]],
      [["Қауіпсіздік", "Безопасность", "Security"], ["Тәулік бойы бейнебақылау", "Видеонаблюдение 24/7", "24/7 video surveillance"]],
    ],
  },
  kokjiek: {
    lead: [
      "Сарайшық ауданындағы комфорт класты кешен. Маңында LRT станциясы, Binom мектебі және Нұрлы Жол вокзалы бар.",
      "Комплекс комфорт-класса в районе Сарайшык. Рядом станция LRT, школа Binom и вокзал Нурлы Жол.",
      "A comfort-class development in Saraishyk, near an LRT station, Binom school and Nurly Zhol station.",
    ],
    facts: [
      [["Төбе биіктігі", "Высота потолков", "Ceiling height"], ["3 m", "3 м", "3 m"]],
      [["Терезелер", "Окна", "Windows"], ["Үлкейтілген", "Увеличенные", "Enlarged"]],
      [["Әрлеу", "Отделка", "Finish"], ["Қара әрлеу", "Черновая", "Rough"]],
      [["Қаңқасы", "Каркас", "Frame"], ["Монолитті темірбетон", "Монолитный железобетон", "Monolithic concrete"]],
      [["Аула", "Двор", "Courtyard"], ["Көліксіз жабық аула", "Закрытый двор без машин", "Closed, car-free"]],
      [["Кіру", "Доступ", "Access"], ["Face ID домофоны", "Домофон с Face ID", "Face ID intercom"]],
    ],
  },
  "shyrai-residence": {
    lead: [
      "Shymkent City паркінің жанындағы бизнес класты 9 қабатты кешен.",
      "Девятиэтажный комплекс бизнес-класса рядом с парком Shymkent City.",
      "A nine-storey business-class development next to Shymkent City park.",
    ],
    facts: [
      [["Төбе биіктігі", "Высота потолков", "Ceiling height"], ["3 m", "3 м", "3 m"]],
      [["Терезелер", "Окна", "Windows"], ["Үлкейтілген", "Увеличенные", "Enlarged"]],
      [["Әрлеу", "Отделка", "Finish"], ["Қара әрлеу", "Черновая", "Rough"]],
      [["Қаңқасы", "Каркас", "Frame"], ["Монолитті темірбетон", "Монолитный железобетон", "Monolithic concrete"]],
      [["Аула", "Двор", "Courtyard"], ["Көліксіз жабық аула", "Закрытый двор без автомобилей", "Closed, car-free"]],
      [["Демалыс", "Отдых", "Leisure"], ["Той Room, BBQ аймағы", "Той Room, BBQ-зона", "Toi Room, BBQ area"]],
    ],
  },
}
const DETAILS = gbgDetails as Record<string, Detail>

export default function GbgProject() {
  const { slug = "" } = useParams()
  const { tr } = useI18n()
  const chatAbout = useChat()
  const [rooms, setRooms] = useState("")
  const detail = DETAILS[slug]
  const about = ABOUT[slug]
  const project = detail && gbgProjects(tr).find((item) => item.name === detail.name)
  if (!detail || !about || !project) return <NotFound />

  const counts = [...new Set(detail.plans.map((plan) => plan.rooms))]
  const picked = rooms || String(counts[0])
  const chat = chatAbout(CONTACTS.GBG.whatsapp, detail.name)
  const perMetre = (price: number) => `${price.toLocaleString("ru-RU")} ₸/m²`
  const priceOf = (count: number) => {
    const prices = detail.plans.flatMap((plan) => (plan.rooms === count && plan.price ? [plan.price] : []))
    return prices.length ? perMetre(Math.min(...prices)) : tr("Бағаны сұраңыз", "Цена по запросу", "Ask for the price")
  }
  const roomsLabel = (count: number) => tr(`${count} бөлмелі`, `${count}-комнатные`, `${count}-room`)
  const book = (
    <Button asChild className={`h-12 ${WHATSAPP_COLOURS}`}>
      <a href={chat} target="_blank" rel="noopener noreferrer">
        <WhatsAppIcon className="size-5" />
        {tr("Брондап үлгеріңіз", "Успеть забронировать", "Book your flat")}
      </a>
    </Button>
  )

  return (
    <Page>
      <Button asChild variant="ghost" className="h-11 self-start">
        <Link to="/gbg">
          <ArrowLeftIcon data-icon="inline-start" />
          {tr("Барлық кешендер", "Все комплексы", "All developments")}
        </Link>
      </Button>
      <PageHeader title={detail.name} tab={detail.name} description={`${project.cityName}, ${project.address}`} />

      <img src={project.image} alt={detail.name} className="aspect-[16/9] w-full rounded-4xl bg-stage object-cover" />
      <div className="flex flex-col gap-4 pt-6">
        <div className="flex flex-wrap gap-1.5">
          <Badge className="h-7 gap-1.5">
            <span className="size-2 rounded-full bg-current motion-safe:animate-pulse" aria-hidden />
            {tr("Қазір сатылымда", "Сейчас в продаже", "On sale now")}
          </Badge>
          {project.tags?.map((tag) => (
            <Badge key={tag} variant="secondary" className="h-7 bg-warning-soft text-warning">
              {tag}
            </Badge>
          ))}
        </div>
        <DemoViewers />
        <p className="max-w-2xl text-lg text-muted-foreground">{tr(...about.lead)}</p>
        <div className="flex flex-wrap gap-2">{book}</div>
      </div>

      <dl className="grid gap-3 pt-10 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ...project.rows.map((row) => [row.label, row.value]),
          ...about.facts.map(([label, value]) => [tr(...label), tr(...value)]),
        ].map(([label, value]) => (
          <div key={label} className="rounded-3xl bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-5 pt-16">
        <SectionTitle title={tr("Пәтер жоспарлары мен бағасы", "Планировки и цены", "Layouts and prices")} />
        <ToggleGroup
          type="single"
          variant="outline"
          size="lg"
          spacing={1}
          value={picked}
          onValueChange={(next) => next && setRooms(next)}
          className="flex-wrap"
          aria-label={tr("Бөлме саны", "Количество комнат", "Number of rooms")}
        >
          {counts.map((count) => (
            <ToggleGroupItem key={count} value={String(count)} className="h-11">
              {roomsLabel(count)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="text-2xl font-bold tabular-nums">{priceOf(Number(picked))}</p>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {detail.plans
            .filter((plan) => String(plan.rooms) === picked)
            .map((plan) => (
              <li key={plan.image}>
                <Card className="h-full">
                  <CardContent className="flex flex-col gap-2">
                    <a href={plan.image} target="_blank" rel="noopener noreferrer">
                      <img
                        src={plan.image}
                        alt={`${detail.name}, ${roomsLabel(plan.rooms)}`}
                        loading="lazy"
                        className="aspect-square w-full rounded-2xl bg-white object-contain"
                      />
                    </a>
                    {plan.price ? <span className="font-semibold tabular-nums">{perMetre(plan.price)}</span> : null}
                  </CardContent>
                </Card>
              </li>
            ))}
        </ul>
      </section>

      <section className="flex flex-col gap-5 pt-16">
        <SectionTitle title={tr("Суреттер", "Фотографии", "Pictures")} />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {detail.gallery.map((image) => (
            <li key={image}>
              <img src={image} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-3xl bg-stage object-cover" />
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col items-start gap-4 pt-12">
        {book}
        <p className="max-w-2xl text-sm text-muted-foreground">
          {tr(
            "Мәліметтер, суреттер мен бағалар GBG сайтынан, 29.12.2026 алынған. Баға мен бос пәтерді компаниядан растаңыз.",
            "Сведения, изображения и цены взяты с сайта GBG 29.12.2026. Цену и наличие уточняйте у компании.",
            "Details, pictures and prices were taken from the GBG website on 29 Dec 2026. Confirm price and availability with the company."
          )}
        </p>
      </div>
    </Page>
  )
}
