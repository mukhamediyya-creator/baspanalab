import { useEffect, useState } from "react"
import { Page, PageHeader } from "@/components/shared/page"
import { legalDocs, legalUpdated } from "@/core/legal.js"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** The section being read: the last one whose heading has passed the top of the window. */
function useActiveSection(ids: string[]) {
  const key = ids.join()
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const sections = key.split(",").flatMap((id) => document.getElementById(id) ?? [])
    const update = () => {
      const target = sections.find((section) => `#${section.id}` === location.hash)
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      // The last sections cannot reach the top, so at the end of the page the clicked one wins.
      const current =
        atEnd && target && target.getBoundingClientRect().top >= 0
          ? target
          : atEnd
            ? sections.at(-1)
            : (sections.findLast((section) => section.getBoundingClientRect().top <= 140) ?? sections[0])
      if (current) setActive(current.id)
    }
    // The page is loaded on demand, after the browser has already looked for the #section.
    sections.find((section) => `#${section.id}` === location.hash)?.scrollIntoView()
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("hashchange", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("hashchange", update)
    }
  }, [key])
  return active
}

export default function Legal({ kind }: { kind: "privacy" | "terms" }) {
  const { lang, tr } = useI18n()
  const document = legalDocs[kind]
  const ids = document.sections.map((_, index) => `section-${index + 1}`)
  const active = useActiveSection(ids)

  return (
    <Page>
      <PageHeader title={document.title[lang]} description={document.lead[lang]} />
      <div className="grid items-start gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-labelledby="contents-title" className="flex flex-col gap-2 text-sm lg:sticky lg:top-24" data-print="hide">
          <h2 id="contents-title" className="font-semibold">
            {tr("Мазмұны", "Содержание", "Contents")}
          </h2>
          <ol className="-mx-3 flex flex-col">
            {document.sections.map((section, index) => (
              <li key={ids[index]}>
                <a
                  href={`#${ids[index]}`}
                  aria-current={active === ids[index] ? "location" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-xl px-3 py-2 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40",
                    active === ids[index] && "lg:bg-secondary lg:font-medium lg:text-foreground"
                  )}
                >
                  {section.h[lang]}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="flex max-w-[68ch] flex-col gap-10">
          <p className="text-sm text-muted-foreground">{legalUpdated[lang]}</p>
          {document.sections.map((section, index) => (
            <section key={ids[index]} id={ids[index]} className="flex flex-col gap-3">
              <h2 className="text-2xl font-semibold tracking-tight">{section.h[lang]}</h2>
              {section.p[lang].map((paragraph) => (
                <p key={paragraph} className="leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </article>
      </div>
    </Page>
  )
}
