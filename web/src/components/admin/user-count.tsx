import { useEffect, useState } from "react"
import { adminStats, errorMessage, type UserStats } from "@/components/admin/api"
import { Card, CardContent } from "@/components/ui/card"

/** How many visitors have made an account. Read when the panel opens. */
export function UserCount() {
  const [stats, setStats] = useState<UserStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let gone = false
    adminStats().then(
      (next) => !gone && setStats(next),
      (reason) => !gone && setError(errorMessage(reason))
    )
    return () => {
      gone = true
    }
  }, [])
  const items = [
    ["Зарегистрировано всего", stats?.total],
    ["За 7 дней", stats?.week],
    ["Сегодня", stats?.today],
  ] as const
  return (
    <Card className="mb-4">
      <CardContent>
        {error ? (
          <p role="status" className="text-destructive">
            Не удалось получить число пользователей: {error}
          </p>
        ) : (
          <dl className="grid grid-cols-3 gap-4">
            {items.map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-3xl font-bold tabular-nums">{value ?? "…"}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  )
}
