import { Link } from "react-router"
import { useHub } from "@/components/hub/catalog"
import { Skeleton } from "@/components/ui/skeleton"
import { companyMark } from "@/core/companies.js"
import { developerPage, PROMOTED } from "@/core/hub.js"
import { SITE_FACTS } from "@/core/site-facts.js"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** Places in the two rows on a big screen, GBG included. */
const SHOWN = 15

/** Who sells homes in Astana: GBG first, the rest by the number of their developments. Each mark opens the company. */
export function Logos() {
  const { tr } = useI18n()
  const { data, failed } = useHub()
  const { developers, developments, banks } = SITE_FACTS
  const counts = new Map<string, number>()
  for (const { developer } of data?.projects ?? []) counts.set(developer, (counts.get(developer) ?? 0) + 1)
  const others = [...counts.keys()]
    .filter((name) => name !== PROMOTED && companyMark(name))
    .sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b, "ru"))
    .slice(0, SHOWN - 1)
  return (
    <section id="about" className="flex scroll-mt-28 flex-col items-center gap-20 lg:gap-28">
      <div className="flex w-full flex-col items-center gap-8">
        <p className="max-w-2xl text-center text-muted-foreground">
          {tr(
            `Астанада үй сатып жатқан ${developers} компания мен олардың ${developments} кешені. Олардың ішінде біздің серіктесіміз тек GBG.`,
            `${developers} застройщиков Астаны и ${developments} их комплекса. Наш партнёр среди них только GBG.`,
            `${developers} developers of Astana and their ${developments} developments. Of these, only GBG is our partner.`
          )}
        </p>
        {data ? (
          <ul className="flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-5 sm:gap-x-7 lg:gap-x-9 lg:gap-y-7">
            {[PROMOTED, ...others].map((name) => {
              const mark = companyMark(name)!
              return (
                <li key={name}>
                  <Link
                    to={developerPage(name)}
                    aria-label={name}
                    className="grid min-h-11 place-items-center rounded-md outline-none hover:opacity-70 focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    {/* The marks are drawn on white: multiplied, the white becomes the page. */}
                    <img
                      src={mark.file}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={cn(
                        "object-contain mix-blend-multiply",
                        name === PROMOTED
                          ? "h-11 w-26 sm:h-13 sm:w-32"
                          : mark.wide
                            ? "h-8 w-22 sm:h-10 sm:w-28"
                            : "h-9 w-12 sm:h-11 sm:w-14"
                      )}
                    />
                  </Link>
                </li>
              )
            })}
            <li>
              <Link
                to="/developers"
                className="grid min-h-11 place-items-center rounded-md px-1 font-semibold underline decoration-input underline-offset-4 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring"
              >
                {tr(
                  `тағы ${counts.size - others.length - 1} компания`,
                  `и ещё ${counts.size - others.length - 1}`,
                  `and ${counts.size - others.length - 1} more`
                )}
              </Link>
            </li>
          </ul>
        ) : failed ? null : (
          <Skeleton className="h-32 w-full max-w-5xl" />
        )}
      </div>
      <h2 className="max-w-5xl text-center text-3xl leading-[1.12] sm:text-5xl lg:text-6xl">
        <span className="text-muted-foreground">
          {tr(
            `Пәтер таңдау үшін ${developers} компания мен ${banks} банктің сайтын жеке ақтару керек еді.`,
            `Чтобы выбрать квартиру, приходилось обходить сайты ${developers} застройщиков и ${banks} банков.`,
            `Choosing a flat used to mean visiting the sites of ${developers} developers and ${banks} banks.`
          )}
        </span>{" "}
        {tr("БаспанаLab бәрін бір жерге жинады.", "БаспанаLab собрал всё в одном месте.", "BaspanaLab brought it all together.")}
      </h2>
    </section>
  )
}
