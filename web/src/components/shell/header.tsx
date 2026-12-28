import { BookmarkIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon, UserRoundIcon } from "lucide-react"
import { lazy, Suspense, useEffect, useState } from "react"
import { Link, NavLink, useLocation } from "react-router"
import { COMPANIES, HOME, MARKET, TOOLS, type NavItem } from "@/components/shell/nav"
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
import { useTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

const CommandMenu = lazy(() => import("@/components/shell/command-menu"))

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K"

export function Logo() {
  return (
    <Link
      to="/"
      className="flex shrink-0 items-center gap-2.5 rounded-full text-lg font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <img src="/favicon.svg" alt="" className="size-9" />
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
          <NavigationMenuLink asChild active={pathname === item.to} className="items-start gap-3">
            <Link to={item.to}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                <item.icon className="size-5" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold">{pick(item.label)}</span>
                <span className="text-muted-foreground">{pick(item.hint)}</span>
              </span>
            </Link>
          </NavigationMenuLink>
        </li>
      ))}
    </ul>
  )
}

function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang, tr } = useI18n()
  return (
    <ToggleGroup
      type="single"
      size="sm"
      value={lang}
      onValueChange={(next) => next && setLang(next as Lang)}
      aria-label={tr("Тіл", "Язык", "Language")}
      className={className}
    >
      {LANGS.map((item) => (
        <ToggleGroupItem key={item.id} value={item.id} aria-label={item.name} className="font-semibold">
          {item.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function ThemeToggle({ className }: { className?: string }) {
  const { toggle } = useTheme()
  const { tr } = useI18n()
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      className={className}
      aria-label={tr("Қараңғы немесе жарық режим", "Тёмная или светлая тема", "Dark or light theme")}
      onClick={toggle}
    >
      <SunIcon className="dark:hidden" />
      <MoonIcon className="hidden dark:block" />
    </Button>
  )
}

function MobileMenu() {
  const { tr, pick } = useI18n()
  const [open, setOpen] = useState(false)
  const groups: [string, NavItem[]][] = [
    [tr("Құралдар", "Инструменты", "Tools"), TOOLS],
    [tr("Нарық", "Рынок", "Market"), MARKET],
    [tr("Компаниялар", "Компании", "Companies"), COMPANIES],
  ]
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="secondary" size="icon-lg" className="size-11 lg:hidden" aria-label={tr("Мәзір", "Меню", "Menu")}>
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
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-12 items-center gap-3 rounded-2xl px-3 font-medium hover:bg-muted",
                      isActive && "bg-secondary text-secondary-foreground"
                    )
                  }
                >
                  <item.icon className="size-5 shrink-0" aria-hidden />
                  {pick(item.label)}
                </NavLink>
              ))}
            </div>
          ))}
          <div className="flex items-center justify-between gap-3">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  )
}

export function Header() {
  const { tr } = useI18n()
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
    <header className="site-header sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl" data-print="hide">
      <div className="mx-auto flex h-18 w-full max-w-7xl items-center gap-2 px-4 sm:px-6">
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
                <MenuPanel items={COMPANIES} />
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
        <Button
          variant="secondary"
          className="ml-auto h-10 w-56 justify-start text-muted-foreground max-xl:size-11 max-xl:justify-center max-xl:p-0!"
          onClick={() => setSearching(true)}
        >
          <SearchIcon data-icon="inline-start" />
          <span className="max-xl:sr-only">{tr("Іздеу…", "Поиск…", "Search…")}</span>
          <Kbd className="ml-auto max-xl:hidden">{SHORTCUT}</Kbd>
        </Button>
        <LanguageToggle className="max-lg:hidden" />
        <ThemeToggle className="max-lg:hidden" />
        <Button asChild variant="ghost" size="icon" className="relative max-sm:hidden">
          <Link to="/scenarios" aria-label={`${tr("Сценарийлерім", "Мои сценарии", "Saved plans")}: ${plans.length}`}>
            <BookmarkIcon />
            {plans.length ? <Badge className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]">{plans.length}</Badge> : null}
          </Link>
        </Button>
        <Button asChild variant={user ? "secondary" : "default"} className="h-10 max-w-40 max-sm:size-11 max-sm:p-0!">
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
