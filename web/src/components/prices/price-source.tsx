import { CheckIcon, ExternalLinkIcon } from "@/components/icons"
import type { ReactNode } from "react"
import { calendarDay, safeUrl } from "@/components/listings/utils"
import { SectionTitle } from "@/components/shared/page"
import { Badge } from "@/components/ui/badge"
import type { Content } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

const OFFICIAL_TABLE = "https://stat.gov.kz/industries/economy/prices/spreadsheets/?name=19171"
const METHODOLOGY = "https://stat.gov.kz/ru/news/tseny-i-kuplya-prodazha-na-rynke-zhilya-/"

function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
    >
      {children}
      <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
    </a>
  )
}

/** Where the averages come from, when they were checked and what they do not say. */
export function PriceSource({ data }: { data: Content }) {
  const { t, tr, date, month } = useI18n()
  const checked = data.pricesVerification
  const file = safeUrl(checked?.source)
  const facts: [string, ReactNode][] = [
    [tr("Қай айдың бағасы", "За какой месяц", "Month of the prices"), month(data.pricesPeriod)],
    [
      t("source"),
      <SourceLink href={file ?? OFFICIAL_TABLE}>
        {t("statisticsBureau")}
        {file ? ", XLSX" : ""}
      </SourceLink>,
    ],
  ]
  if (checked && file)
    facts.push(
      [t("publishedOn"), <time dateTime={checked.published}>{date(calendarDay(checked.published))}</time>],
      [t("checkedOn"), <time dateTime={checked.checked}>{date(calendarDay(checked.checked))}</time>]
    )
  return (
    <section className="pt-20">
      <SectionTitle title={tr("Бағалар қайдан алынған", "Откуда эти цены", "Where these prices come from")} />
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
        <div className="flex flex-col items-start gap-5">
          {file ? (
            <Badge className="h-7 bg-success-soft px-3 text-sm text-success">
              <CheckIcon data-icon="inline-start" />
              {t("pricesVerified")}
            </Badge>
          ) : null}
          <dl className="flex w-full flex-col divide-y">
            {facts.map(([label, value]) => (
              <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 first:pt-0">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex max-w-prose flex-col items-start gap-4 text-muted-foreground">
          {file ? null : <p>{t("pricesUnverified")}</p>}
          <p>{t("pricesNote")}</p>
          <p>{t("pricesMethodNote")}</p>
          <SourceLink href={METHODOLOGY}>{t("methodology")}</SourceLink>
        </div>
      </div>
    </section>
  )
}
