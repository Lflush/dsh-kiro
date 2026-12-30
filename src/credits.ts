/** Persistent per-session Kiro credit metering ledger. */

import { createReadStream, type Stats } from 'node:fs'
import { lstat, mkdir, open, opendir, unlink } from 'node:fs/promises'
import { join } from 'node:path'

const SESSION_ID = process.platform === 'win32' ? /^[a-zA-Z0-9._-]{1,200}$/u : /^[a-zA-Z0-9._:-]{1,200}$/u
const MAX_CACHED_SESSIONS = 64
const MAX_CACHED_CALLS = 32_768
const MAX_LINE = 4096

function safeSessionId(sessionId: string): string {
  const trimmed = sessionId.trim()
  if (!SESSION_ID.test(trimmed)) throw new Error('dsh-kiro: invalid session id')
  return trimmed
}

/** Only provider/request identifiers and numeric counters, never request or credential objects. */
export interface CreditDetails {
  model?: string
  accountId?: string
  purpose?: string
  turn?: number
  step?: number
  attemptId?: string
  durationMs?: number
  inputTokens?: number
  outputTokens?: number
  outcome?: string
}

export interface CreditSummary {
  credits: number
  calls: number
}

export type CreditPeriod = 'today' | 'week' | 'month'

export interface CreditBucket extends CreditSummary {
  key: string
}

export interface CreditStats extends CreditSummary {
  period: CreditPeriod
  from: number
  to: number
  days: CreditBucket[]
  models: CreditBucket[]
  accounts: CreditBucket[]
  purposes: CreditBucket[]
  sessions: CreditBucket[]
  legacyCalls: number
}

/** Pick fields explicitly on both sides of the persistence boundary. */
function pickDetails(source: CreditDetails): CreditDetails {
  const result: CreditDetails = {}
  for (const key of ['model', 'accountId', 'purpose', 'attemptId', 'outcome'] as const) {
    const value = source[key]
    if (typeof value === 'string' && /^[a-zA-Z0-9._:/+~-]{1,160}$/u.test(value)) result[key] = value
  }
  // A malformed auxiliary purpose must not turn into an ordinary chat charge.
  if (source.purpose && !result.purpose) result.purpose = 'other'
  for (const key of ['turn', 'step', 'durationMs', 'inputTokens', 'outputTokens'] as const) {
    const value = source[key]
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0 &&
      (key === 'durationMs' || Number.isSafeInteger(value))) result[key] = value
  }
  return result
}

interface CreditEntry {
  t: number
  c: number
  model: string
  accountId: string
  purpose: string | undefined
  turn: number | undefined
  legacy: boolean
}

function parseEntry(line: string): CreditEntry | undefined {
  let raw: unknown
  try {
    raw = JSON.parse(line)
  } catch {
    return undefined
  }
  if (typeof raw !== 'object' || raw === null) return undefined
  const row = raw as CreditDetails & { v?: unknown; t?: unknown; c?: unknown }
  if (typeof row.t !== 'number' || !Number.isFinite(row.t) || typeof row.c !== 'number' || !Number.isFinite(row.c) || row.c < 0) return undefined
  const details = pickDetails(row)
  return {
    t: row.t, c: row.c, model: details.model ?? '', accountId: details.accountId ?? '',
    purpose: details.purpose, turn: details.turn, legacy: row.v !== 2 && Object.keys(details).length === 0,
  }
}

/** Read only the snapshot's new bytes. Bound even an unterminated corrupt line. */
async function scan(file: string, start: number, end: number, visit: (entry: CreditEntry) => void): Promise<boolean> {
  if (start === end) return true
  let tail = ''
  let oversized = false
  const consume = () => {
    if (oversized || !tail) return
    const entry = parseEntry(tail)
    if (entry) visit(entry)
  }
  for await (const chunk of createReadStream(file, { start, end: end - 1, encoding: 'utf8' })) {
    const parts = (chunk as string).split('\n')
    for (const [i, part] of parts.entries()) {
      if (i > 0) {
        consume()
        tail = ''
        oversized = false
      }
      if (tail.length + part.length > MAX_LINE) oversized = true
      if (!oversized) tail += part
    }
  }
  consume()
  // A partial last line can become valid on the next append; don't cache across it.
  return !oversized && tail.length === 0
}

function rounded(credits: number): number {
  return Math.round(credits * 1e6) / 1e6
}

function add<K>(map: Map<K, CreditSummary>, key: K, credits: number): void {
  const summary = map.get(key)
  if (summary === undefined) map.set(key, { credits, calls: 1 })
  else {
    summary.credits += credits
    summary.calls++
  }
}

function buckets(map: Map<string, CreditSummary>, sort = true): CreditBucket[] {
  const rows = Array.from(map, ([key, value]) => ({ key, credits: rounded(value.credits), calls: value.calls }))
  return sort ? rows.sort((a, b) => b.credits - a.credits || a.key.localeCompare(b.key)) : rows
}

function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

class SessionIndex {
  readonly rows: CreditEntry[] = []
  readonly turns = new Map<number, CreditSummary>()
  readonly untimedTurns: CreditEntry[] = []
  total = 0

  append(row: CreditEntry): void {
    this.rows.push(row)
    this.total += row.c
    if (row.purpose !== undefined) return
    if (row.turn === undefined) this.untimedTurns.push(row)
    else add(this.turns, row.turn, row.c)
  }
}

/** Append-only ledger. Serialize reads, writes and deletes for each session, not globally. */
export class KiroCreditLedger {
  private readonly pending = new Map<string, Promise<void>>()
  private readonly cache = new Map<string, { stat: Stats; index: SessionIndex }>()
  private cachedCalls = 0

  constructor(private readonly directory: string) {}

  private async serial(sessionId: string, work: (id: string, file: string) => Promise<void>): Promise<void> {
    const id = safeSessionId(sessionId)
    const previous = this.pending.get(id) ?? Promise.resolve()
    const run = previous.then(() => work(id, join(this.directory, `${id}.jsonl`)))
    const settled = run.catch(() => {})
    this.pending.set(id, settled)
    try {
      await run
    } finally {
      if (this.pending.get(id) === settled) this.pending.delete(id)
    }
  }

  private take(id: string) {
    const cached = this.cache.get(id)
    if (cached) {
      this.cache.delete(id)
      this.cachedCalls -= cached.index.rows.length
    }
    return cached
  }

  private async visit(sessionId: string, visit: (row: CreditEntry) => void, reuse?: (index: SessionIndex) => void): Promise<void> {
    await this.serial(sessionId, async (id, file) => {
      const cached = this.take(id)
      try {
        const stat = await lstat(file)
        if (!stat.isFile()) return
        const previous = cached?.stat
        const incremental = previous && previous.dev === stat.dev && previous.ino === stat.ino &&
          (stat.size > previous.size || (stat.size === previous.size && stat.mtimeMs === previous.mtimeMs))
        let index: SessionIndex | undefined = incremental ? cached.index : new SessionIndex()
        if (reuse) reuse(index)
        else index.rows.forEach(visit)
        const complete = await scan(file, incremental ? previous.size : 0, stat.size, row => {
          visit(row)
          if (index && index.rows.length >= MAX_CACHED_CALLS) index = undefined
          index?.append(row)
        })
        // Over-budget files still contribute all records, streamed without retention.
        if (!complete || !index) return
        while (this.cache.size >= MAX_CACHED_SESSIONS || this.cachedCalls + index.rows.length > MAX_CACHED_CALLS) {
          this.take(this.cache.keys().next().value!)
        }
        this.cache.set(id, { stat, index })
        this.cachedCalls += index.rows.length
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
    })
  }

  /** Persist one metered call. The marker distinguishes metadata-free new chats from v1 rows. */
  async record(sessionId: string, credits: number, timestamp = Date.now(), details: CreditDetails = {}): Promise<void> {
    if (!Number.isFinite(credits) || credits < 0 || !Number.isFinite(timestamp)) return
    const line = JSON.stringify({ v: 2, t: Math.trunc(timestamp), c: credits, ...pickDetails(details) }) + '\n'
    await this.serial(sessionId, async (_id, file) => {
      await mkdir(this.directory, { recursive: true, mode: 0o700 })
      const handle = await open(file, 'a+', 0o600)
      try {
        // A crash may have left a truncated record. Never join a fresh charge to it.
        const { size } = await handle.stat()
        const last = Buffer.alloc(1)
        if (size > 0) await handle.read(last, 0, 1, size - 1)
        await handle.appendFile(size > 0 && last[0] !== 10 ? '\n' + line : line, 'utf8')
      } finally {
        await handle.close()
      }
    })
  }

  /** Original API: inclusive bounds, all purposes. */
  async sum(sessionId: string, from = 0, to = Number.POSITIVE_INFINITY): Promise<CreditSummary> {
    let credits = 0
    let calls = 0
    await this.visit(sessionId, row => {
      if (row.t < from || row.t > to) return
      credits += row.c
      calls++
    })
    return { credits: rounded(credits), calls }
  }

  /** Exact turn takes precedence over time. Only unnumbered chat calls use [from, to). */
  async turnSummary(sessionId: string, turn: number, from: number, to: number): Promise<CreditSummary & { sessionCredits: number }> {
    let credits = 0
    let calls = 0
    let sessionCredits = 0
    const include = (row: CreditEntry) => {
      if (row.purpose !== undefined) return
      if (row.turn === undefined ? row.t >= from && row.t < to : row.turn === turn) {
        credits += row.c
        calls++
      }
    }
    await this.visit(sessionId, row => {
      sessionCredits += row.c
      include(row)
    }, index => {
      const exact = index.turns.get(turn)
      credits = exact?.credits ?? 0
      calls = exact?.calls ?? 0
      sessionCredits = index.total
      index.untimedTurns.forEach(include)
    })
    return { credits: rounded(credits), calls, sessionCredits: rounded(sessionCredits) }
  }

  /** Host-local calendar boundaries, Monday-based week, through and including `now`. */
  async stats(period: CreditPeriod, now = Date.now()): Promise<CreditStats> {
    const start = new Date(now)
    if (!Number.isFinite(start.getTime())) throw new RangeError('dsh-kiro: invalid timestamp')
    if (period === 'week') start.setDate(start.getDate() - (start.getDay() + 6) % 7)
    else if (period === 'month') start.setDate(1)
    else if (period !== 'today') throw new RangeError('dsh-kiro: invalid credit period')
    const from = start.setHours(0, 0, 0, 0)
    const days = new Map<string, CreditSummary>()
    const models = new Map<string, CreditSummary>()
    const accounts = new Map<string, CreditSummary>()
    const purposes = new Map<string, CreditSummary>()
    const sessions = new Map<string, CreditSummary>()
    for (const date = new Date(from); date.getTime() <= now; date.setDate(date.getDate() + 1)) {
      days.set(dayKey(date), { credits: 0, calls: 0 })
    }
    let credits = 0
    let calls = 0
    let legacyCalls = 0
    // A new session's first write may not have created its file yet.
    await Promise.all(this.pending.values())
    try {
      for await (const file of await opendir(this.directory)) {
        if (!file.isFile() || !file.name.endsWith('.jsonl')) continue
        const id = file.name.slice(0, -6)
        if (!SESSION_ID.test(id)) continue
        await this.visit(id, row => {
          if (row.t < from || row.t > now) return
          credits += row.c
          calls++
          if (row.legacy) legacyCalls++
          add(days, dayKey(new Date(row.t)), row.c)
          add(models, row.model, row.c)
          add(accounts, row.accountId, row.c)
          add(purposes, row.purpose ?? (row.legacy ? '' : 'chat'), row.c)
          add(sessions, id === '_unscoped' ? '' : id, row.c)
        })
      }
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    return {
      period, from, to: now, credits: rounded(credits), calls, legacyCalls, days: buckets(days, false),
      models: buckets(models), accounts: buckets(accounts), purposes: buckets(purposes), sessions: buckets(sessions),
    }
  }

  async remove(sessionId: string): Promise<void> {
    await this.serial(sessionId, async (id, file) => {
      this.take(id)
      try {
        await unlink(file)
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
    })
  }
}
