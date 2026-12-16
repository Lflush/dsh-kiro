/** Persistent per-session Kiro credit metering ledger. */
/** Aggregated credit usage over a time window. */
export interface CreditSummary {
    credits: number;
    calls: number;
}
/**
 * Append-only per-session JSONL ledger recording Kiro meteringEvent credits.
 *
 * Serializes writes per session so a `turn/end` UI query immediately following
 * stream completion observes every credit entry emitted during the turn.
 */
export declare class KiroCreditLedger {
    private readonly directory;
    private readonly pending;
    constructor(directory: string);
    private fileFor;
    /**
     * Record one metered provider call for a session.
     * @param sessionId - DSH session id.
     * @param credits - non-negative finite credit usage.
     * @param timestamp - epoch ms (defaults to `Date.now()`).
     */
    record(sessionId: string, credits: number, timestamp?: number): Promise<void>;
    /**
     * Sum metered credits recorded inside an inclusive epoch-ms window.
     * @param sessionId - DSH session id.
     * @param from - inclusive start timestamp (defaults to 0).
     * @param to - inclusive end timestamp (defaults to +Infinity).
     * @returns total credits and metered call count.
     */
    sum(sessionId: string, from?: number, to?: number): Promise<CreditSummary>;
    /**
     * Remove the ledger file for a session, ignoring missing files.
     * @param sessionId - DSH session id.
     */
    remove(sessionId: string): Promise<void>;
}
