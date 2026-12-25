import { useEffect } from "react"
import { createStore } from "@/lib/store"

type Theme = "light" | "dark" | "system"
const KEY = "baspanaTheme"
const media = matchMedia("(prefers-color-scheme: dark)")

function saved(): Theme {
  try {
    const value = localStorage.getItem(KEY)
    if (value === "light" || value === "dark") return value
  } catch {
    // Private mode: follow the system.
  }
  return "system"
}
const store = createStore<{ theme: Theme; systemDark: boolean }>({ theme: saved(), systemDark: media.matches })
media.addEventListener("change", (event) => store.set({ systemDark: event.matches }))

/** Follows the system until the visitor chooses. index.html sets the class before first paint. */
export function useTheme() {
  const { theme, systemDark } = store.use()
  const resolved: "light" | "dark" = theme === "system" ? (systemDark ? "dark" : "light") : theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark")
  }, [resolved])
  return {
    theme: resolved,
    toggle: () => {
      const next = resolved === "dark" ? "light" : "dark"
      store.set({ theme: next })
      try {
        localStorage.setItem(KEY, next)
      } catch {
        // The choice lasts until the page is closed.
      }
    },
  }
}
