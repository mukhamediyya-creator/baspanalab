import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { City } from "@/components/gbg/loan/programmes"
import { LOANS } from "@/core/gbg-loans.js"
import { useI18n } from "@/lib/i18n"

type Text = [kk: string, ru: string, en: string]
type Rate = { id: string; name: string; rate: Text; down: string; years: number; limit: number }
const LATER_RATE = "3.5–5%"

/** Percentages of the bank programmes GBG lists for this development. */
export function Rates({ programIds, city, titled }: { programIds: string[]; city: City; titled: boolean }) {
  const { tr, compact, years } = useI18n()
  const rows: Rate[] = [
    {
      id: "nauryz",
      name: "Наурыз",
      rate: ["7% не 9%", "7% или 9%", "7% or 9%"],
      down: "20%",
      years: 19,
      limit: LOANS.standard.limit[city],
    },
    { id: "nauryz-askeri", name: "Наурыз Әскери", rate: ["9%", "9%", "9%"], down: "20%", years: 19, limit: LOANS.askeri.limit[city] },
    { id: "svoi-dom-3070", name: "Свой дом 30/70", rate: ["8.5%-дан", "от 8.5%", "from 8.5%"], down: "30%", years: 25, limit: 200e6 },
    { id: "svoi-dom-5050", name: "Свой дом 50/50", rate: ["8.5%-дан", "от 8.5%", "from 8.5%"], down: "50%", years: 25, limit: 200e6 },
  ]
  const shown = rows.filter((row) => programIds.includes(row.id))
  if (!shown.length) return null
  return (
    <div className="flex flex-col gap-3">
      {titled ? (
        <h3 className="text-xl font-semibold">{tr("Бағдарламалар мен пайыздар", "Программы и проценты", "Programmes and rates")}</h3>
      ) : null}
      <Table className="max-w-4xl text-base">
        <TableHeader>
          <TableRow>
            <TableHead>{tr("Бағдарлама", "Программа", "Programme")}</TableHead>
            <TableHead>{tr("Жылдық пайыз", "Ставка в год", "Yearly rate")}</TableHead>
            <TableHead className="max-sm:hidden">{tr("Жарна", "Взнос", "Deposit")}</TableHead>
            <TableHead className="max-sm:hidden">{tr("Мерзімі", "Срок", "Term")}</TableHead>
            <TableHead className="text-right max-sm:hidden">{tr("Сомасы", "Сумма", "Amount")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((row) => {
            const down = tr(`${row.down}-дан`, `от ${row.down}`, `from ${row.down}`)
            const term = tr(`${row.years} жылға дейін`, `до ${years(row.years)}`, `up to ${years(row.years)}`)
            const limit = tr(`${compact(row.limit)} ₸ дейін`, `до ${compact(row.limit)} ₸`, `up to ${compact(row.limit)} ₸`)
            return (
              <TableRow key={row.id}>
                <TableCell className="align-top whitespace-normal">
                  <span className="font-semibold">{row.name}</span>
                  {/* On a phone the last three columns stand under the name instead of off the screen. */}
                  <span className="block text-sm text-muted-foreground sm:hidden">
                    {tr("жарна", "взнос", "deposit")} {down}
                    <br />
                    {term}
                    <br />
                    {limit}
                  </span>
                </TableCell>
                <TableCell className="align-top whitespace-normal tabular-nums">
                  <span className="font-semibold">{tr(...row.rate)}</span>
                  <span className="text-muted-foreground max-sm:block">
                    <span className="max-sm:hidden">, </span>
                    {tr(`кейін ${LATER_RATE}`, `потом ${LATER_RATE}`, `then ${LATER_RATE}`)}
                  </span>
                </TableCell>
                <TableCell className="align-top tabular-nums max-sm:hidden">{down}</TableCell>
                <TableCell className="align-top tabular-nums max-sm:hidden">{term}</TableCell>
                <TableCell className="text-right align-top tabular-nums max-sm:hidden">{limit}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
