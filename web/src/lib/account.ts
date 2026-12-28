import { MATCHER_DEFAULTS } from "@/core/matcher-engine.js"
import { matcherStore, type MatcherProfile } from "@/lib/calc"
import { setPlanOwner, syncPlans } from "@/lib/plans"
import { createStore } from "@/lib/store"

export type Profile = { income?: number; savings?: number; age?: number; city?: string; marital?: string }
export type User = { username: string; hasPassword: boolean; firstName: string; lastName: string; createdAt: number; profile: Profile }

// googleClientId stays null until the site owner sets one up; the Google button is hidden without it.
const store = createStore<{ user: User | null; loaded: boolean; googleClientId: string | null }>({
  user: null,
  loaded: false,
  googleClientId: null,
})
export const useAccount = store.use

/** Error codes the server returns: email, password, name, consent, taken, credentials, google, password-account, limit, session, profile:*. */
export class AccountError extends Error {}

async function request(path: string, method = "GET", body?: object): Promise<User | null> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      credentials: "same-origin",
      ...(method === "GET" ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) }),
    })
  } catch {
    throw new AccountError("network")
  }
  const data = (await response.json().catch(() => ({}))) as { user?: User | null; error?: string; googleClientId?: string | null }
  if (data.googleClientId !== undefined) store.set({ googleClientId: data.googleClientId })
  if (!response.ok) {
    if (data.error === "session") setUser(null)
    throw new AccountError(data.error ?? "network")
  }
  return data.user ?? null
}

// One person's numbers must not stay on screen for the next person on a shared computer.
let applied = "null"
const FIELDS = { income: "income", savings: "downPayment", age: "age", city: "city", marital: "marital" } as const
function applyProfile(user: User | null) {
  const signature = JSON.stringify(user ? [user.username, user.profile] : null)
  if (signature === applied) return
  const defaults = MATCHER_DEFAULTS as unknown as MatcherProfile
  const next = { ...matcherStore.get().profile } as Record<string, unknown>
  const initial = defaults as Record<string, unknown>
  if (applied !== "null") for (const field of Object.values(FIELDS)) next[field] = initial[field]
  applied = signature
  for (const [from, to] of Object.entries(FIELDS)) {
    const value = user?.profile[from as keyof Profile]
    if (value != null && next[to] === initial[to]) next[to] = value
  }
  matcherStore.set({ profile: next as MatcherProfile, evaluated: false })
}
function setUser(user: User | null) {
  store.set({ user, loaded: true })
  applyProfile(user)
  setPlanOwner(user?.username ?? null)
  return user
}

export const loadAccount = () => request("/api/account").then(setUser, () => store.set({ loaded: true }))
export const signIn = (username: string, password: string) => request("/api/auth/login", "POST", { username, password }).then(setUser)
export const signUp = (values: { email: string; password: string; firstName: string; lastName: string; consent: boolean }) =>
  request("/api/auth/register", "POST", values).then(setUser)
export const signInWithGoogle = (credential: string) =>
  request("/api/auth/google", "POST", { credential, consent: true }).then(setUser)
// Anything still queued is sent first: signing out clears the plans from this browser.
export const signOut = () =>
  syncPlans()
    .then(() => request("/api/auth/logout", "POST"))
    .then(setUser)
export const saveProfile = (values: { firstName: string; lastName: string; profile: Profile }) =>
  request("/api/account/profile", "PUT", values).then(setUser)
export const changePassword = (password: string, newPassword: string) =>
  request("/api/account/password", "PUT", { password, newPassword }).then(setUser)
/** Confirmed with the password, or for an account without one with a fresh Google sign-in. */
export const deleteAccount = (proof: { password: string } | { credential: string }) =>
  request("/api/account", "DELETE", proof).then(() => setUser(null))
