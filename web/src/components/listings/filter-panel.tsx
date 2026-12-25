import { filterStore, validMax, MAX_PRICE, type HousingType, type ListingSort } from "@/components/listings/filters"
import { NumberField } from "@/components/shared/number-field"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const ALL = "all"

export function FilterPanel({ type, onType, cities }: { type: HousingType; onType: (type: HousingType) => void; cities: string[] }) {
  const { t, tr, number, translate } = useI18n()
  const { city, rooms, maxPrice, sort } = filterStore.use()
  const resale = type === "resale"
  return (
    <Card role="search" aria-label={tr("Баспананы сүзу", "Фильтр жилья", "Filter homes")}>
      <CardContent>
        <FieldGroup
          className={cn("grid items-start gap-5 sm:grid-cols-2", resale ? "lg:grid-cols-6" : "lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]")}
        >
          <Field className={cn(resale && "lg:col-span-3")}>
            <FieldTitle id="housing-type" className="leading-snug">
              {t("housingType")}
            </FieldTitle>
            <ToggleGroup
              type="single"
              variant="outline"
              value={type}
              onValueChange={(next) => next && onType(next as HousingType)}
              aria-labelledby="housing-type"
            >
              <ToggleGroupItem value="new" className="h-12 flex-1 text-base">
                {tr("Жаңа үйлер", "Новостройки", "New builds")}
              </ToggleGroupItem>
              <ToggleGroupItem value="resale" className="h-12 flex-1 text-base">
                {tr("Қайталама", "Вторичка", "Resale")}
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>
          <Field className={cn(resale && "lg:col-span-3")}>
            <FieldLabel htmlFor="housing-city">{t("city")}</FieldLabel>
            <Select value={city || ALL} onValueChange={(next) => filterStore.set({ city: next === ALL ? "" : next })}>
              <SelectTrigger id="housing-city" className="h-12! w-full text-base">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value={ALL}>{t("listingAllCities")}</SelectItem>
                  {cities.map((name) => (
                    <SelectItem key={name} value={name}>
                      {translate(name)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          {resale ? (
            <>
              <Field className="lg:col-span-2">
                <FieldTitle id="listing-rooms" className="leading-snug">
                  {t("listingRooms")}
                </FieldTitle>
                {/* Pressing the chosen number again removes the filter. */}
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={rooms}
                  onValueChange={(next) => filterStore.set({ rooms: next })}
                  aria-labelledby="listing-rooms"
                >
                  {["1", "2", "3", "4", "5"].map((count) => (
                    <ToggleGroupItem key={count} value={count} className="h-12 min-w-11 flex-1 px-0 text-base">
                      {count === "5" ? "5+" : count}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
              <NumberField
                className="lg:col-span-2"
                label={t("listingMaxPrice")}
                money
                unit="₸"
                value={maxPrice}
                placeholder={t("listingAny")}
                onChange={(next) => filterStore.set({ maxPrice: Number.isNaN(next) ? null : next })}
                error={
                  validMax(maxPrice)
                    ? undefined
                    : tr(
                        `1 мен ${number(MAX_PRICE)} ₸ аралығында жазыңыз`,
                        `Введите от 1 до ${number(MAX_PRICE)} ₸`,
                        `Enter 1 to ${number(MAX_PRICE)} ₸`
                      )
                }
              />
              <Field className="sm:col-span-2 lg:col-span-2">
                <FieldLabel htmlFor="listing-sort">{t("sort")}</FieldLabel>
                <Select value={sort} onValueChange={(next) => filterStore.set({ sort: next as ListingSort })}>
                  <SelectTrigger id="listing-sort" className="h-12! w-full text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="priceAsc">{t("lowFirst")}</SelectItem>
                      <SelectItem value="priceDesc">{t("highFirst")}</SelectItem>
                      <SelectItem value="areaDesc">{t("listingLargest")}</SelectItem>
                      <SelectItem value="recent">{t("listingRecent")}</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </>
          ) : null}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
