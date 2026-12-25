import { useState } from "react"
import { toast } from "sonner"
import { TextField, useFocusInvalid } from "@/components/account/fields"
import { adminRequest, errorMessage } from "@/components/admin/api"
import { NumberField } from "@/components/shared/number-field"
import { SectionTitle } from "@/components/shared/page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { PriceRow } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

const LIMIT = 100_000_000
const valid = (price: number) => Number.isInteger(price) && price >= 1 && price <= LIMIT
const COLUMNS = [
  { key: "new_price", title: "Новое жильё, ₸ за m²", short: "Новое" },
  { key: "resale_price", title: "Вторичное жильё, ₸ за m²", short: "Вторичное" },
] as const

/** Remount with a new key when the saved prices change. */
export function AdminPrices({ prices, period, onChanged }: { prices: PriceRow[]; period: string; onChanged: () => Promise<void> }) {
  const { number } = useI18n()
  const [rows, setRows] = useState(prices)
  const [month, setMonth] = useState(period)
  const [busy, setBusy] = useState(false)
  const [failures, setFailures] = useState(0)
  const form = useFocusInvalid(failures)
  const changed = month !== period || rows.some((row, index) => COLUMNS.some(({ key }) => !Object.is(row[key], prices[index][key])))

  async function submit() {
    if (busy) return
    if (rows.some((row) => COLUMNS.some(({ key }) => !valid(row[key])))) {
      setFailures((count) => count + 1)
      toast.error("Проверьте цены, отмеченные красным.")
      return
    }
    setBusy(true)
    try {
      await adminRequest("/api/admin/prices", "PUT", {
        prices: rows.map(({ city, new_price, resale_price }) => ({ city, new_price, resale_price })),
        pricesPeriod: month,
      })
      toast.success("Цены сохранены.")
      await onChanged()
    } catch (reason) {
      toast.error(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <SectionTitle
        title="Цены за 1 m²"
        description="Укажите среднюю стоимость 1 m², а не цену квартиры. Стоимость квартиры сайт считает по площади, которую вводит посетитель."
      />
      <form
        ref={form}
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <TextField
          label="Месяц данных"
          type="month"
          className="max-w-60"
          value={month}
          onChange={setMonth}
          required
          min="2000-01"
          max="2100-12"
          pattern="\d{4}-(0[1-9]|1[0-2])"
          placeholder="2026-10"
        />
        <Table>
          <TableHeader className="max-md:hidden">
            <TableRow className="hover:bg-transparent">
              <TableHead>Город</TableHead>
              {COLUMNS.map(({ key, title }) => (
                <TableHead key={key}>{title}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={row.city} className="hover:bg-transparent max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:py-3">
                <TableCell className="text-base font-medium max-md:col-span-2 max-md:px-0 max-md:py-1">{row.city}</TableCell>
                {COLUMNS.map(({ key, short }) => {
                  const before = prices[index][key]
                  return (
                    <TableCell key={key} className="align-top whitespace-normal max-md:px-0 max-md:py-1">
                      <NumberField
                        className="md:[&>[data-slot=field-label]]:sr-only"
                        label={`${short}, ${row.city}`}
                        money
                        unit="₸"
                        value={row[key]}
                        onChange={(price) =>
                          setRows((current) => current.map((item) => (item.city === row.city ? { ...item, [key]: price } : item)))
                        }
                        error={valid(row[key]) ? undefined : `Целое число от 1 до ${number(LIMIT)}`}
                        description={Object.is(row[key], before) ? undefined : `Было ${number(before)}`}
                      />
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background py-4">
          <Button type="submit" className="h-12 px-6 text-base" disabled={busy}>
            {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
            Сохранить цены
          </Button>
          {changed ? (
            <>
              <Button
                type="button"
                variant="ghost"
                className="h-11 px-4"
                disabled={busy}
                onClick={() => {
                  setRows(prices)
                  setMonth(period)
                }}
              >
                Вернуть как было
              </Button>
              <Badge className="h-7 bg-warning-soft px-3 text-sm text-warning">Есть несохранённые изменения</Badge>
            </>
          ) : null}
        </div>
      </form>
    </section>
  )
}
