import { ExternalLinkIcon } from "lucide-react"
import { useRef, type ReactNode } from "react"
import { CompanySwitch } from "@/components/company/company-switch"
import { Programs } from "@/components/company/programs"
import { Projects } from "@/components/company/projects"
import type { CompanyProgram, CompanyProject, CompanyStore } from "@/components/company/types"
import { ContactDock, WHATSAPP_COLOURS, WhatsAppIcon, whatsappLink } from "@/components/company/whatsapp"
import { BrandCard } from "@/components/shared/brand-card"
import { Page, PageHeader, SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useI18n } from "@/lib/i18n"

export type Company = {
  /** Short name, used in headings and element ids. */
  short: string
  title: string
  description: string
  logo: string
  logoAlt: string
  site: string
  siteLabel: string
  /** WhatsApp number as the company's own site links it: digits only. */
  whatsapp: string
  phone: string
  contacts: [label: string, value: ReactNode][]
  /** Where the facts come from and what the page is not. */
  notes: [string, string]
  programsIntro: string
  statusOptions: { planned: string; built: string }
}

export function CompanyPage({
  company,
  projects,
  programs,
  store,
}: {
  company: Company
  projects: CompanyProject[]
  programs: CompanyProgram[]
  store: CompanyStore
}) {
  const { tr } = useI18n()
  const { view } = store.use()
  const targetRef = useRef("")
  const id = `${company.short.toLowerCase()}-offers`
  const hello = tr(
    "Сәлеметсіз бе! БаспанаLab сайтынан жазып тұрмын.",
    "Здравствуйте! Пишу с сайта БаспанаLab.",
    "Hello! I am writing from the BaspanaLab website."
  )
  const chat = whatsappLink(
    company.whatsapp,
    `${hello} ${tr("Пәтер бойынша кеңес керек.", "Нужна консультация по квартире.", "I would like advice about a flat.")}`
  )
  const chatAbout = (name: string) =>
    whatsappLink(
      company.whatsapp,
      `${hello} ${tr(`«${name}» кешені бойынша кеңес керек.`, `Нужна консультация по ЖК «${name}».`, `I would like advice about ${name}.`)}`
    )
  const totals = [
    [projects.length, tr("тұрғын үй кешені", "жилых комплексов", "developments")],
    [new Set(projects.map((project) => project.city)).size, tr("қала", "города", "cities")],
    [programs.length, tr("сатып алу ұсынысы", "предложений покупки", "purchase offers")],
  ] as const

  function openProgram(program: string) {
    targetRef.current = program
    store.set({ view: "programs", open: program })
  }
  function openProjects(program: string) {
    store.set({ view: "projects", city: "", status: "", program })
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }))
  }

  return (
    <Page>
      <CompanySwitch />
      <PageHeader title={company.title} tab={company.short} description={company.description} />

      <BrandCard className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16 lg:p-10">
        <div className="flex flex-col items-start gap-5">
          <span className="grid h-20 w-40 place-items-center rounded-3xl bg-white px-5 py-3">
            <img src={company.logo} alt={company.logoAlt} className="h-14 w-full object-contain" />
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
            <a href={company.site} target="_blank" rel="noopener noreferrer">
              {company.siteLabel}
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

      <Tabs id={id} value={view} onValueChange={(next) => store.set({ view: next })} className="gap-8 pt-12">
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
          <Projects
            projects={projects}
            programs={programs}
            store={store}
            statusOptions={company.statusOptions}
            chatAbout={chatAbout}
            onProgram={openProgram}
          />
        </TabsContent>
        <TabsContent value="programs">
          <Programs
            projects={projects}
            programs={programs}
            store={store}
            intro={company.programsIntro}
            targetRef={targetRef}
            onProjects={openProjects}
          />
        </TabsContent>
      </Tabs>

      <section className="grid gap-10 pt-20 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionTitle title={tr(`${company.short}-мен байланысу`, `Связаться с ${company.short}`, `Contact ${company.short}`)} />
          <dl className="flex flex-col gap-3">
            {company.contacts.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild className={`h-11 ${WHATSAPP_COLOURS}`}>
              <a href={chat} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="size-5" />
                {tr("WhatsApp-та жазу", "Написать в WhatsApp", "Message on WhatsApp")}
              </a>
            </Button>
            <Button asChild variant="outline" className="h-11">
              <a href={company.site} target="_blank" rel="noopener noreferrer">
                {tr("Компания сайты", "Сайт компании", "Company website")}
                <ExternalLinkIcon data-icon="inline-end" />
              </a>
            </Button>
          </div>
        </div>
        <div>
          <SectionTitle title={tr("Мәліметтер қайдан алынған", "Откуда эти сведения", "Where this information comes from")} />
          <div className="flex max-w-xl flex-col gap-4 text-muted-foreground">
            {company.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        </div>
      </section>
      <ContactDock company={company.short} chat={chat} phone={company.phone} />
    </Page>
  )
}

/** A phone or e-mail link sized for a finger inside the contact list. */
export function ContactLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="-my-2.5 inline-flex h-11 items-center text-primary underline-offset-4 hover:underline">
      {children}
    </a>
  )
}
