import { appendFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { KiroCreditLedger } from '../src/credits.ts'

describe('KiroCreditLedger', () => {
  let directory: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'dsh-kiro-credits-'))
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('returns zero when no credits have been recorded for a session', async () => {
    const ledger = new KiroCreditLedger(directory)
    await expect(ledger.sum('session-empty', 1000, 2000)).resolves.toEqual({ credits: 0, calls: 0 })
  })

  it('records metered calls and sums only entries within the turn window', async () => {
    const ledger = new KiroCreditLedger(directory)
    await ledger.record('session-1', 0.14, 900)
    await ledger.record('session-1', 0.25, 1000)
    await ledger.record('session-1', 0.5, 1500)
    await ledger.record('session-1', 0.125, 2000)
    await ledger.record('session-1', 0.9, 2500)

    await expect(ledger.sum('session-1', 1000, 2000)).resolves.toEqual({
      credits: 0.875,
      calls: 3,
    })
    await expect(ledger.sum('session-1')).resolves.toEqual({
      credits: 1.915,
      calls: 5,
    })
  })

  it('waits for concurrent in-flight writes before answering sum()', async () => {
    const ledger = new KiroCreditLedger(directory)
    const p1 = ledger.record('session-race', 0.4, 1100)
    const p2 = ledger.record('session-race', 0.6, 1200)
    const summary = await ledger.sum('session-race', 1000, 1500)
    await Promise.all([p1, p2])
    expect(summary).toEqual({ credits: 1, calls: 2 })
  })

  it('ignores negative or non-finite credit entries and rejects traversal ids', async () => {
    const ledger = new KiroCreditLedger(directory)
    await ledger.record('session-2', -1, 1000)
    await ledger.record('session-2', Number.NaN, 1000)
    await expect(ledger.sum('session-2')).resolves.toEqual({ credits: 0, calls: 0 })
    await expect(ledger.sum('../escape')).rejects.toThrow(/invalid session id/u)
  })

  it('removes a session ledger cleanly', async () => {
    const ledger = new KiroCreditLedger(directory)
    await ledger.record('session-3', 0.32, 1000)
    await ledger.remove('session-3')
    await expect(ledger.sum('session-3')).resolves.toEqual({ credits: 0, calls: 0 })
    await expect(ledger.remove('session-3')).resolves.toBeUndefined()
  })

  it('matches numbered calls only by turn, uses half-open windows otherwise, and excludes auxiliary work', async () => {
    const ledger = new KiroCreditLedger(directory)
    await writeFile(join(directory, 's.jsonl'), '{"t":100,"c":0.1}\n{"t":200,"c":0.2}\n')
    await ledger.record('s', 0.3, 201, { turn: 0, step: 1 })
    await ledger.record('s', 0.4, 130, { turn: 1, step: 1 })
    await ledger.record('s', 0.5, 150, { model: 'auto' })
    await ledger.record('s', 0.6, 125, { purpose: 'session-title', turn: 0 })
    await ledger.record('s', 0.7, 170, { purpose: 'compaction' })
    const first = { credits: 0.9, calls: 3, sessionCredits: 2.8 }
    await expect(ledger.turnSummary('s', 0, 100, 200)).resolves.toEqual(first)
    await expect(ledger.turnSummary('s', 1, 200, 300)).resolves.toEqual({ credits: 0.6, calls: 2, sessionCredits: 2.8 })
    await expect(ledger.turnSummary('s', 0, 100, 200)).resolves.toEqual(first)
    await expect(ledger.sum('s', 100, 200)).resolves.toEqual({ credits: 2.5, calls: 6 })
    await expect(ledger.turnSummary('../bad', 1, 0, 1)).rejects.toThrow(/invalid session id/u)
  })

  it('persists only the whitelisted fields and returns aggregates, not attempt details or input', async () => {
    const ledger = new KiroCreditLedger(directory)
    const details = {
      model: 'claude-opus-5', accountId: 'local-account-id', turn: 0, step: 0, attemptId: 'attempt-1',
      durationMs: 124.2, inputTokens: 128, outputTokens: 16, outcome: 'completed',
    }
    const extra = { ...details, accessToken: 'private', prompt: 'private', c: 999, t: 999, toJSON: () => 'private' }
    await ledger.record('s', 0.125, 123, extra)
    const raw = await readFile(join(directory, 's.jsonl'), 'utf8')
    expect(JSON.parse(raw)).toEqual({ v: 2, t: 123, c: 0.125, ...details })
    const stats = await new KiroCreditLedger(directory).stats('today', 123)
    expect(JSON.stringify(stats)).not.toMatch(/private|attempt-1|inputTokens|outcome/u)
    expect(stats.purposes).toEqual([{ key: 'chat', credits: 0.125, calls: 1 }])
  })

  it('groups local Monday through today, including zero days, legacy calls, and unscoped work', async () => {
    const ledger = new KiroCreditLedger(directory)
    const monday = new Date(2026, 11, 28).getTime()
    const now = new Date(2026, 11, 30, 17).getTime()
    await writeFile(join(directory, 's1.jsonl'), `{"t":${monday},"c":0.125}\n`)
    await ledger.record('s1', 20, monday - 1)
    await ledger.record('s1', 30, now + 1)
    await ledger.record('s1', 1.1, now, { model: 'sonnet', accountId: 'a', turn: 3 })
    const writes = [
      ledger.record('s2', 0.3, now, { model: 'sonnet', accountId: 'b' }),
      ledger.record('_unscoped', 0.2, now, { model: 'auto', accountId: 'a', purpose: 'session-title' }),
    ]
    const stats = await ledger.stats('week', now)
    await Promise.all(writes)
    expect(stats).toEqual({
      period: 'week', from: monday, to: now, credits: 1.725, calls: 4, legacyCalls: 1,
      days: [
        { key: '2026-12-28', credits: 0.125, calls: 1 }, { key: '2026-12-29', credits: 0, calls: 0 },
        { key: '2026-12-30', credits: 1.6, calls: 3 },
      ],
      models: [
        { key: 'sonnet', credits: 1.4, calls: 2 }, { key: 'auto', credits: 0.2, calls: 1 },
        { key: '', credits: 0.125, calls: 1 },
      ],
      accounts: [
        { key: 'a', credits: 1.3, calls: 2 }, { key: 'b', credits: 0.3, calls: 1 },
        { key: '', credits: 0.125, calls: 1 },
      ],
      purposes: [
        { key: 'chat', credits: 1.4, calls: 2 }, { key: 'session-title', credits: 0.2, calls: 1 },
        { key: '', credits: 0.125, calls: 1 },
      ],
      sessions: [
        { key: 's1', credits: 1.225, calls: 2 }, { key: 's2', credits: 0.3, calls: 1 },
        { key: '', credits: 0.2, calls: 1 },
      ],
    })
    await expect(ledger.stats('today', now)).resolves.toMatchObject({
      from: new Date(2026, 11, 30).getTime(), calls: 3, legacyCalls: 0, credits: 1.6,
      days: [{ key: '2026-12-30', credits: 1.6, calls: 3 }],
    })
  })

  it('handles a Sunday across year and month boundaries, a missing directory, and zero-credit calls', async () => {
    const ledger = new KiroCreditLedger(join(directory, 'new'))
    const now = new Date(2027, 0, 3).getTime()
    const first = new Date(2027, 0, 1).getTime()
    const empty = await ledger.stats('week', now)
    expect(empty.days).toHaveLength(7)
    expect(empty.from).toBe(new Date(2026, 11, 28).getTime())
    expect(empty.sessions).toEqual([])
    await ledger.record('s', 4, first - 1)
    await ledger.record('s', 0, first)
    await expect(ledger.stats('month', now)).resolves.toMatchObject({
      from: first, to: now, calls: 1, credits: 0, legacyCalls: 0,
      days: [
        { key: '2027-01-01', credits: 0, calls: 1 }, { key: '2027-01-02', credits: 0, calls: 0 },
        { key: '2027-01-03', credits: 0, calls: 0 },
      ],
    })
  })

  it('counts local calendar days across years, includes today, and keeps all-time results sparse', async () => {
    const ledger = new KiroCreditLedger(directory)
    const now = new Date(2027, 0, 3, 13, 30).getTime()
    const week = new Date(2026, 11, 28).getTime()
    const month = new Date(2026, 11, 5).getTime()
    await ledger.record('s', 1, now)
    await ledger.record('s', 2, month)
    await ledger.record('s', 4, week)
    await ledger.record('s', 8, week - 1)
    await ledger.record('s', 16, month - 1)
    await ledger.record('s', 32, now + 1)
    const seven = await ledger.stats('7d', now)
    expect(seven).toMatchObject({ calls: 2, credits: 5, from: week, to: now })
    expect(seven.days).toHaveLength(7)
    const thirty = await ledger.stats('30d', now)
    expect(thirty).toMatchObject({ calls: 4, credits: 15, from: month, to: now })
    expect(thirty.days).toHaveLength(30)
    const all = await ledger.stats('all', now)
    expect(all).toMatchObject({ calls: 5, credits: 31, from: 0, to: now })
    expect(all.days.map(row => row.key)).toEqual(['2026-12-04', '2026-12-05', '2026-12-27', '2026-12-28', '2027-01-03'])
    for (const stats of [seven, thirty, all]) {
      const page = await ledger.details(stats.period, 0, 50, now)
      expect(page).toMatchObject({ total: stats.calls, from: stats.from, to: stats.to })
      expect(page.items.reduce((total, row) => total + row.credits, 0)).toBe(stats.credits)
    }
  })

  it('exposes only public per-call fields and never invents provenance for old counts', async () => {
    const ledger = new KiroCreditLedger(directory)
    const metrics = { model: 'sonnet', accountId: 'source:kiro', durationMs: 0, inputTokens: 120, outputTokens: 0 }
    await writeFile(join(directory, 's.jsonl'), '{"t":5,"c":1}\n' + JSON.stringify({
      ...metrics, v: 2, t: 10, c: 0.25, attemptId: 'secret-attempt', token: 'private', prompt: 'private',
    }) + '\n')
    await ledger.record('s', 0.009028, 15, { ...metrics, turn: 0, step: 0, estimated: true, outcome: 'stop', attemptId: 'hidden' })
    await ledger.record('_unscoped', 0, 20, { purpose: 'session-title', accountId: 'source:managed', inputTokens: 5, estimated: false })
    const page = await ledger.details('all', 0, 4, 20)
    expect(page.items).toEqual([
      { timestamp: 20, credits: 0, sessionId: '', purpose: 'session-title', model: '', accountId: 'source:managed', inputTokens: 5, estimated: false, legacy: false },
      { ...metrics, timestamp: 15, credits: 0.009028, sessionId: 's', turn: 0, step: 0, estimated: true, outcome: 'stop', purpose: 'chat', legacy: false },
      { ...metrics, timestamp: 10, credits: 0.25, sessionId: 's', purpose: 'chat', legacy: false },
      { timestamp: 5, credits: 1, sessionId: 's', purpose: '', accountId: '', model: '', legacy: true },
    ])
    expect(JSON.stringify(page)).not.toMatch(/attemptId|private|secret|hidden/u)
    page.items[0]!.credits = 99
    expect((await ledger.details('all', 0, 1, 20)).items[0]!.credits).toBe(0)
  })

  it('paginates equal timestamps stably across sessions and bounded selection windows', async () => {
    const ledger = new KiroCreditLedger(directory)
    const lines = Array.from({ length: 8300 }, (_, i) => JSON.stringify({ t: 1, c: i }))
    await writeFile(join(directory, 'z.jsonl'), lines.join('\n') + '\n')
    await ledger.record('a', 10000, 1)
    await ledger.record('z', 10001, 2)
    const expected = [10001, 10000, ...lines.map((_, i) => i).reverse()]
    for (const offset of [0, 1, 4095, 4096, 8190, 8299, 8302, Number.MAX_SAFE_INTEGER]) {
      const page = await ledger.details('all', offset, 50, 2)
      expect(page.total).toBe(expected.length)
      expect(page.items.map(row => row.credits)).toEqual(expected.slice(offset, offset + 50))
    }
    await expect(ledger.details('all', -1, 1)).rejects.toThrow(RangeError)
    await expect(ledger.details('all', 1.5, 1)).rejects.toThrow(RangeError)
    await expect(ledger.details('all', 0, 0)).rejects.toThrow(RangeError)
    await expect(ledger.details('all', 0, 51)).rejects.toThrow(RangeError)
    await expect(ledger.details('all', 0, 1, Number.NaN)).rejects.toThrow(RangeError)
  })

  it('only totals complete turn counters on cold, cached and incremental reads', async () => {
    const ledger = new KiroCreditLedger(directory)
    const query = () => ledger.turnSummary('s', 3, 10, 20)
    await ledger.record('s', 1, 9, { turn: 3, inputTokens: 0, outputTokens: 2, durationMs: 40, estimated: false })
    await ledger.record('s', 2, 12, { purpose: 'session-title' })
    await expect(query()).resolves.toEqual({ credits: 1, calls: 1, sessionCredits: 3, inputTokens: 0, outputTokens: 2, durationMs: 40, estimated: false })
    await ledger.record('s', 3, 15, { turn: 3, inputTokens: 5, outputTokens: 6, durationMs: 10, estimated: true })
    await ledger.record('s', 1, 18, { inputTokens: 1, outputTokens: 2, durationMs: 0, estimated: false })
    const complete = { credits: 5, calls: 3, sessionCredits: 7, inputTokens: 6, outputTokens: 10, durationMs: 50, estimated: true }
    await expect(query()).resolves.toEqual(complete)
    await expect(query()).resolves.toEqual(complete)
    await ledger.record('s', 4, 21, { turn: 3, inputTokens: 2, outputTokens: 2 })
    await expect(query()).resolves.toEqual({ credits: 9, calls: 4, sessionCredits: 11, inputTokens: 8, outputTokens: 12 })
    await appendFile(join(directory, 's.jsonl'), '{"t":17,"c":2}\n')
    await expect(query()).resolves.toEqual({ credits: 11, calls: 5, sessionCredits: 13 })
    await expect(query()).resolves.toEqual({ credits: 11, calls: 5, sessionCredits: 13 })
  })

  it('skips invalid, oversized, and interrupted JSONL records without losing the next write', async () => {
    const ledger = new KiroCreditLedger(directory)
    const file = join(directory, 's.jsonl')
    await writeFile(file, [
      '{"t":20,"c":1}', '{bad', 'null', '{"c":-1,"t":22}', '{"t":25,"c":"value"}',
      'x'.repeat(100_000), '{"t":30,"c":0.5}', '{"t":35,"c":',
    ].join('\r\n'))
    await writeFile(join(directory, 'not jsonl.jsonl'), '{"t":30,"c":9}')
    await writeFile(join(directory, 'other.tmp'), '{"t":30,"c":9}')
    await mkdir(join(directory, 'nested.jsonl'))
    await expect(ledger.sum('s')).resolves.toEqual({ credits: 1.5, calls: 2 })
    await ledger.record('s', 0.25, 40, { turn: 0 })
    await expect(ledger.stats('today', 40)).resolves.toMatchObject({ credits: 1.75, calls: 3, legacyCalls: 2 })
  })

  it('reconciles cached turns, external appends and truncation, and orders removal before later writes', async () => {
    const ledger = new KiroCreditLedger(directory)
    const file = join(directory, 's.jsonl')
    await ledger.record('s', 1, 20, { turn: 1 })
    const query = () => ledger.turnSummary('s', 1, 10, 40)
    await expect(query()).resolves.toEqual({ credits: 1, calls: 1, sessionCredits: 1 })
    await appendFile(file, '{"t":30,"c":2}\n')
    const writes = Array.from({ length: 10 }, () => ledger.record('s', 0.1, 50, { turn: 1 }))
    await expect(query()).resolves.toEqual({ credits: 4, calls: 12, sessionCredits: 4 })
    await Promise.all(writes)
    await writeFile(file, '{"t":35,"c":5}\n')
    await expect(query()).resolves.toEqual({ credits: 5, calls: 1, sessionCredits: 5 })
    await Promise.all([ledger.remove('s'), ledger.record('s', 7, 35, { turn: 2 })])
    await expect(query()).resolves.toEqual({ credits: 0, calls: 0, sessionCredits: 7 })
    await ledger.remove('s')
    await expect(query()).resolves.toEqual({ credits: 0, calls: 0, sessionCredits: 0 })
  })
})
