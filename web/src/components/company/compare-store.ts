import { toggleChoice } from "@/core/compare.js"
import { createStore } from "@/lib/store"

const store = createStore<{ keys: string[] }>({ keys: [] })

/** The picked developments stay while the visitor moves between the company pages. */
export const useCompared = () => store.use().keys
export const toggleCompared = (key: string) => store.set({ keys: toggleChoice(store.get().keys, key) as string[] })
export const clearCompared = () => store.set({ keys: [] })
export const compareKey = (company: string, name: string) => `${company.toLowerCase()}:${name}`
