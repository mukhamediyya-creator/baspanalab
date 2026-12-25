import { useMemo } from "react"
import { Link } from "react-router"
import { monthlyFor, savingsResult } from "@/components/savings/deposit"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { BOUNDS, mortgageStore, validNumber, type Savings } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"

const SHARE = 20

/** Compares the savings with a 20% deposit on the home from the mortgage calculator. */
export function DownPaymentCheck({ value, result }: { value: Savings; result: ReturnType<typeof savingsResult> }) {
  const { tr, money, years, number } = useI18n()
  const { price } = mortgageStore.use()
  const valid = validNumber(price, BOUNDS.mortgage.price)
  const target = (price * SHARE) / 100
  const enough = result.balance >= target
  const needed = useMemo(() => (valid && !enough ? monthlyFor(target, value) : 0), [valid, enough, target, value])
  if (!valid) return null
  const share = Math.min(100, (result.balance / target) * 100)
  const reached = result.rows.find((row) => row.balance >= target)?.year ?? 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          <h2>{tr("Бастапқы жарнаға жете ме?", "Хватит ли на первый взнос?", "Is it enough for a down payment?")}</h2>
        </CardTitle>
        <CardDescription className="text-pretty">
          {tr(
            `Ипотека калькуляторындағы үй ${money(price)} тұрады, оның ${SHARE}% жарнасы ${money(target)}.`,
            `Жильё в ипотечном калькуляторе стоит ${money(price)}, взнос ${SHARE}% это ${money(target)}.`,
            `The home in the mortgage calculator costs ${money(price)}; a ${SHARE}% down payment is ${money(target)}.`
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Progress
          value={share}
          aria-label={tr("Жарнаның жиналған бөлігі", "Накопленная часть взноса", "Share of the down payment saved")}
        />
        {enough ? (
          <p className="text-base">
            <span className="font-semibold text-success">
              {reached === 0
                ? tr("Қазірдің өзінде жетеді.", "Хватает уже сейчас.", "You already have enough.")
                : tr(`${years(reached)}дан кейін жетеді.`, `Хватит через ${years(reached)}.`, `Enough in ${years(reached)}.`)}
            </span>{" "}
            {tr(
              `Мерзім соңында ${money(result.balance - target)} артық болады.`,
              `К концу срока останется ещё ${money(result.balance - target)}.`,
              `At the end of the term ${money(result.balance - target)} is left over.`
            )}
          </p>
        ) : (
          <p className="text-base">
            <span className="font-semibold text-warning">
              {tr(
                `${money(target - result.balance)} жетпейді, ${number(share)}% жиналады.`,
                `Не хватит ${money(target - result.balance)}, накопится ${number(share)}%.`,
                `${money(target - result.balance)} short: you reach ${number(share)}%.`
              )}
            </span>{" "}
            {tr(
              `${years(value.years)} ішінде жинау үшін айына ${money(needed)} салыңыз.`,
              `Чтобы успеть за ${years(value.years)}, откладывайте ${money(needed)} в месяц.`,
              `To get there in ${years(value.years)}, save ${money(needed)} a month.`
            )}
          </p>
        )}
      </CardContent>
      <CardFooter className="flex-wrap gap-2" data-print="hide">
        <Button asChild variant="secondary" size="lg" className="h-11">
          <Link to="/budget">{tr("Үй бағасын өзгерту", "Изменить цену жилья", "Change the home price")}</Link>
        </Button>
        <Button asChild variant="ghost" size="lg" className="h-11">
          <Link to="/prices">{tr("Қала бағалары", "Цены по городам", "City prices")}</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
