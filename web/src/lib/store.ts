import { useSyncExternalStore } from "react"

/** Tiny store: what a visitor typed stays while they move between pages. */
export function createStore<T extends object>(initial: T) {
  let state = initial
  const listeners = new Set<() => void>()
  const set = (patch: Partial<T> | ((state: T) => Partial<T>)) => {
    state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) }
    listeners.forEach((listener) => listener())
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
  return {
    get: () => state,
    set,
    reset: () => set(initial),
    use: () => useSyncExternalStore(subscribe, () => state),
  }
}
