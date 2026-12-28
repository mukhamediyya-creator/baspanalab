// What this browser still has to tell the account about saved plans.
// `owner` is whose plans the browser is holding: null means nobody is signed in and the list is only local.
// `add` and `remove` are ids of changes the server has not confirmed yet.

export const emptySync = (owner = null) => ({ owner, add: [], remove: [] })

/** Record the difference between two versions of the list. A later change to an id replaces an earlier one. */
export function queueChanges(sync, before, after) {
  if (!sync.owner) return sync
  const had = new Set(before.map((plan) => plan.id)), has = new Set(after.map((plan) => plan.id))
  const added = [...has].filter((id) => !had.has(id)), removed = [...had].filter((id) => !has.has(id))
  return {
    owner: sync.owner,
    add: [...sync.add.filter((id) => !removed.includes(id) && !added.includes(id)), ...added],
    remove: [...sync.remove.filter((id) => !added.includes(id) && !removed.includes(id)), ...removed],
  }
}

/** Someone signed in, or the browser learned that nobody is. */
export function changeOwner(sync, list, owner) {
  if (sync.owner === owner) return { sync, list }
  // Plans made before signing in go into the account.
  if (!sync.owner) return { sync: { owner, add: list.map((plan) => plan.id), remove: [] }, list }
  // Another person's plans must not stay on a shared computer. They are safe in their own account.
  return { sync: emptySync(owner), list: [] }
}

/** The server answered. Changes made while the request was on its way are still waiting. */
export function settle(sync, list, sentRemove, serverList) {
  const stored = new Set(serverList.map((plan) => plan.id))
  const add = sync.add.filter((id) => !stored.has(id))
  const remove = sync.remove.filter((id) => !sentRemove.includes(id))
  const waiting = list.filter((plan) => add.includes(plan.id))
  return {
    sync: { owner: sync.owner, add, remove },
    list: [...waiting, ...serverList.filter((plan) => !remove.includes(plan.id))].sort((a, b) => b.date.localeCompare(a.date)),
  }
}
