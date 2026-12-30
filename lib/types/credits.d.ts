/** Persistent per-session Kiro credit metering ledger. */
interface CreditMetrics {
    durationMs?: number;
    inputTokens?: number;
    outputTokens?: number;
    /** Absent when historical counts have unknown provenance. */
    estimated?: boolean;
}
/** Only provider/request identifiers and numeric counters, never request or credential objects. */
export interface CreditDetails extends CreditMetrics {
    model?: string;
    accountId?: string;
    purpose?: string;
    turn?: number;
    step?: number;
    attemptId?: string;
    outcome?: string;
}
export interface CreditSummary {
    credits: number;
    calls: number;
}
export interface CreditTurnSummary extends CreditSummary, CreditMetrics {
    sessionCredits: number;
}
export type CreditPeriod = 'today' | 'week' | 'month' | '7d' | '30d' | 'all';
export interface CreditCall extends CreditMetrics {
    timestamp: number;
    credits: number;
    sessionId: string;
    model: string;
    accountId: string;
    purpose: string;
    turn?: number;
    step?: number;
    outcome?: string;
    legacy: boolean;
}
export interface CreditPage {
    period: CreditPeriod;
    from: number;
    to: number;
    items: CreditCall[];
    total: number;
}
export interface CreditBucket extends CreditSummary {
    key: string;
}
export interface CreditStats extends CreditSummary {
    period: CreditPeriod;
    from: number;
    to: number;
    days: CreditBucket[];
    models: CreditBucket[];
    accounts: CreditBucket[];
    purposes: CreditBucket[];
    sessions: CreditBucket[];
    legacyCalls: number;
}
/** Append-only ledger. Serialize reads, writes and deletes for each session, not globally. */
export declare class KiroCreditLedger {
    private readonly directory;
    private readonly pending;
    private readonly cache;
    private cachedCalls;
    constructor(directory: string);
    private serial;
    private take;
    private visit;
    /** Persist one metered call. The marker distinguishes metadata-free new chats from v1 rows. */
    record(sessionId: string, credits: number, timestamp?: number, details?: CreditDetails): Promise<void>;
    /** Original API: inclusive bounds, all purposes. */
    sum(sessionId: string, from?: number, to?: number): Promise<CreditSummary>;
    /** Exact turn takes precedence over time. Only unnumbered chat calls use [from, to). */
    turnSummary(sessionId: string, turn: number, from: number, to: number): Promise<CreditTurnSummary>;
    /** Use one source and identical time bounds for summaries and per-call pages. */
    private visitRange;
    /** Stable newest-first pages. Keep only a bounded prefix even for a very deep
     * offset; continue from its final key in another pass when necessary. */
    details(period: CreditPeriod, offset: number, limit: number, now?: number): Promise<CreditPage>;
    /** Host-local calendar boundaries, Monday-based week, through and including `now`. */
    stats(period: CreditPeriod, now?: number): Promise<CreditStats>;
    remove(sessionId: string): Promise<void>;
}
export {};
