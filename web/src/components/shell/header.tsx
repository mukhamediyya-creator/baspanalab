import { BookmarkIcon, MenuIcon, SearchIcon, UserRoundIcon } from "@/components/icons"
import { lazy, Suspense, useEffect, useState } from "react"
import { Link, NavLink, useLocation } from "react-router"
import { CompanyLogo } from "@/components/shared/company"
import { COMPANY_TOOLS, DEVELOPERS, HOME, MARKET, TOOLS, type NavItem } from "@/components/shell/nav"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useAccount } from "@/lib/account"
import { LANGS, useI18n, type Lang } from "@/lib/i18n"
import { usePlans } from "@/lib/plans"
import { cn } from "@/lib/utils"

const CommandMenu = lazy(() => import("@/components/shell/command-menu"))

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K"

export function Logo() {
  return (
    <Link
      to="/"
      className="flex shrink-0 items-center gap-2.5 rounded-lg text-xl font-bold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <img src="/favicon.svg" alt="" className="size-10" />
      <span>БаспанаLab</span>
    </Link>
  )
}

function MenuPanel({ items }: { items: NavItem[] }) {
  const { pick } = useI18n()
  const { pathname } = useLocation()
  return (
    <ul className="grid w-[34rem] grid-cols-2 gap-1">
      {items.map((item) => (
        <li key={item.to}>
          <NavigationMenuLink asChild active={pathname === item.to} className="items-start">
            <Link to={item.to}>
              <span className="flex flex-col gap-0.5">
                <span className="text-base font-semibold">{pick(item.label)}</span>
                <span className="text-muted-foreground">{pick(item.hint)}</span>
              </span>
            </Link>
          </NavigationMenuLink>
        </li>
      ))}
    </ul>
  )
}

/** Logos differ in width, so each stands in the same slot and the names line up. */
function DeveloperMark({ name }: { name: string }) {
  return (
    <span className="grid w-20 shrink-0 place-items-center">
      <CompanyLogo name={name} size="sm" />
    </span>
  )
}

function CompaniesPanel() {
  const { pathname } = useLocation()
  return (
    <div className="flex flex-col gap-1">
      <ul className="grid w-[34rem] grid-cols-2 gap-1 border-b pb-1">
        {DEVELOPERS.map((company) => (
          <li key={company.to}>
            <NavigationMenuLink asChild active={pathname === company.to} className="min-h-12 items-center gap-3">
              <Link to={company.to}>
                <DeveloperMark name={company.name} />
                <span className="font-semibold">{company.label}</span>
              </Link>
            </NavigationMenuLink>
          </li>
        ))}
      </ul>
      <MenuPanel items={COMPANY_TOOLS} />
    </div>
  )
}

function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang, tr } = useI18n()
  return (
    <ToggleGroup
      type="single"
      spacing={1}
      value={lang}
      onValueChange={(next) => next && setLang(next as Lang)}
      aria-label={tr("Тіл", "Язык", "Language")}
      className={className}
    >
      {LANGS.map((item) => (
        <ToggleGroupItem key={item.id} value={item.id} aria-label={item.name} className="h-9 min-w-9 px-2.5">
          {item.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function MobileMenu() {
  const { tr, pick } = useI18n()
  const [open, setOpen] = useState(false)
  const groups: [string, NavItem[]][] = [
    [tr("Құралдар", "Инструменты", "Tools"), TOOLS],
    [tr("Нарық", "Рынок", "Market"), MARKET],
    [tr("Компаниялар", "Компании", "Companies"), COMPANY_TOOLS],
  ]
  const row = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold hover:bg-muted",
      isActive && "bg-secondary text-secondary-foreground"
    )
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon-lg" className="size-11 lg:hidden" aria-label={tr("Мәзір", "Меню", "Menu")}>
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[min(22rem,90vw)] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{tr("Мәзір", "Меню", "Menu")}</SheetTitle>
          <SheetDescription className="sr-only">
            {tr("Сайт беттері мен тіл", "Страницы сайта и язык", "Site pages and language")}
          </SheetDescription>
        </SheetHeader>
        <nav className="flex flex-col gap-6 px-4 pb-8">
          {[["", [HOME]] as [string, NavItem[]], ...groups].map(([title, items]) => (
            <div key={title} className="flex flex-col gap-1">
              {title ? <span className="px-3 pb-1 text-sm text-muted-foreground">{title}</span> : null}
              {items === COMPANY_TOOLS
                ? DEVELOPERS.map((company) => (
                    <NavLink key={company.to} to={company.to} end onClick={() => setOpen(false)} className={row}>
                      <DeveloperMark name={company.name} />
                      {company.label}
                    </NavLink>
                  ))
                : null}
              {items.map((item) => (
                <NavLink key={item.to} to={item.to} end onClick={() => setOpen(false)} className={row}>
                  {pick(item.label)}
                </NavLink>
              ))}
            </div>
          ))}
          <LanguageToggle className="px-3" />
        </nav>
      </SheetContent>
    </Sheet>
  )
}

/** Whether the sky of the home page has scrolled away: then the tab becomes an ordinary bar, so nothing shows beside it. */
function useBelowSky(home: boolean) {
  const [below, setBelow] = useState(false)
  useEffect(() => {
    if (!home) return
    const check = () => {
      const sky = document.getElementById("sky")
      setBelow(!!sky && sky.getBoundingClientRect().bottom < 160)
    }
    check()
    window.addEventListener("scroll", check, { passive: true })
    return () => window.removeEventListener("scroll", check)
  }, [home])
  return home && below
}

export function Header() {
  const { tr } = useI18n()
  const home = useLocation().pathname === "/"
  const below = useBelowSky(home)
  // null until the first search, so its code is not loaded for people who never use it.
  const [searching, setSearching] = useState<boolean | null>(null)
  const { user } = useAccount()
  const plans = usePlans()
  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setSearching((open) => !open)
      }
    }
    document.addEventListener("keydown", toggle)
    return () => document.removeEventListener("keydown", toggle)
  }, [])
  return (
    <header
      className={cn("site-header sticky top-0 z-40 border-b bg-background", home && "header-tab")}
      data-below={below || undefined}
      data-print="hide"
    >
      <div className="mx-auto flex h-19 w-full max-w-7xl items-center gap-2 px-4 sm:px-6">
        <Logo />
        <NavigationMenu className="ml-4 max-lg:hidden" delayDuration={80}>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger className="bg-transparent">{tr("Құралдар", "Инструменты", "Tools")}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <MenuPanel items={TOOLS} />
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger className="bg-transparent">{tr("Нарық", "Рынок", "Market")}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <MenuPanel items={MARKET} />
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger className="bg-transparent">{tr("Компаниялар", "Компании", "Companies")}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <CompaniesPanel />
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
        <Button
          variant="outline"
          className={cn(
            "ml-auto h-11 justify-start bg-field px-3! font-normal text-muted-foreground max-xl:size-11 max-xl:justify-center max-xl:p-0!",
            home ? "w-44" : "w-52"
          )}
          onClick={() => setSearching(true)}
        >
          <SearchIcon data-icon="inline-start" />
          <span className="max-xl:sr-only">{tr("Іздеу…", "Поиск…", "Search…")}</span>
          <Kbd className="ml-auto max-xl:hidden">{SHORTCUT}</Kbd>
        </Button>
        <LanguageToggle className="max-lg:hidden" />
        <Button asChild variant="ghost" size="icon" className="relative size-11 max-sm:hidden">
          <Link to="/scenarios" aria-label={`${tr("Сценарийлерім", "Мои сценарии", "Saved plans")}: ${plans.length}`}>
            <BookmarkIcon />
            {plans.length ? <Badge className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]">{plans.length}</Badge> : null}
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-11 max-w-40 max-sm:size-11 max-sm:p-0!">
          <Link to="/account">
            <UserRoundIcon data-icon="inline-start" />
            <span className="truncate max-sm:sr-only">{user ? user.firstName || user.username : tr("Кіру", "Войти", "Sign in")}</span>
          </Link>
        </Button>
        <MobileMenu />
      </div>
      {searching === null ? null : (
        <Suspense>
          <CommandMenu open={searching} onOpenChange={setSearching} />
        </Suspense>
      )}
    </header>
  )
}
