import { ExternalLinkIcon } from "@/components/icons"
import { useMemo, type ReactNode } from "react"
import { Link } from "react-router"
import { compareDeposits, depositProduct, depositTitle, premiumTooEarly, savingsResult } from "@/components/savings/deposit"
import { CompanyLogo } from "@/components/shared/company"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { depositById, deposits, DEPOSITS_CHECKED } from "@/core/deposits.js"
import { savingsStore, validInputs, type Savings } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"

function Option({
  value,
  logo,
  title,
  detail,
  rate,
  sum,
  note,
  warning,
}: {
  value: string
  logo?: ReactNode
  title: string
  detail: ReactNode
  rate: string
  sum: string
  note?: ReactNode
  warning?: string
}) {
  const id = `deposit-${value}`
  return (
    <FieldLabel
      htmlFor={id}
      className="w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/40 has-data-checked:bg-secondary has-data-checked:hover:bg-secondary"
    >
      <RadioGroupItem id={id} value={value} />
      {/* One line from the sm width up; on phones the name and the difference move to a second line. */}
      <span className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[5rem_minmax(0,1fr)_3.75rem_8.5rem]">
        <span className="max-sm:col-start-1 max-sm:row-start-1">{logo}</span>
        <span className="flex min-w-0 gap-x-1.5 gap-y-0.5 max-sm:col-span-2 max-sm:row-start-2 max-sm:flex-wrap sm:flex-col">
          <span className="font-semibold sm:truncate">{title}</span>
          <span className="font-normal text-muted-foreground sm:truncate">{detail}</span>
        </span>
        <span className="text-base font-semibold tabular-nums max-sm:col-start-2 max-sm:row-start-1 sm:text-right">{rate}</span>
        <span className="flex flex-col gap-0.5 text-right tabular-nums max-sm:contents">
          <span className="font-semibold max-sm:col-start-3 max-sm:row-start-1 max-sm:text-base">{sum}</span>
          {note ? (
            <span className="font-normal text-muted-foreground max-sm:col-start-3 max-sm:row-start-2 max-sm:self-start">{note}</span>
          ) : null}
        </span>
        {warning ? <span className="col-span-full font-normal text-warning">{warning}</span> : null}
      </span>
    </FieldLabel>
  )
}

/** Every bank side by side with the visitor's own result. Choosing one sets its published rate. */
export function DepositPicker({ value, labelledBy }: { value: Savings; labelledBy: string }) {
  const { tr, money, number } = useI18n()
  // An unfinished rate only affects the visitor's own row: the banks use their published rates.
  const ready = validInputs("savings", { ...value, rate: 0 })
  const rows = useMemo(() => (ready ? compareDeposits(value) : deposits.map((deposit) => ({ deposit, sum: NaN }))), [value, ready])
  const best = rows.find((row) => !premiumTooEarly(row.deposit, value.years))
  const chosen = depositById(value.bankId)?.id ?? "manual"
  const own = chosen === "manual"

  return (
    <RadioGroup
      aria-labelledby={labelledBy}
      className="-mx-3 w-auto gap-1"
      value={chosen}
      onValueChange={(bankId) => savingsStore.set({ bankId, rate: depositById(bankId)?.rate ?? value.rate })}
    >
      {rows.map(({ deposit, sum }) => {
        const early = premiumTooEarly(deposit, value.years)
        const behind = Math.round((best?.sum ?? NaN) - sum)
        return (
          <Option
            key={deposit.id}
            value={deposit.id}
            logo={<CompanyLogo name={deposit.bank} size="sm" />}
            title={depositTitle(deposit)}
            detail={depositProduct(deposit) ?? tr("Мемлекет сыйлығымен", "С премией государства", "With a state premium")}
            rate={`${number(deposit.rate, 2)}%`}
            sum={money(sum)}
            note={
              !ready || early ? null : behind > 0 ? (
                <>
                  <span className="sr-only">{tr("Ең көбінен аз: ", "Меньше лучшего на ", "Less than the best by ")}</span>
                  <span aria-hidden>−</span>
                  {money(behind)}
                </>
              ) : (
                <span className="font-medium text-success">{tr("Ең көп", "Больше всего", "Highest")}</span>
              )
            }
            warning={
              early
                ? tr(
                    "Сыйлық кемінде 3 жыл жинағанда беріледі",
                    "Премия полагается, если копить от 3 лет",
                    "The premium needs at least 3 years of saving"
                  )
                : undefined
            }
          />
        )
      })}
      <Option
        value="manual"
        title={tr("Өз мөлшерлемем", "Своя ставка", "My own rate")}
        detail={
          own
            ? tr("Төменде өзгертіңіз", "Измените её ниже", "Change it below")
            : tr("Басқа банк немесе депозит", "Другой банк или депозит", "Another bank or deposit")
        }
        rate={own && Number.isFinite(value.rate) ? `${number(value.rate, 2)}%` : ""}
        sum={own && validInputs("savings", value) ? money(savingsResult(value).balance) : ""}
      />
    </RadioGroup>
  )
}

/** Conditions, date checked and sources of the chosen deposit. Renders nothing for an own rate. */
export function DepositInfo({ value, premium }: { value: Savings; premium: number }) {
  const { t, tr, number, money, pick, date } = useI18n()
  const deposit = depositById(value.bankId)
  if (!deposit) return null
  const [day, month, year] = DEPOSITS_CHECKED.split(".").map(Number)
  const facts = [
    [t("nominalRate"), `${number(deposit.rate, 2)}%`],
    ...(deposit.effective ? [[t("effectiveRate"), `${number(deposit.effective, 2)}%`]] : []),
    ...(deposit.premium ? [[tr("Мемлекет сыйлығы", "Премия государства", "State premium"), money(premium)]] : []),
  ]
  const link = "inline-flex min-h-11 items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-muted p-5 text-sm">
      <div className="flex items-center gap-3">
        <CompanyLogo name={deposit.bank} />
        <span className="font-semibold">{deposit.bank}</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {facts.map(([label, text]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold tabular-nums">{text}</dd>
          </div>
        ))}
      </dl>
      <p>{pick(deposit.note)}</p>
      {value.rate !== deposit.rate ? (
        <Alert>
          <AlertDescription>
            {tr(
              "Мөлшерлеме өзгертілді, бұл банктің жарияланған мөлшерлемесі емес.",
              "Ставка изменена, это не опубликованная ставка банка.",
              "The rate was edited and is not the bank’s published one."
            )}
          </AlertDescription>
        </Alert>
      ) : null}
      {deposit.premium ? (
        <p className="text-muted-foreground">
          {tr(
            "Мұнда тек жинақ сомасы салыстырылған, банктің ипотекасы есепке кірмейді.",
            "Здесь сравнивается только сумма накоплений, ипотека этого банка не учтена.",
            "Only the savings are compared here; this bank’s mortgage is not included."
          )}{" "}
          <Link to="/matcher" className="font-medium text-primary underline-offset-4 hover:underline">
            {tr("Ипотеканы іріктеу", "Подобрать ипотеку", "Match a mortgage")}
          </Link>
        </p>
      ) : (
        <p className="text-muted-foreground">
          {tr(
            "Бұл 12 айлық мөлшерлеме. Депозит ұзартылғанда банк оны өзгертуі мүмкін.",
            "Ставка для срока 12 месяцев. При продлении банк может её изменить.",
            "This is a 12-month rate. The bank may change it on renewal."
          )}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-5">
        <span className="text-muted-foreground">
          {tr("Тексерілді:", "Проверено:", "Checked:")} {date(new Date(year, month - 1, day).getTime())}
        </span>
        <a href={deposit.url} target="_blank" rel="noopener noreferrer" className={link}>
          {t("source")}
          <ExternalLinkIcon className="size-3.5" aria-hidden />
        </a>
        {deposit.via ? (
          <a href={deposit.via} target="_blank" rel="noopener noreferrer" className={link}>
            BankInfo
            <ExternalLinkIcon className="size-3.5" aria-hidden />
          </a>
        ) : null}
      </div>
    </div>
  )
}
