/** Kiro client-version identification required by the live Kiro service. */
import { getJson } from './transport.ts';
export declare const KIRO_CLIENT_VERSION = "1.7.43";
/**
 * Validate an explicit Kiro client version override before placing it in HTTP headers.
 * @param value - configured version string such as `1.7.43`.
 * @returns normalized trimmed version string.
 */
export declare function assertKiroClientVersion(value: string): string;
/**
 * Build the Kiro IDE user-agent string that Kiro endpoints authorize against.
 * @param overrideVersion - optional validated per-deployment version override.
 * @returns the versioned `aws-sdk-js/... KiroIDE-<version>` identifier.
 */
export declare function kiroUserAgent(overrideVersion?: string): string;
/**
 * Refresh the fallback Kiro IDE version from Kiro's public release metadata feed.
 * Best-effort: any transport or parse failure keeps the current version intact.
 */
export declare function refreshKiroClientVersion(proxyUrl: string | undefined, request?: typeof getJson, lifetime?: AbortSignal): Promise<void>;
