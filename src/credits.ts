/** Persistent per-session Kiro credit metering ledger. */

import { appendFile, mkdir, readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'

const SESSION_ID = /^[a-zA-Z0-9._:-]+$/u

function safeSessionId(sessionId: string): string {
  const trimmed = sessionId.trim()
  if (trimmed.length === 0 || trimmed.length > 200 || !SESSION_ID.test(trimmed)) {
    throw new Error(`dsh-kiro: invalid session id "${sessionId}"`)
  }
  return trimmed
}

/** Aggregated credit usage over a time window. */
export interface CreditSummary {
  credits: number
  calls: number
}

interface CreditEntry {
  t: number
  c: number
}

/**
 * Append-only per-session JSONL ledger recording Kiro meteringEvent credits.
 *
 * Serializes writes per session so a `turn/end` UI query immediately following
 * stream completion observes every credit entry emitted during the turn.
 */
export class KiroCreditLedger {
  private readonly pending = new Map<string, Promise<void>>()

  constructor(private readonly directory: string) {}

  private fileFor(sessionId: string): string {
    return join(this.directory, `${safeSessionId(sessionId)}.jsonl`)
  }

  /**
   * Record one metered provider call for a session.
   * @param sessionId - DSH session id.
   * @param credits - non-negative finite credit usage.
   * @param timestamp - epoch ms (defaults to `Date.now()`).
   */
  async record(sessionId: string, credits: number, timestamp = Date.now()): Promise<void> {
    if (!Number.isFinite(credits) || credits < 0) return
    if (!Number.isFinite(timestamp)) return
    const id = safeSessionId(sessionId)
    const file = this.fileFor(id)
    const entry: CreditEntry = { t: Math.trunc(timestamp), c: credits }
    const line = `${JSON.stringify(entry)}\n`
    const previous = this.pending.get(id) ?? Promise.resolve()
    const next = previous.catch(() => {}).then(async () => {
      await mkdir(this.directory, { recursive: true })
      await appendFile(file, line, 'utf8')
    })
    this.pending.set(id, next)
    try {
      await next
    } finally {
      if (this.pending.get(id) === next) this.pending.delete(id)
    }
  }

  /**
   * Sum metered credits recorded inside an inclusive epoch-ms window.
   * @param sessionId - DSH session id.
   * @param from - inclusive start timestamp (defaults to 0).
   * @param to - inclusive end timestamp (defaults to +Infinity).
   * @returns total credits and metered call count.
   */
  async sum(sessionId: string, from = 0, to = Number.POSITIVE_INFINITY): Promise<CreditSummary> {
    const id = safeSessionId(sessionId)
    const inflight = this.pending.get(id)
    if (inflight !== undefined) {
      await inflight.catch(() => {})
    }
    let raw: string
    try {
      raw = await readFile(this.fileFor(id), 'utf8')
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { credits: 0, calls: 0 }
      }
      throw error
    }
    let credits = 0
    let calls = 0
    for (const line of raw.split('\n')) {
      if (line.length === 0) continue
      let parsed: unknown
      try {
        parsed = JSON.parse(line) as unknown
      } catch {
        continue
      }
      if (typeof parsed !== 'object' || parsed === null) continue
      const entry = parsed as Partial<CreditEntry>
      if (typeof entry.t !== 'number' || !Number.isFinite(entry.t)) continue
      if (typeof entry.c !== 'number' || !Number.isFinite(entry.c) || entry.c < 0) continue
      if (entry.t < from || entry.t > to) continue
      credits += entry.c
      calls += 1
    }
    return { credits: Math.round(credits * 1e6) / 1e6, calls }
  }

  /**
   * Remove the ledger file for a session, ignoring missing files.
   * @param sessionId - DSH session id.
   */
  async remove(sessionId: string): Promise<void> {
    const id = safeSessionId(sessionId)
    const inflight = this.pending.get(id)
    if (inflight !== undefined) {
      await inflight.catch(() => {})
    }
    try {
      await unlink(this.fileFor(id))
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }
}
