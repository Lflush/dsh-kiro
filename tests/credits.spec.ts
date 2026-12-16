import { mkdtemp, rm } from 'node:fs/promises'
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
})
