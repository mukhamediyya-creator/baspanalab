import { lazy, Suspense, useEffect, useLayoutEffect, ViewTransition } from "react"
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router"
import { toast } from "sonner"
import { ErrorBoundary } from "@/components/shell/error-boundary"
import { Footer } from "@/components/shell/footer"
import { Header } from "@/components/shell/header"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { loadAccount } from "@/lib/account"
import { I18nProvider, useI18n, type Lang } from "@/lib/i18n"
import { readSharedPlan } from "@/lib/plans"

const Home = lazy(() => import("@/pages/home"))
const Homes = lazy(() => import("@/pages/homes"))
const Matcher = lazy(() => import("@/pages/matcher"))
const Budget = lazy(() => import("@/pages/budget"))
const Savings = lazy(() => import("@/pages/savings"))
const Rent = lazy(() => import("@/pages/rent"))
const AstanaMap = lazy(() => import("@/pages/astana-map"))
const Listings = lazy(() => import("@/pages/listings"))
const Prices = lazy(() => import("@/pages/prices"))
const Gbg = lazy(() => import("@/pages/gbg"))
const GbgProject = lazy(() => import("@/pages/gbg-project"))
const Nak = lazy(() => import("@/pages/nak"))
const Development = lazy(() => import("@/pages/development"))
const Developers = lazy(() => import("@/pages/developers"))
const Developer = lazy(() => import("@/pages/developer"))
const ForDevelopers = lazy(() => import("@/pages/for-developers"))
const Compare = lazy(() => import("@/pages/compare"))
const Scenarios = lazy(() => import("@/pages/scenarios"))
const Account = lazy(() => import("@/pages/account"))
const Legal = lazy(() => import("@/pages/legal"))
const Admin = lazy(() => import("@/pages/admin"))
const NotFound = lazy(() => import("@/pages/not-found"))

function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-12 pb-20 sm:px-6" aria-hidden>
      <Skeleton className="h-12 w-2/3 max-w-xl" />
      <Skeleton className="h-6 w-1/2 max-w-md" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-4xl" />
        <Skeleton className="h-96 rounded-4xl" />
      </div>
    </div>
  )
}

/** Opens plans shared by link and puts every new page at its top. */
function useNavigationEffects() {
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()
  const { setLang, tr } = useI18n()
  // Before paint, so that the new page is already at its top when the page transition pictures it.
  useLayoutEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" })
  }, [pathname, hash])
  useEffect(() => {
    const shared = readSharedPlan(hash)
    if (!shared) return
    if (shared === "invalid") {
      toast.error(tr("Сілтемедегі жоспар бүлінген.", "План в ссылке повреждён.", "The plan in this link is damaged."))
      void navigate(pathname, { replace: true })
      return
    }
    if (shared.lang === "kk" || shared.lang === "ru" || shared.lang === "en") setLang(shared.lang as Lang)
    toast.success(tr("Сілтемедегі жоспар ашылды", "План из ссылки открыт", "Shared plan opened"))
    void navigate(shared.path, { replace: true })
  }, [hash, navigate, pathname, setLang, tr])
}

function Shell() {
  const { tr } = useI18n()
  const { pathname } = useLocation()
  useNavigationEffects()
  useEffect(() => void loadAccount(), [])
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#content"
        className="sr-only z-50 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        {tr("Мазмұнға өту", "К содержанию", "Skip to content")}
      </a>
      <Header />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        <ErrorBoundary
          key={pathname}
          title={tr("Бет ашылмады", "Страница не открылась", "The page did not open")}
          text={tr(
            "Сайт жаңарған болуы мүмкін. Бетті қайта жүктеңіз.",
            "Возможно, сайт обновился. Перезагрузите страницу.",
            "The site may have been updated. Reload the page."
          )}
          action={tr("Қайта жүктеу", "Перезагрузить", "Reload")}
        >
          {/* The old page leaves and the new one rises in (see index.css); the header stays where it is. */}
          {/* The loading outline only leaves: rising twice, outline then page, would double the wait. */}
          <Suspense
            fallback={
              <ViewTransition enter="none" exit="page-exit" default="none">
                <div>
                  <Loading />
                </div>
              </ViewTransition>
            }
          >
            <ViewTransition enter="page-enter" exit="page-exit" default="none">
              <div>
                <Outlet />
              </div>
            </ViewTransition>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  )
}

export function App() {
  return (
    <I18nProvider>
      <TooltipProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Home />} />
              <Route path="homes" element={<Homes />} />
              <Route path="matcher" element={<Matcher />} />
              <Route path="budget" element={<Budget />} />
              <Route path="savings" element={<Savings />} />
              <Route path="rent" element={<Rent />} />
              <Route path="astana-map" element={<AstanaMap />} />
              <Route path="listings" element={<Listings />} />
              <Route path="prices" element={<Prices />} />
              <Route path="gbg" element={<Gbg />} />
              <Route path="gbg/:slug" element={<GbgProject />} />
              <Route path="nak" element={<Nak />} />
              <Route path="zhk/:slug" element={<Development />} />
              <Route path="developers" element={<Developers />} />
              <Route path="developers/:slug" element={<Developer />} />
              <Route path="for-developers" element={<ForDevelopers />} />
              <Route path="compare" element={<Compare />} />
              <Route path="scenarios" element={<Scenarios />} />
              <Route path="account" element={<Account />} />
              <Route path="privacy" element={<Legal kind="privacy" />} />
              <Route path="terms" element={<Legal kind="terms" />} />
              <Route path="admin" element={<Admin />} />
              <Route path="plan" element={<Navigate to="/matcher" replace />} />
              <Route path="calculator" element={<Navigate to="/budget" replace />} />
              <Route path="dashboard" element={<Navigate to="/" replace />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
          <Toaster />
        </BrowserRouter>
      </TooltipProvider>
    </I18nProvider>
  )
}
