import { BookmarkIcon, MapPinIcon, UserRoundIcon } from "lucide-react"
import { useNavigate } from "react-router"
import { CompanyLogo } from "@/components/shared/company"
import { COMPANIES, HOME, MARKET, TOOLS } from "@/components/shell/nav"
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { bankPreset, banks } from "@/core/banks.js"
import { bankNameById } from "@/core/companies.js"
import { mortgageStore, placeStore, type Mortgage } from "@/lib/calc"
import { useContent } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

/** Loaded the first time someone opens the search. */
export default function CommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { tr, pick, translate, compact } = useI18n()
  const navigate = useNavigate()
  const { data } = useContent()

  const run = (action: () => void) => () => {
    onOpenChange(false)
    action()
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title={tr("Іздеу", "Поиск", "Search")}
      description={tr("Бет, банк немесе қала", "Страница, банк или город", "Page, bank or city")}
    >
      <Command>
        <CommandInput placeholder={tr("Бет, банк немесе қала…", "Страница, банк или город…", "Page, bank or city…")} />
        <CommandList>
          <CommandEmpty>
            {tr(
              "Ештеңе табылмады. Басқаша жазып көріңіз.",
              "Ничего не найдено. Попробуйте другое слово.",
              "Nothing found. Try another word."
            )}
          </CommandEmpty>
          <CommandGroup heading={tr("Беттер", "Страницы", "Pages")}>
            {[HOME, ...TOOLS, ...MARKET, ...COMPANIES].map((item) => (
              <CommandItem key={item.to} value={item.label.join(" ")} onSelect={run(() => navigate(item.to))}>
                <item.icon />
                {pick(item.label)}
              </CommandItem>
            ))}
            <CommandItem value="Сценарийлерім Мои сценарии Saved plans" onSelect={run(() => navigate("/scenarios"))}>
              <BookmarkIcon />
              {tr("Сценарийлерім", "Мои сценарии", "Saved plans")}
            </CommandItem>
            <CommandItem value="Жеке кабинет Личный кабинет Account" onSelect={run(() => navigate("/account"))}>
              <UserRoundIcon />
              {tr("Жеке кабинет", "Личный кабинет", "My account")}
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading={tr("Банк бағдарламасымен есептеу", "Рассчитать по программе банка", "Calculate with a bank programme")}>
            {banks.map((bank) => (
              <CommandItem
                key={bank.id}
                value={`${bank.name} ${bankNameById(bank.id)}`}
                onSelect={run(() => {
                  mortgageStore.set(bankPreset(bank.id, mortgageStore.get()) as Mortgage)
                  navigate("/budget")
                })}
              >
                <CompanyLogo name={bankNameById(bank.id) ?? bank.name} size="sm" />
                {bank.name}
              </CommandItem>
            ))}
          </CommandGroup>
          {data ? (
            <CommandGroup heading={tr("Қаладағы ауданды көру", "Сколько метров в городе", "Area by city")}>
              {data.prices.map((row) => (
                <CommandItem
                  key={row.city}
                  value={`${row.city} ${translate(row.city)}`}
                  onSelect={run(() => {
                    placeStore.set({ city: row.city })
                    navigate("/budget#area")
                  })}
                >
                  <MapPinIcon />
                  {translate(row.city)}
                  <span className="ml-auto text-muted-foreground tabular-nums">{compact(row.new_price)} ₸/m²</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
