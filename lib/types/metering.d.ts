/** Correlate Kiro transport calls with the Host's live, session-scoped attempts. */
import type { GenerateOptions, StreamChunk } from '@deepseek-ai/dsh-llm';
import type { CreditDetails } from './credits.ts';
interface AgentIdentity {
    readonly id: string;
}
interface Attempt {
    turn: number;
    step: number;
    attemptId: string;
}
interface MeteringEvents {
    on(event: 'agent/request', listener: (payload: {
        agent: AgentIdentity;
        turn: number;
        step: number;
        signal: AbortSignal;
    }, next: () => Promise<unknown>) => Promise<unknown>): void;
    on(event: 'agent/assistant-stream', listener: (payload: {
        agent: AgentIdentity;
        frame: ({
            type: 'start';
        } & Attempt) | {
            type: 'chunk' | 'end';
            attemptId: string;
        };
    }) => void): void;
}
/** Bind to the same abort signal the loop forwards to the adapter. A session
 * alone is insufficient: other traffic can run alongside a visible reply. */
export declare function observeAttempts(ctx: MeteringEvents): (options: GenerateOptions) => Attempt | undefined;
export type CreditRecorder = (sessionId: string, credits: number, details: CreditDetails, timestamp: number) => void;
/** One HTTP response can contain several metering frames. Count the response
 * once, even if the consumer stops before the final chunk. Never infer a fee. */
export declare class CallMeter {
    private total;
    private timestamp;
    private readonly started;
    private readonly details;
    private readonly sessionId;
    constructor(options: GenerateOptions, attempt?: Attempt);
    readonly add: (credits: number) => void;
    readonly noteEstimate: (estimated: boolean) => void;
    observe(chunk: StreamChunk): void;
    close(record: CreditRecorder, accountId?: string): void;
}
export {};
