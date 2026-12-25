import type { Program } from "@/lib/content"

export type Status = "eligible" | "conditional" | "ineligible"
export type Check = { code: string; kind: "pass" | "conditional" | "ineligible"; params: Record<string, number> }
type Cost = { payment: number; interest: number }
export type MatchResult = {
  id: string
  program: Program
  status: Status
  checks: Check[]
  /** Null when only the bank can draw up the payment schedule. */
  estimate: { low: Cost; high: Cost; minRate: number; maxRate: number; debtRatio: number } | null
  minDown: number
  downPercent: number
  years: number
}
export type Match = { groups: Record<Status, MatchResult[]>; availablePayment: number }

export const STATUSES: Status[] = ["eligible", "conditional", "ineligible"]
