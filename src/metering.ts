/** Correlate Kiro transport calls with the Host's live, session-scoped attempts. */
import type { GenerateOptions, StreamChunk } from '@deepseek-ai/dsh-llm'
import type { CreditDetails } from './credits.ts'

interface AgentIdentity { readonly id: string }
interface Attempt { turn: number; step: number; attemptId: string }
interface Pending {
  signal: AbortSignal
  turn: number
  step: number
  active?: Attempt
}

// Only the two event faces shared by DSH 0.3 and 0.4. No runtime dependency
// on the agent package, which is optional in provider-only compositions.
interface MeteringEvents {
  on(event: 'agent/request', listener: (payload: {
    agent: AgentIdentity; turn: number; step: number; signal: AbortSignal
  }, next: () => Promise<unknown>) => Promise<unknown>): void
  on(event: 'agent/assistant-stream', listener: (payload: {
    agent: AgentIdentity
    frame: ({ type: 'start' } & Attempt) | { type: 'chunk' | 'end'; attemptId: string }
  }) => void): void
}

/** Bind to the same abort signal the loop forwards to the adapter. A session
 * alone is insufficient: other traffic can run alongside a visible reply. */
export function observeAttempts(ctx: MeteringEvents): (options: GenerateOptions) => Attempt | undefined {
  const pending = new WeakMap<AgentIdentity, Pending>()
  const bySignal = new WeakMap<AbortSignal, { id: string; request: Pending }>()
  ctx.on('agent/request', ({ agent, turn, step, signal }, next) => {
    const request = { signal, turn, step }
    pending.set(agent, request)
    bySignal.set(signal, { id: agent.id, request })
    return next()
  })
  ctx.on('agent/assistant-stream', ({ agent, frame }) => {
    if (frame.type === 'chunk') return
    const request = pending.get(agent)
    if (!request) return
    if (frame.type === 'start') {
      const { turn, step, attemptId } = frame
      if (turn === request.turn && step === request.step) request.active = { turn, step, attemptId }
    } else if (request.active?.attemptId === frame.attemptId) {
      delete request.active
      pending.delete(agent)
      bySignal.delete(request.signal)
    }
  })
  return options => {
    if (options.purpose !== undefined || !options.sessionId || !options.signal) return undefined
    const match = bySignal.get(options.signal)
    return match?.id === options.sessionId ? match.request.active : undefined
  }
}

export type CreditRecorder = (sessionId: string, credits: number, details: CreditDetails, timestamp: number) => void

/** One HTTP response can contain several metering frames. Count the response
 * once, even if the consumer stops before the final chunk. Never infer a fee. */
export class CallMeter {
  private total: number | undefined
  private timestamp = 0
  private readonly started = Date.now()
  private readonly details: CreditDetails
  private readonly sessionId: string

  constructor(options: GenerateOptions, attempt?: Attempt) {
    this.sessionId = options.sessionId || '_unscoped'
    this.details = { model: options.model, ...attempt }
    if (options.purpose !== undefined) this.details.purpose = options.purpose
  }

  readonly add = (credits: number): void => {
    if (this.total === undefined) this.timestamp = Date.now()
    this.total = (this.total ?? 0) + credits
  }

  readonly noteEstimate = (estimated: boolean): void => {
    this.details.estimated = estimated
  }

  observe(chunk: StreamChunk): void {
    if (chunk.type === 'usage') {
      // DSH separates cache reads/writes from uncached prompt tokens.
      this.details.inputTokens = chunk.usage.inputTokens + (chunk.usage.cacheReadTokens ?? 0) + (chunk.usage.cacheWriteTokens ?? 0)
      this.details.outputTokens = chunk.usage.outputTokens
    }
    if (chunk.type === 'finish') this.details.outcome = chunk.reason.kind
  }

  close(record: CreditRecorder, accountId?: string): void {
    if (this.total === undefined) return
    const credits = this.total
    this.total = undefined
    this.details.durationMs = Math.max(0, Date.now() - this.started)
    this.details.outcome ??= 'interrupted'
    if (accountId) this.details.accountId = accountId
    try {
      record(this.sessionId, credits, this.details, this.timestamp)
    } catch {
      // A failed usage observer must never turn a paid response into a retry.
    }
  }
}
