import { Link } from "react-router"
import { useHub } from "@/components/hub/catalog"
import { LeadDialog } from "@/components/leads/lead-dialog"
import { BrandCard } from "@/components/shared/brand-card"
import { Page, PageHeader, SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

/** For companies: what the site already shows about them and how to add the rest. */
export default function ForDevelopers() {
  const { tr } = useI18n()
  const { data } = useHub()
  const companies = new Set(data?.projects.map((project) => project.developer)).size
  const join = (
    <LeadDialog kind="partner">
      <Button variant="secondary" className="h-12 px-6 text-base">
        {tr("Байланысқа шығу", "Связаться с нами", "Get in touch")}
      </Button>
    </LeadDialog>
  )
  const has: [string, string][] = [
    [
      tr("Картадағы орны және жеке беті", "Место на карте и своя страница", "A place on the map and a page"),
      tr(
        "Астанада сатылымдағы кешендерді ашық дереккөздерден өзіміз қосамыз. Бұл тегін.",
        "Комплексы в продаже в Астане мы добавляем сами из открытых источников. Это бесплатно.",
        "We add developments on sale in Astana ourselves from public sources. This is free."
      ),
    ],
    [
      tr("Түсінікті реті", "Понятный порядок", "A clear order"),
      tr(
        "GBG үйлері бірінші тұрады, себебі сайт GBG-мен бірге жұмыс істейді. Қалған кешендер бәріне бірдей ережемен орналасады.",
        "Дома GBG стоят первыми, потому что сайт работает вместе с GBG. Остальные ЖК идут по одному правилу для всех.",
        "GBG homes come first because the site works with GBG. All other developments follow one rule."
      ),
    ],
  ]
  const adds: [string, string][] = [
    [
      tr("Жоспарлар мен дәл бағалар", "Планировки и точные цены", "Layouts and exact prices"),
      tr(
        "Кешеніңіздің бетіне пәтер жоспарлары, рендерлер және қазіргі бағалар қосылады.",
        "На страницу вашего ЖК добавятся планировки, рендеры и актуальные цены.",
        "Your page gets layouts, renders and current prices."
      ),
    ],
    [
      tr("Сатып алушылардың өтінімдері", "Заявки покупателей", "Requests from buyers"),
      tr(
        "Өтінім батырмасы қойылады. Сатып алушы келісім берсе ғана нөмірі сізге беріледі.",
        "Появится кнопка заявки. Номер покупателя передаётся вам только с его согласия.",
        "A request button appears. A buyer’s number reaches you only with their consent."
      ),
    ],
    [
      tr("Серіктестік", "Партнёрство", "Partnership"),
      tr(
        "Кешеніңізді басқа беттерде де көрсетеміз. Серіктес екеніңіз сайтта ашық жазылады.",
        "Покажем ваш ЖК и на других страницах. О партнёрстве на сайте будет открыто написано.",
        "We show your development on other pages too. The site says openly that you are a partner."
      ),
    ],
  ]
  const steps = [
    tr("Компания атауы мен нөміріңізді қалдырасыз.", "Вы оставляете название компании и номер.", "You leave your company name and number."),
    tr(
      "Кешен туралы деректерді жібересіз: жоспарлар, бағалар, суреттер.",
      "Присылаете данные о ЖК: планировки, цены, изображения.",
      "You send the details: layouts, prices, pictures."
    ),
    tr(
      "Тексеріп, жариялаймыз. Жарияламас бұрын бетті сізге көрсетеміз.",
      "Мы проверяем и публикуем. До публикации покажем вам страницу.",
      "We check and publish. You see the page before it goes live."
    ),
  ]
  const list = (rows: [string, string][]) => (
    <dl className="flex flex-col divide-y">
      {rows.map(([title, body]) => (
        <div key={title} className="flex flex-col gap-1 py-4">
          <dt className="text-lg font-semibold">{title}</dt>
          <dd className="max-w-xl text-muted-foreground">{body}</dd>
        </div>
      ))}
    </dl>
  )
  return (
    <Page>
      <PageHeader
        title={tr("Құрылыс компанияларына", "Застройщикам", "For developers")}
        description={tr(
          "Сатып алушы барлық кешенді бір жерден салыстырады. Сіздікі де толық көрінсін.",
          "Покупатель сравнивает все ЖК в одном месте. Пусть ваш будет показан полностью.",
          "Buyers compare every development in one place. Make sure yours is shown in full."
        )}
      />
      <BrandCard className="lg:flex-row lg:items-center lg:justify-between lg:p-10">
        <div className="flex max-w-2xl flex-col gap-2">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {data
              ? tr(
                  `Қазір сайтта ${companies} компанияның ${data.projects.length} кешені бар`,
                  `Сейчас на сайте ${data.projects.length} ЖК от ${companies} компаний`,
                  `${data.projects.length} developments by ${companies} companies are on the site now`
                )
              : tr("Кешеніңізді қосыңыз", "Разместите ваш ЖК", "List your development")}
          </h2>
          <p className="text-brand-muted">{tr("Әзірге тек Астана бойынша.", "Пока только по Астане.", "Astana only for now.")}</p>
        </div>
        {join}
      </BrandCard>
      <div className="grid gap-12 pt-14 lg:grid-cols-2 lg:gap-16">
        <section>
          <SectionTitle title={tr("Қазірдің өзінде бар", "Уже есть", "Already there")} />
          {list(has)}
        </section>
        <section>
          <SectionTitle title={tr("Бірге қосуға болады", "Можно добавить вместе", "What we can add together")} />
          {list(adds)}
        </section>
      </div>
      <section className="pt-14">
        <SectionTitle title={tr("Қалай қосылады", "Как разместиться", "How it works")} />
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step} className="flex flex-col gap-2 border-t-2 border-primary pt-4">
              <span className="text-2xl font-bold tabular-nums">{index + 1}</span>
              <span className="text-lg">{step}</span>
            </li>
          ))}
        </ol>
      </section>
      <p className="max-w-2xl pt-12 text-muted-foreground">
        {tr(
          "Деректерде қате көрсеңіз, нөміріңізді қалдырыңыз, түзетеміз. ",
          "Нашли ошибку в данных о вашем ЖК? Оставьте номер, исправим. ",
          "Found a mistake about your development? Leave your number and we will fix it. "
        )}
        <Link to="/developers" className="text-primary underline-offset-4 hover:underline">
          {tr("Барлық компаниялар", "Все застройщики", "All developers")}
        </Link>
      </p>
    </Page>
  )
}
