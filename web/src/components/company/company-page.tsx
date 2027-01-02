import { ExternalLinkIcon } from "@/components/icons"
import { useRef, type ReactNode } from "react"
import { Programs } from "@/components/company/programs"
import { Projects } from "@/components/company/projects"
import type { CompanyProgram, CompanyProject, CompanyStore } from "@/components/company/types"
import { ContactDock, useChat, WHATSAPP_COLOURS, WhatsAppIcon } from "@/components/company/whatsapp"
import { Page, PageHeader, SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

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
  /** Shown beside the chat button, and below the developments. */
  action?: ReactNode
  /** Above the developments. */
  top?: ReactNode
  extra?: ReactNode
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
  const link = useChat()
  const chat = link(company.whatsapp)
  const chatAbout = (name: string) => link(company.whatsapp, name)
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
      <PageHeader
        title={company.title}
        tab={company.short}
        description={company.description}
        mark={
          <span className="grid h-20 w-40 place-items-center rounded-lg bg-white px-5 py-3">
            <img src={company.logo} alt={company.logoAlt} className="h-14 w-full object-contain" />
          </span>
        }
      >
        {company.action}
        <Button asChild variant="outline" size="lg" className="h-12 text-base">
          <a href={company.site} target="_blank" rel="noopener noreferrer">
            {company.siteLabel}
            <ExternalLinkIcon data-icon="inline-end" />
          </a>
        </Button>
      </PageHeader>

      {company.top ?? null}
      <Tabs id={id} value={view} onValueChange={(next) => store.set({ view: next })} className={cn("gap-8", company.top && "pt-12")}>
        <TabsList className="h-13! max-w-full">
          <TabsTrigger value="projects" className="px-2.5 sm:px-5 sm:text-base">
            {tr("Кешендер", "Жилые комплексы", "Developments")}
            <span className="tabular-nums">{projects.length}</span>
          </TabsTrigger>
          <TabsTrigger value="programs" className="px-2.5 sm:px-5 sm:text-base">
            {tr("Сатып алу шарттары", "Условия покупки", "Purchase terms")}
            <span className="tabular-nums">{programs.length}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="projects">
          <Projects
            company={company.short}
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

      {company.extra}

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
