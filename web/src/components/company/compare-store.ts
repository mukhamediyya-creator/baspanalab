import { isOwn, toggleChoice } from "@/core/compare.js"
import { PROMOTED } from "@/core/hub.js"
import { createStore } from "@/lib/store"

/** The picked flats, the chosen GBG development and the open company stay while the visitor moves between pages. */
export const flatStore = createStore<{ keys: string[]; house: string | null; company: string }>({
  keys: [],
  house: null,
  company: PROMOTED,
})
export const toggleFlat = (key: string) => flatStore.set({ keys: toggleChoice(flatStore.get().keys, key) as string[] })
/** Puts this GBG development in the comparison instead of the GBG flats picked before. */
export const chooseHouse = (house: string) => flatStore.set({ house, keys: flatStore.get().keys.filter((key) => !isOwn(key)) })
/** Adds a flat from another page; a flat already there stays. */
export const addFlat = (key: string) => {
  if (!flatStore.get().keys.includes(key)) toggleFlat(key)
}
