import { useRef } from "react"
import { ExternalLinkIcon } from "lucide-react"
import { cityName, gbgStore, programs, projects } from "@/components/gbg/data"
import { Programs } from "@/components/gbg/programs"
import { Projects } from "@/components/gbg/projects"
import { BrandCard } from "@/components/shared/brand-card"
import { Page, PageHeader, SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useI18n } from "@/lib/i18n"

const SITE = "https://gbg.kz/en"

export default function Gbg() {
  const { tr } = useI18n()
  const { view } = gbgStore.use()
  const targetRef = useRef("")
  const totals = [
    [projects.length, tr("тұрғын үй кешені", "жилых комплексов", "developments")],
    [new Set(projects.map((project) => project.city)).size, tr("қала", "города", "cities")],
    [programs.length, tr("сатып алу ұсынысы", "предложений покупки", "purchase offers")],
  ] as const
  const contacts = [
    [
      tr("Сату бөлімі", "Отдел продаж", "Sales"),
      <a key="phone" href="tel:725" className="-my-2.5 inline-flex h-11 items-center text-primary underline-offset-4 hover:underline">
        725
      </a>,
    ],
    [cityName("astana", tr), tr("А. Байтұрсынұлы 16", "Байтурсынова 16", "Baitursynov 16")],
    [cityName("shymkent", tr), tr("Бәйдібек би 116, к4", "Байдибек би 116, к4", "Baidibek Bi 116, block 4")],
    [
      tr("Маркетинг", "Маркетинг", "Marketing"),
      <a
        key="mail"
        href="mailto:marketing@gbg.kz"
        className="-my-2.5 inline-flex h-11 items-center text-primary underline-offset-4 hover:underline"
      >
        marketing@gbg.kz
      </a>,
    ],
  ] as const

  function openProgram(id: string) {
    targetRef.current = id
    gbgStore.set({ view: "programs", open: id })
  }
  function openProjects(program: string) {
    gbgStore.set({ view: "projects", city: "", status: "", program })
    requestAnimationFrame(() => document.getElementById("gbg-offers")?.scrollIntoView({ block: "start" }))
  }

  return (
    <Page>
      <PageHeader
        title="GBG, Grand Building Group"
        tab="GBG"
        description={tr(
          "Астана мен Шымкенттегі тұрғын үй кешендері және сатып алу мүмкіндіктері.",
          "Жилые комплексы и варианты покупки в Астане и Шымкенте.",
          "Residential developments and purchase options in Astana and Shymkent."
        )}
      />

      <BrandCard className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16 lg:p-10">
        <div className="flex flex-col items-start gap-5">
          <span className="grid h-20 w-40 place-items-center rounded-3xl bg-white px-5 py-3">
            <img src="/logos/gbg.png" alt="GBG, Grand Building Group" className="size-full object-contain" />
          </span>
          <div className="flex max-w-xl flex-col gap-2">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {tr("Баспана таңдаудың жаңа мүмкіндіктері", "Новые возможности выбора жилья", "Explore your housing options")}
            </h2>
            <p className="text-brand-muted">
              {tr(
                "Компанияның ресми жобалары бір бетте. Кешенді таңдап, сатып алу тәсілдерін салыстырыңыз.",
                "Официальные проекты компании на одной странице. Выберите комплекс и сравните способы покупки.",
                "Explore the company’s developments and compare the available purchase routes."
              )}
            </p>
          </div>
          <Button asChild variant="secondary" className="h-11">
            <a href={SITE} target="_blank" rel="noopener noreferrer">
              GBG.kz
              <ExternalLinkIcon data-icon="inline-end" />
            </a>
          </Button>
        </div>
        <dl className="grid grid-cols-3 gap-6 lg:grid-cols-1 lg:gap-5">
          {totals.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end lg:flex-row-reverse lg:items-baseline lg:gap-3">
              <dt className="text-sm text-brand-muted lg:text-base">{label}</dt>
              <dd className="text-4xl font-bold tabular-nums lg:w-14">{value}</dd>
            </div>
          ))}
        </dl>
      </BrandCard>

      <Tabs id="gbg-offers" value={view} onValueChange={(next) => gbgStore.set({ view: next })} className="gap-8 pt-12">
        <TabsList className="h-13.5! max-w-full">
          <TabsTrigger value="projects" className="px-3 sm:px-5">
            {tr("Кешендер", "Жилые комплексы", "Developments")}
            <span className="tabular-nums">{projects.length}</span>
          </TabsTrigger>
          <TabsTrigger value="programs" className="px-3 sm:px-5">
            {tr("Сатып алу шарттары", "Условия покупки", "Purchase terms")}
            <span className="tabular-nums">{programs.length}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="projects">
          <Projects onProgram={openProgram} />
        </TabsContent>
        <TabsContent value="programs">
          <Programs targetRef={targetRef} onProjects={openProjects} />
        </TabsContent>
      </Tabs>

      <section className="grid gap-10 pt-20 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionTitle title={tr("GBG-мен байланысу", "Связаться с GBG", "Contact GBG")} />
          <dl className="flex flex-col gap-3">
            {contacts.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <Button asChild variant="outline" className="mt-6 h-11">
            <a href={SITE} target="_blank" rel="noopener noreferrer">
              {tr("Компания сайты", "Сайт компании", "Company website")}
              <ExternalLinkIcon data-icon="inline-end" />
            </a>
          </Button>
        </div>
        <div>
          <SectionTitle title={tr("Мәліметтер қайдан алынған", "Откуда эти сведения", "Where this information comes from")} />
          <div className="flex max-w-xl flex-col gap-4 text-muted-foreground">
            <p>
              {tr(
                "Мәліметтер GBG сайтынан, 23.11.2026 күні тексерілген. Баға, бос пәтер, банк мақұлдауы және нақты шарттарды GBG мен банктен растаңыз.",
                "Данные сайта GBG проверены 23.11.2026. Цену, наличие квартиры, одобрение банка и окончательные условия уточняйте у GBG и банка.",
                "GBG website information checked on 23 Nov 2026. Confirm prices, availability, bank approval and final terms with GBG and the bank."
              )}
            </p>
            <p>
              {tr(
                "Бұл — компания туралы ақпараттық бөлім. GBG компаниясының БаспанаLab демеушісі екені расталмаған.",
                "Это информационный раздел о компании. Спонсорство GBG в отношении БаспанаLab не подтверждено.",
                "This is a company information page. A GBG sponsorship of BaspanaLab has not been confirmed."
              )}
            </p>
          </div>
        </div>
      </section>
    </Page>
  )
}
