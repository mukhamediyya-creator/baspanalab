import { useEffect, type RefObject } from "react"
import { ExternalLinkIcon } from "lucide-react"
import type { CompanyProgram, CompanyProject, CompanyStore } from "@/components/company/types"
import { SectionTitle } from "@/components/shared/page"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

const elementId = (id: string) => `company-program-${id}`

/** `targetRef` holds the offer chosen on a development card; the list scrolls to it once it is on the page. */
export function Programs({
  projects,
  programs,
  store,
  intro,
  targetRef,
  onProjects,
}: {
  projects: CompanyProject[]
  programs: CompanyProgram[]
  store: CompanyStore
  intro: string
  targetRef: RefObject<string>
  onProjects: (program: string) => void
}) {
  const { tr } = useI18n()
  const { open } = store.use()
  useEffect(() => {
    if (!targetRef.current) return
    const item = document.getElementById(elementId(targetRef.current))
    targetRef.current = ""
    item?.querySelector("button")?.focus({ preventScroll: true })
    item?.scrollIntoView({ block: "start" })
  }, [targetRef])
  return (
    <>
      <SectionTitle
        title={tr("Пәтер сатып алу шарттары", "Выгодные условия покупки квартир", "Apartment purchase options")}
        description={intro}
      />
      <Accordion
        type="single"
        collapsible
        value={open}
        onValueChange={(next) => store.set({ open: next })}
        className="rounded-4xl bg-card"
      >
        {programs.map((program) => {
          const count = projects.filter((project) => project.programIds.includes(program.id)).length
          return (
            <AccordionItem key={program.id} value={program.id} id={elementId(program.id)}>
              <AccordionTrigger className="items-center gap-4 px-4 py-3 text-base font-semibold sm:px-6">
                {program.image ? (
                  <img
                    src={program.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-16 shrink-0 rounded-2xl bg-stage object-cover sm:h-18 sm:w-28"
                  />
                ) : null}
                {program.name}
              </AccordionTrigger>
              <AccordionContent className="flex h-auto flex-col items-start gap-5 pt-1 pb-6 sm:px-2 [&_a]:no-underline">
                <ul className="flex max-w-2xl list-disc flex-col gap-2 pl-5 text-base marker:text-primary">
                  {program.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" className="h-11">
                    <a href={program.source} target="_blank" rel="noopener noreferrer">
                      {tr("Ресми дереккөз", "Официальный источник", "Official source")}
                      <ExternalLinkIcon data-icon="inline-end" />
                    </a>
                  </Button>
                  {count ? (
                    <Button variant="secondary" className="h-11" onClick={() => onProjects(program.id)}>
                      {tr(
                        `Осы тәсілі бар кешендер: ${count}`,
                        `Комплексы с этим способом: ${count}`,
                        `Developments with this option: ${count}`
                      )}
                    </Button>
                  ) : null}
                </div>
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>
    </>
  )
}
