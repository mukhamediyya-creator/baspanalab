import { DownloadIcon, LogOutIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { adminExport, checkOwner, errorMessage, signOutOwner, useOwner } from "@/components/admin/api"
import { AdminListings } from "@/components/admin/listings"
import { AdminLogin } from "@/components/admin/login"
import { AdminPrices } from "@/components/admin/prices"
import { AdminProjects } from "@/components/admin/projects"
import { UserCount } from "@/components/admin/user-count"
import { AdminUsers } from "@/components/admin/users"
import { LoadError } from "@/components/shared/load-error"
import { Page, PageHeader } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useContent } from "@/lib/content"

// Panels stay mounted, so unsaved prices survive a look at another tab.
const PANEL = "pt-6 text-base data-[state=inactive]:hidden"

function Dashboard() {
  const { data, failed, retry } = useContent()
  if (!data) return failed ? <LoadError onRetry={() => void retry()} /> : <Skeleton className="h-96 rounded-4xl" />
  return (
    <Tabs defaultValue="projects">
      <UserCount />
      <TabsList className="w-full max-w-lg group-data-horizontal/tabs:h-12">
        <TabsTrigger value="projects">Комплексы</TabsTrigger>
        <TabsTrigger value="prices">Цены</TabsTrigger>
        <TabsTrigger value="listings">Квартиры</TabsTrigger>
        <TabsTrigger value="users">Люди</TabsTrigger>
      </TabsList>
      <TabsContent value="projects" forceMount className={PANEL}>
        <AdminProjects projects={data.projects} onChanged={retry} />
      </TabsContent>
      <TabsContent value="prices" forceMount className={PANEL}>
        <AdminPrices
          key={JSON.stringify([data.pricesPeriod, data.prices])}
          prices={data.prices}
          period={data.pricesPeriod}
          onChanged={retry}
        />
      </TabsContent>
      <TabsContent value="listings" forceMount className={PANEL}>
        <AdminListings listings={data.listings ?? []} cities={data.prices.map((row) => row.city)} onChanged={retry} />
      </TabsContent>
      {/* Mounted only when opened, so names are fetched only when the owner asks for them. */}
      <TabsContent value="users" className="pt-6 text-base">
        <AdminUsers />
      </TabsContent>
    </Tabs>
  )
}

/** Owner's page. Its interface is in Russian only, as before. */
export default function Admin() {
  const { status, owner, notice } = useOwner()
  const [exporting, setExporting] = useState(false)
  useEffect(() => void checkOwner(), [])

  async function save() {
    setExporting(true)
    try {
      const url = URL.createObjectURL(await adminExport())
      const link = Object.assign(document.createElement("a"), { href: url, download: "baspana-data.json" })
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div lang="ru">
      <Page>
        <PageHeader
          title="Управление сайтом"
          description={
            status === "in"
              ? `${owner}. После сохранения посетители увидят изменения при открытии страницы.`
              : "Проекты, цены по городам и каталог квартир."
          }
        >
          {status === "in" ? (
            <>
              <Button variant="outline" className="h-11 px-4" disabled={exporting} onClick={() => void save()}>
                {exporting ? <Spinner data-icon="inline-start" aria-hidden /> : <DownloadIcon data-icon="inline-start" />}
                Экспорт данных
              </Button>
              <Button variant="ghost" className="h-11 px-4" onClick={signOutOwner}>
                <LogOutIcon data-icon="inline-start" />
                Выйти
              </Button>
            </>
          ) : null}
        </PageHeader>
        {status === "checking" ? (
          <Skeleton className="h-80 max-w-md rounded-4xl" />
        ) : status === "in" ? (
          <Dashboard />
        ) : (
          <AdminLogin notice={notice} />
        )}
      </Page>
    </div>
  )
}
