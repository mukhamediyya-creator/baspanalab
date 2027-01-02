import { ExternalLinkIcon } from "@/components/icons"
import { CompanyLogo } from "@/components/shared/company"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { bankById, bankPreset, banks } from "@/core/banks.js"
import { bankNameById } from "@/core/companies.js"
import type { Mortgage } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"

/** Choosing a programme fills in its lowest published rate, minimum deposit and longest term. */
export function BankProgramSelect({ value, onChange, id }: { value: Mortgage; onChange: (next: Mortgage) => void; id: string }) {
  const { t, tr } = useI18n()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{t("chooseBank")}</FieldLabel>
      <Select value={value.bankId} onValueChange={(next) => onChange(bankPreset(next, value) as Mortgage)}>
        <SelectTrigger id={id} className="h-12! w-full text-base">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="manual">{t("manualBank")}</SelectItem>
            {banks.map((bank) => (
              <SelectItem key={bank.id} value={bank.id}>
                <CompanyLogo name={bankNameById(bank.id) ?? bank.name} size="sm" />
                <span className="truncate">{bank.name}</span>
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <FieldDescription>
        {tr(
          "Банкті таңдасаңыз, ең төмен мөлшерлемесі, ең аз жарнасы және ең ұзақ мерзімі қойылады. Кейін өзгерте аласыз.",
          "При выборе банка подставятся его минимальная ставка, минимальный взнос и максимальный срок. Их можно изменить.",
          "Choosing a bank fills in its lowest rate, minimum deposit and longest term. You can change them."
        )}
      </FieldDescription>
    </Field>
  )
}

/** Conditions, date checked and source of the chosen programme. Renders nothing for own terms. */
export function BankProgramInfo({ value }: { value: Mortgage }) {
  const { t, tr, number, pick, years } = useI18n()
  const bank = bankById(value.bankId)
  if (!bank) return null
  const edited = value.rate !== bank.rate || value.down !== bank.down || value.years !== bank.years
  const outside =
    value.rate < bank.rate ||
    value.rate > bank.maxRate ||
    value.down < bank.down ||
    value.years > bank.years ||
    (bank.minYears != null && value.years < bank.minYears)
  const facts = [
    [t("nominalRate"), bank.maxRate === bank.rate ? `${number(bank.rate, 2)}%` : `${number(bank.rate, 2)}–${number(bank.maxRate, 2)}%`],
    [t("effectiveRate"), bank.gesv ?? t("askBank")],
    [t("downPercent"), `${tr("кемінде", "от", "from")} ${bank.down}%`],
    [t("term"), bank.minYears ? `${bank.minYears}–${years(bank.years)}` : `${tr("ең көбі", "до", "up to")} ${years(bank.years)}`],
  ]
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-muted p-5 text-sm">
      <div className="flex items-center gap-3">
        <CompanyLogo name={bankNameById(bank.id) ?? bank.name} />
        <span className="font-semibold">{bank.name}</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {facts.map(([label, text]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold tabular-nums">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground">{pick(bank.note)}</p>
      {edited ? (
        <Alert>
          <AlertDescription>{t(outside ? "bankOutside" : "bankEdited")}</AlertDescription>
        </Alert>
      ) : null}
      <p className="text-muted-foreground">{t("bankCostsNote")}</p>
      <a
        href={bank.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 self-start font-medium text-primary underline-offset-4 hover:underline"
      >
        {t("bankChecked")} {t("source")}
        <ExternalLinkIcon className="size-3.5" aria-hidden />
      </a>
    </div>
  )
}
