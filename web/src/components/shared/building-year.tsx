import { ChevronDownIcon } from "@/components/icons"
import { NumberField } from "@/components/shared/number-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { useI18n } from "@/lib/i18n"

const RULES = [
  { name: "BCC, #Ипотека", from: 1960, url: "https://www.bcc.kz/bcc-journal/mortgage-calculator/" },
  {
    name: "Freedom Bank",
    from: 1965,
    url: "https://support.bankffin.kz/ru/fiz-litsam/cifrovaya-ipoteka-vtorichnoe-zhile-new/kak-otsrochit-platezh",
  },
]

/** Banks refuse older houses, so the year is checked against the published limits. */
export function BuildingYear({ year, onChange }: { year: number | null; onChange: (year: number | null) => void }) {
  const { t, tr } = useI18n()
  const current = new Date().getFullYear()
  const valid = year == null || (Number.isInteger(year) && year >= 1800 && year <= current)
  return (
    <Collapsible>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="group/year -ml-3 h-11">
          {t("buildingTitle")}
          <ChevronDownIcon data-icon="inline-end" className="transition-transform group-data-[state=open]/year:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-4 pt-3">
        <NumberField
          label={t("builtYear")}
          value={year}
          placeholder="2005"
          onChange={(next) => onChange(Number.isNaN(next) ? null : next)}
          error={valid ? undefined : t("yearInvalid").replace("{year}", String(current))}
          description={t("buildingNote")}
        />
        <ul className="flex flex-col">
          {RULES.map((rule) => (
            <li key={rule.name} className="flex min-h-11 flex-wrap items-center gap-2 text-sm">
              <a
                href={rule.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {rule.name}
              </a>
              <span className="text-muted-foreground">
                {tr(`${rule.from} жылдан бастап`, `от ${rule.from} года`, `built from ${rule.from}`)}
              </span>
              {year != null && valid ? (
                <Badge className="ml-auto" variant={year < rule.from ? "destructive" : "secondary"}>
                  {year < rule.from ? tr("Ескі", "Старый дом", "Too old") : tr("Сәйкес", "Подходит", "Accepted")}
                </Badge>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">{t("yearChecked")}</p>
      </CollapsibleContent>
    </Collapsible>
  )
}
