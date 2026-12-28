import { createStore } from "@/lib/store"

const KEY = "adminToken"
const store = createStore<{ status: "checking" | "in" | "out"; owner: string; notice: string | null }>({
  status: "checking",
  owner: "",
  notice: null,
})
export const useOwner = store.use

/** The owner key lives only in this browser tab. */
function savedToken() {
  try {
    return sessionStorage.getItem(KEY) ?? ""
  } catch {
    return ""
  }
}
function keepToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(KEY, token)
    else sessionStorage.removeItem(KEY)
  } catch {
    // Without storage the owner signs in again after a reload.
  }
}
const send = (path: string, method = "GET", data?: unknown, token = savedToken()) =>
  fetch(path, {
    method,
    headers: { ...(method === "GET" ? {} : { "Content-Type": "application/json" }), ...(token ? { "x-admin-token": token } : {}) },
    body: data === undefined ? undefined : JSON.stringify(data),
  }).catch(() => {
    throw new Error("Не удалось подключиться к серверу.")
  })

async function checked(response: Response) {
  if (response.ok) return response
  if (response.status === 401) {
    const notice = "Сессия завершилась. Войдите снова."
    // The panel closes together with its forms, so the sign-in form repeats the reason.
    store.set({ status: "out", owner: "", notice })
    throw new Error(notice)
  }
  const result = (await response.json().catch(() => ({}))) as { error?: string }
  throw new Error(result.error || "Ошибка запроса.")
}

export const adminRequest = async <T = unknown>(path: string, method: "POST" | "PUT" | "DELETE", data: unknown = {}) =>
  (await checked(await send(path, method, data))).json() as Promise<T>
export type UserStats = { total: number; today: number; week: number }
export const adminStats = async () => (await checked(await send("/api/admin/stats"))).json() as Promise<UserStats>
export type SiteUser = { firstName: string; lastName: string; login: string; createdAt: number }
export const adminUsers = async () => ((await (await checked(await send("/api/admin/users"))).json()) as { users: SiteUser[] }).users
/** A plain link cannot carry the owner key, so the file is requested here and handed over as a Blob. */
export const adminExport = async () => (await checked(await send("/api/admin/export"))).blob()

export async function checkOwner() {
  try {
    const response = await send("/api/me")
    if (response.status === 401) return store.set({ status: "out" })
    if (!response.ok) throw new Error("Не удалось подключиться к серверу.")
    const { username } = (await response.json()) as { username: string }
    store.set({ status: "in", owner: username, notice: null })
  } catch (error) {
    store.set({ status: "out", notice: errorMessage(error) })
  }
}
export async function signInOwner(token: string) {
  // A header can only hold Latin characters, and so can a valid key.
  const response = /^[\x21-\x7e]+$/.test(token) ? await send("/api/me", "GET", undefined, token) : null
  if (!response?.ok) throw new Error("Неверный ключ.")
  const { username } = (await response.json()) as { username: string }
  keepToken(token)
  store.set({ status: "in", owner: username, notice: null })
}
export function signOutOwner() {
  keepToken(null)
  store.set({ status: "out", owner: "", notice: null })
}
export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Ошибка запроса.")
