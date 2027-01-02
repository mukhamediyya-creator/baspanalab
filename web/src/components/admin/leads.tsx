import { DownloadIcon, PhoneIcon, RefreshCwIcon, Trash2Icon } from "@/components/icons"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { adminGet, adminRequest, errorMessage } from "@/components/admin/api"
import { ConfirmDelete } from "@/components/admin/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type Status = "new" | "called" | "passed" | "deal" | "closed"
type Lead = {
  id: number
  kind: "flat" | "match" | "partner"
  name: string
  phone: string
  project: string
  rooms: number | null
  company: string
  page: string
  lang: string
  status: Status
  comment: string
  created_at: number
}
const STATUS: Record<Status, string> = {
  new: "Новая",
  called: "Позвонили",
  passed: "Передана застройщику",
  deal: "Сделка",
  closed: "Закрыта",
}
const KIND: Record<Lead["kind"], string> = { flat: "Квартира", match: "Любая квартира GBG", partner: "Застройщик" }
const when = (time: number) => new Date(time).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
const phoneText = (phone: string) => phone.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, "+7 $1 $2 $3 $4")

/** Spreadsheet programs run a cell that starts like a formula, so such a cell is made plain text. */
const cell = (value: string | number | null) => {
  const text = String(value ?? "")
  return `"${(/^[=+\-@\t]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`
}
function download(leads: Lead[]) {
  const rows = [
    ["Дата", "Что нужно", "Имя", "Телефон", "ЖК", "Комнат", "Компания", "Статус", "Заметка", "Страница"],
    ...leads.map((lead) => [
      new Date(lead.created_at).toLocaleString("ru-RU"),
      KIND[lead.kind],
      lead.name,
      phoneText(lead.phone),
      lead.project,
      lead.rooms,
      lead.company,
      STATUS[lead.status],
      lead.comment,
      lead.page,
    ]),
  ]
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + rows.map((row) => row.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" })
  )
  Object.assign(document.createElement("a"), { href: url, download: "zayavki-baspanalab.csv" }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function LeadCard({ lead, onChange, onDelete }: { lead: Lead; onChange: (patch: Partial<Lead>) => void; onDelete: () => void }) {
  const [comment, setComment] = useState(lead.comment)
  async function save(patch: Partial<Lead>) {
    const next = { status: lead.status, comment, ...patch }
    try {
      await adminRequest(`/api/admin/leads/${lead.id}`, "PUT", next)
      onChange(next)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  return (
    <Card>
      <CardContent className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm text-muted-foreground">
            {when(lead.created_at)}, {KIND[lead.kind].toLowerCase()}
          </p>
          <p className="text-lg font-semibold">
            {lead.name}
            {lead.company ? `, ${lead.company}` : ""}
          </p>
          <p>
            {[lead.project, lead.rooms ? `${lead.rooms}-комн.` : "", lead.lang === "ru" ? "" : `язык: ${lead.lang}`]
              .filter(Boolean)
              .join(", ")}
          </p>
          {lead.page ? (
            <p className="text-sm text-muted-foreground">
              Со страницы{" "}
              <a href={lead.page} className="underline underline-offset-4 hover:text-foreground">
                {lead.page}
              </a>
            </p>
          ) : null}
          <a
            href={`tel:${lead.phone}`}
            className="inline-flex h-11 items-center gap-2 self-start font-semibold text-primary tabular-nums hover:underline"
          >
            <PhoneIcon className="size-4" aria-hidden />
            {phoneText(lead.phone)}
          </a>
        </div>
        <div className="flex flex-col gap-2">
          <Select value={lead.status} onValueChange={(status) => void save({ status: status as Status })}>
            <SelectTrigger className="h-11! w-full" aria-label={`Статус заявки: ${lead.name}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {Object.entries(STATUS).map(([value, text]) => (
                  <SelectItem key={value} value={value}>
                    {text}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Input
            className="h-11"
            placeholder="Заметка"
            aria-label={`Заметка: ${lead.name}`}
            maxLength={500}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            onBlur={() => comment !== lead.comment && void save({ comment })}
          />
          <Button variant="ghost" className="h-11 self-end text-destructive" onClick={onDelete}>
            <Trash2Icon data-icon="inline-start" />
            Удалить
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/** Requests from the site: who asked, for which development, and what came of it. */
export function AdminLeads() {
  const [leads, setLeads] = useState<Lead[] | null>(null)
  /** When the last 30 days began, counted from the moment the list was loaded. */
  const [month, setMonth] = useState(0)
  const [failed, setFailed] = useState("")
  const [filter, setFilter] = useState<Status | "all">("all")
  const [doomed, setDoomed] = useState<Lead | null>(null)
  const load = useCallback(
    () =>
      adminGet<{ leads: Lead[] }>("/api/admin/leads").then(
        (data) => {
          setLeads(data.leads)
          setMonth(Date.now() - 30 * 864e5)
          setFailed("")
        },
        (error: unknown) => setFailed(errorMessage(error))
      ),
    []
  )
  useEffect(() => void load(), [load])
  if (!leads) return failed ? <p role="alert">{failed}</p> : <Skeleton className="h-64 rounded-4xl" />

  const recent = leads.filter((lead) => lead.created_at > month)
  const count = (status: Status) => leads.filter((lead) => lead.status === status).length
  const shown = leads.filter((lead) => filter === "all" || lead.status === filter)
  const counts = new Map<string, number>()
  for (const lead of recent) {
    const name = lead.project || KIND[lead.kind]
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  const byProject = [...counts].sort((a, b) => b[1] - a[1])
  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {[
          ["За 30 дней", recent.length],
          ["Новые", count("new")],
          ["Переданы застройщику", count("passed")],
          ["Сделки", count("deal")],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-3xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {byProject.length ? (
        <p className="text-muted-foreground">За 30 дней: {byProject.map(([name, total]) => `${name} ${total}`).join(", ")}</p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup
          type="single"
          variant="outline"
          size="lg"
          spacing={1}
          className="flex-wrap"
          value={filter}
          onValueChange={(next) => next && setFilter(next as Status | "all")}
          aria-label="Показать заявки"
        >
          {[["all", "Все"], ...Object.entries(STATUS)].map(([value, text]) => (
            <ToggleGroupItem key={value} value={value} className="h-11">
              {text}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex gap-2">
          <Button variant="outline" className="h-11" onClick={() => void load()}>
            <RefreshCwIcon data-icon="inline-start" />
            Обновить
          </Button>
          <Button variant="outline" className="h-11" disabled={!leads.length} onClick={() => download(leads)}>
            <DownloadIcon data-icon="inline-start" />
            Скачать для Excel
          </Button>
        </div>
      </div>
      {shown.length ? (
        <ul className="flex flex-col gap-3">
          {shown.map((lead) => (
            <li key={lead.id}>
              <LeadCard
                lead={lead}
                onChange={(patch) => setLeads((now) => now!.map((one) => (one.id === lead.id ? { ...one, ...patch } : one)))}
                onDelete={() => setDoomed(lead)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-muted-foreground">
          {leads.length
            ? "С таким статусом заявок нет."
            : "Заявок пока нет. Они появятся здесь, как только кто-то заполнит форму на сайте."}
        </p>
      )}
      {doomed ? (
        <ConfirmDelete
          title="Удалить заявку?"
          description={`${doomed.name}, ${phoneText(doomed.phone)}. Вернуть её будет нельзя.`}
          onClose={() => setDoomed(null)}
          onConfirm={async () => {
            await adminRequest(`/api/admin/leads/${doomed.id}`, "DELETE")
            setLeads((now) => now!.filter((one) => one.id !== doomed.id))
          }}
        />
      ) : null}
    </div>
  )
}
