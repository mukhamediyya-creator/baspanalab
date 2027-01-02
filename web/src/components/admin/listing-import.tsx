import { ChevronDownIcon, CircleAlertIcon } from "@/components/icons"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { adminRequest, errorMessage } from "@/components/admin/api"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const FIELDS = ["city", "price", "area", "rooms", "floor", "floors", "source", "captured_at"] as const
type Row = Record<(typeof FIELDS)[number], unknown>
const MAX_BYTES = 131_072
const SHOWN = 5
const SAMPLE = `{
  "listings": [{
    "city": "Алматы",
    "price": 30000000,
    "area": 60,
    "rooms": 2,
    "floor": 3,
    "floors": 9,
    "source": "https://example.com/listing/123",
    "captured_at": "2026-11-21"
  }]
}`

async function readRows(file: File): Promise<Row[]> {
  if (file.size > MAX_BYTES) throw new Error("Файл должен быть не больше 128 КБ.")
  let json: unknown
  try {
    json = JSON.parse(await file.text())
  } catch {
    throw new Error("Файл не читается как JSON. Проверьте его формат.")
  }
  const list = (json as { listings?: unknown } | null)?.listings
  const complete = (row: unknown) =>
    !!row && typeof row === "object" && !Array.isArray(row) && FIELDS.every((key) => key === "floor" || key === "floors" || key in row)
  if (!Array.isArray(list) || !list.length || list.length > 100 || !list.every(complete))
    throw new Error("Ожидается объект с массивом listings от 1 до 100 записей.")
  return (list as Partial<Row>[]).map((row) => Object.fromEntries(FIELDS.map((key) => [key, row[key] ?? null])) as Row)
}

export function ListingImport({ onClose, onChanged }: { onClose: () => void; onChanged: () => Promise<void> }) {
  const [rows, setRows] = useState<Row[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const latest = useRef(0)

  async function choose(file: File | undefined) {
    // A slower first file must not replace the one chosen after it.
    const turn = ++latest.current
    setRows([])
    setError(null)
    if (!file) return
    try {
      const next = await readRows(file)
      if (turn === latest.current) setRows(next)
    } catch (reason) {
      if (turn === latest.current) setError(errorMessage(reason))
    }
  }
  async function send() {
    if (busy || !rows.length) return
    setBusy(true)
    setError(null)
    try {
      const { count } = await adminRequest<{ count: number }>("/api/admin/listings/import", "POST", { listings: rows })
      toast.success(`Импортировано записей: ${count}.`)
      await onChanged()
      onClose()
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent lang="ru" className="max-h-[calc(100svh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader className="pr-10">
          <DialogTitle className="text-xl">Импорт квартир из JSON</DialogTitle>
          <DialogDescription>
            До 100 записей за один раз. Запись с уже известной ссылкой обновится, остальные записи каталога останутся.
          </DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="listing-file">Файл с квартирами</FieldLabel>
          <Input
            id="listing-file"
            type="file"
            accept=".json,application/json"
            className="h-12 py-2 file:mr-3"
            disabled={busy}
            onChange={(event) => void choose(event.target.files?.[0])}
          />
          <FieldDescription>Подходит и файл из «Экспорта данных». Не больше 128 КБ.</FieldDescription>
        </Field>
        {rows.length ? (
          <div className="flex flex-col gap-3" role="status">
            <p className="font-medium">Готово к импорту записей: {rows.length}. Поля будут проверены при импорте.</p>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Город</TableHead>
                  <TableHead>Комнат</TableHead>
                  <TableHead>m²</TableHead>
                  <TableHead className="text-right">Цена, ₸</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.slice(0, SHOWN).map((row, index) => (
                  <TableRow key={index}>
                    <TableCell className="whitespace-normal">{String(row.city)}</TableCell>
                    <TableCell>{String(row.rooms)}</TableCell>
                    <TableCell>{String(row.area)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {typeof row.price === "number" ? row.price.toLocaleString("en-US") : String(row.price)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {rows.length > SHOWN ? <p className="text-muted-foreground">Показаны первые {SHOWN}.</p> : null}
          </div>
        ) : null}
        {error ? (
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="-ml-3 h-11">
              Формат файла
              <ChevronDownIcon data-icon="inline-end" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-3 pt-2">
            <pre className="rounded-2xl bg-muted p-4 text-sm break-words whitespace-pre-wrap">{SAMPLE}</pre>
            <p className="text-muted-foreground">
              Город указывается как в таблице цен, на казахском. floor и floors можно оставить null. Дата означает дату сведений в
              источнике, а не проверку наличия.
            </p>
          </CollapsibleContent>
        </Collapsible>
        <DialogFooter>
          <Button type="button" variant="outline" className="h-11 px-4" disabled={busy} onClick={onClose}>
            Отмена
          </Button>
          <Button type="button" className="h-11 px-4" disabled={busy || !rows.length} onClick={() => void send()}>
            {busy ? <Spinner data-icon="inline-start" aria-hidden /> : null}
            Импортировать записи
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
