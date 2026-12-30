import { describe, expect, it, vi } from 'vitest'
import type { GenerateOptions } from '@deepseek-ai/dsh-llm'
import { CallMeter, observeAttempts } from '../src/metering.ts'

function track() {
  const hooks = new Map<string, (...args: any[]) => unknown>()
  const lookup = observeAttempts({ on: (name, fn) => { hooks.set(name, fn) } })
  const begin = (agent: { id: string }, turn: number, signal: AbortSignal) => {
    const next = vi.fn().mockResolvedValue({ provider: 'kiro' })
    const result = hooks.get('agent/request')!({ agent, turn, step: 2, signal }, next)
    expect(next).toHaveBeenCalledOnce()
    expect(result).toBe(next.mock.results[0]!.value)
  }
  const frame = (agent: { id: string }, type: string, attemptId: string, turn: number) =>
    hooks.get('agent/assistant-stream')!({ agent, frame: { type, turn, step: 2, attemptId } })
  return { lookup, begin, frame }
}

describe('request metering attribution', () => {
  it('isolates overlapping sessions, auxiliary traffic, retries and stale end events', () => {
    const { lookup, begin, frame } = track()
    const a = { id: 'one' }, b = { id: 'two' }
    const signal = new AbortController().signal
    const other = new AbortController().signal
    const options = { sessionId: a.id, provider: 'kiro', model: 'auto', messages: [], signal } as GenerateOptions
    begin(a, 3, signal)
    expect(lookup(options)).toBeUndefined()
    frame(a, 'start', 'one:1', 3)
    begin(b, 4, other)
    frame(b, 'start', 'two:1', 4)
    const first = lookup(options)
    expect(first).toEqual({ turn: 3, step: 2, attemptId: 'one:1' })
    expect(lookup({ ...options, signal: other })).toBeUndefined()
    expect(lookup({ ...options, purpose: 'session-title' } as GenerateOptions)).toBeUndefined()
    expect(lookup({ ...options, sessionId: b.id, signal: other } as GenerateOptions)?.turn).toBe(4)
    frame(a, 'end', 'one:1', 3)
    expect(lookup(options)).toBeUndefined()
    begin(a, 3, signal)
    frame(a, 'start', 'one:2', 3)
    frame(a, 'end', 'one:1', 3)
    expect(lookup(options)?.attemptId).toBe('one:2')
    expect(first?.attemptId).toBe('one:1')
  })

  it('does not invent a charge, preserves metered zeroes and tolerates recorder errors', () => {
    const options = { provider: 'kiro', model: 'auto', messages: [] }
    const record = vi.fn(() => { throw new Error('offline') })
    new CallMeter(options).close(record)
    expect(record).not.toHaveBeenCalled()
    const meter = new CallMeter(options)
    meter.add(0)
    meter.close(record)
    meter.close(record)
    expect(record).toHaveBeenCalledOnce()
    expect(record).toHaveBeenCalledWith('_unscoped', 0, expect.objectContaining({ outcome: 'interrupted' }), expect.any(Number))
  })
})
