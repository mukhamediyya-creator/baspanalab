import { useEffect, useState } from "react"
import { adminUsers, errorMessage, type SiteUser } from "@/components/admin/api"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const when = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Almaty" })

/** Who has made an account. Personal data: shown to the owner, never exported. */
export function AdminUsers() {
  const [users, setUsers] = useState<SiteUser[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let gone = false
    adminUsers().then(
      (next) => !gone && setUsers(next),
      (reason) => !gone && setError(errorMessage(reason))
    )
    return () => {
      gone = true
    }
  }, [])
  if (error)
    return (
      <p role="status" className="text-destructive">
        Не удалось получить список: {error}
      </p>
    )
  if (!users) return <Skeleton className="h-48 rounded-4xl" />
  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-2xl flex-col gap-1">
        <h2 className="text-2xl font-semibold tracking-tight">Зарегистрированные люди</h2>
        <p className="text-sm text-muted-foreground">Это личные данные: не пересылайте список и не делитесь снимками экрана.</p>
      </div>
      {users.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Имя</TableHead>
              <TableHead>Email или ник</TableHead>
              <TableHead>Регистрация</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.login}>
                <TableCell className="font-medium">{`${user.firstName} ${user.lastName}`.trim() || "—"}</TableCell>
                <TableCell>{user.login}</TableCell>
                <TableCell className="tabular-nums">{when.format(user.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className="text-muted-foreground">Пока никто не зарегистрировался.</p>
      )}
    </div>
  )
}
