import { HouseIcon, PlusIcon, UploadIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { TextField } from "@/components/account/fields"
import { adminRequest } from "@/components/admin/api"
import { ListingImport } from "@/components/admin/listing-import"
import { ConfirmDelete, EditorSheet, RowActions } from "@/components/admin/shared"
import { hostName, safeUrl } from "@/components/listings/utils"
import { NumberField } from "@/components/shared/number-field"
import { SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Listing } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Qyzylorda", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
const orNull = (value: number) => (Number.isFinite(value) ? value : null)

function ListingEditor({
  listing,
  cities,
  onClose,
  onSaved,
}: {
  listing: Listing | null
  cities: string[]
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [draft, setDraft] = useState({
    city: listing?.city ?? "",
    price: listing?.price ?? NaN,
    area: listing?.area ?? NaN,
    rooms: listing?.rooms ?? NaN,
    floor: listing?.floor ?? NaN,
    floors: listing?.floors ?? NaN,
    source: listing?.source ?? "",
    captured_at: listing?.captured_at ?? today(),
  })
  const set = (patch: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...patch }))
  return (
    <EditorSheet
      title={listing ? "Редактирование квартиры" : "Новая квартира"}
      description="Дата означает день, когда сведения взяты из источника."
      submitLabel="Сохранить квартиру"
      onClose={onClose}
      onSave={async () => {
        const row = {
          city: draft.city,
          price: orNull(draft.price),
          area: orNull(draft.area),
          rooms: orNull(draft.rooms),
          floor: orNull(draft.floor),
          floors: orNull(draft.floors),
          source: draft.source.trim(),
          captured_at: draft.captured_at,
        }
        await adminRequest(listing ? `/api/admin/listings/${listing.id}` : "/api/admin/listings", listing ? "PUT" : "POST", row)
        toast.success("Квартира сохранена на сайте.")
        await onSaved()
      }}
    >
      <Field>
        <FieldLabel htmlFor="listing-city">Город</FieldLabel>
        <Select value={draft.city} onValueChange={(city) => set({ city })}>
          <SelectTrigger id="listing-city" className="h-12! w-full text-base">
            <SelectValue placeholder="Выберите город" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {cities.map((city) => (
                <SelectItem key={city} value={city}>
                  {city}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <NumberField label="Цена" money unit="₸" required value={draft.price} onChange={(price) => set({ price })} />
      <div className="grid grid-cols-2 items-start gap-4">
        <NumberField label="Площадь" unit="m²" required value={draft.area} onChange={(area) => set({ area })} />
        <NumberField label="Комнат" required value={draft.rooms} onChange={(rooms) => set({ rooms })} />
        <NumberField label="Этаж" value={draft.floor} onChange={(floor) => set({ floor })} />
        <NumberField label="Этажей в доме" value={draft.floors} onChange={(floors) => set({ floors })} />
      </div>
      <TextField
        label="Ссылка на источник"
        type="url"
        required
        maxLength={2048}
        pattern="https://.+"
        title="Ссылка должна начинаться с https://"
        placeholder="https://"
        autoComplete="off"
        value={draft.source}
        onChange={(source) => set({ source })}
      />
      <TextField
        label="Дата данных"
        type="date"
        required
        min="2000-01-01"
        max="2099-12-31"
        value={draft.captured_at}
        onChange={(captured_at) => set({ captured_at })}
      />
    </EditorSheet>
  )
}

export function AdminListings({ listings, cities, onChanged }: { listings: Listing[]; cities: string[]; onChanged: () => Promise<void> }) {
  const { number, money } = useI18n()
  const [editing, setEditing] = useState<Listing | "new" | null>(null)
  const [removing, setRemoving] = useState<Listing | null>(null)
  const [importing, setImporting] = useState(false)
  const nameOf = (row: Listing) => `${row.city}, ${row.rooms} комн., ${number(row.area, 2)} m²`
  return (
    <section>
      <SectionTitle title="Каталог квартир" description={`Квартир в каталоге: ${listings.length}`}>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="h-11 px-4" onClick={() => setImporting(true)}>
            <UploadIcon data-icon="inline-start" />
            Импорт из JSON
          </Button>
          <Button className="h-11 px-4" onClick={() => setEditing("new")}>
            <PlusIcon data-icon="inline-start" />
            Добавить квартиру
          </Button>
        </div>
      </SectionTitle>
      {listings.length ? (
        <Table>
          <TableHeader className="max-md:hidden">
            <TableRow className="hover:bg-transparent">
              <TableHead>Квартира</TableHead>
              <TableHead className="text-right">Цена</TableHead>
              <TableHead>Дата данных</TableHead>
              <TableHead>Источник</TableHead>
              <TableHead>
                <span className="sr-only">Действия</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listings.map((row) => {
              const url = safeUrl(row.source)
              return (
                <TableRow key={row.id}>
                  <TableCell className="w-full whitespace-normal max-md:pl-0">
                    <span className="block text-base font-medium">{nameOf(row)}</span>
                    <span className="block text-muted-foreground tabular-nums md:hidden">
                      {money(row.price)}, {row.captured_at}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums max-md:hidden">{money(row.price)}</TableCell>
                  <TableCell className="tabular-nums max-md:hidden">{row.captured_at}</TableCell>
                  <TableCell className="max-md:hidden">
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {hostName(url)}
                      </a>
                    ) : (
                      "Нет ссылки https"
                    )}
                  </TableCell>
                  <TableCell className="px-0">
                    <RowActions name={nameOf(row)} onEdit={() => setEditing(row)} onDelete={() => setRemoving(row)} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HouseIcon />
            </EmptyMedia>
            <EmptyTitle>Записей пока нет</EmptyTitle>
            <EmptyDescription>Добавьте квартиру или импортируйте JSON.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {editing ? (
        <ListingEditor listing={editing === "new" ? null : editing} cities={cities} onClose={() => setEditing(null)} onSaved={onChanged} />
      ) : null}
      {importing ? <ListingImport onClose={() => setImporting(false)} onChanged={onChanged} /> : null}
      {removing ? (
        <ConfirmDelete
          title="Удалить квартиру из каталога?"
          description={`${nameOf(removing)}, ${money(removing.price)}. Вернуть запись можно будет, только введя данные заново.`}
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await adminRequest(`/api/admin/listings/${removing.id}`, "DELETE")
            toast.success("Квартира удалена.")
            await onChanged()
          }}
        />
      ) : null}
    </section>
  )
}
