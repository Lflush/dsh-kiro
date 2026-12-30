/** Kiro client-version identification required by the live Kiro service. */

import { getJson } from './transport.ts'

export const KIRO_CLIENT_VERSION = '1.7.43'
const RELEASE_METADATA_URL = 'https://prod.download.desktop.kiro.dev/stable/metadata-darwin-arm64-stable.json'
const VERSION_PATTERN = /^\d+(?:\.\d+){1,3}$/u

let clientVersion = KIRO_CLIENT_VERSION

/**
 * Validate an explicit Kiro client version override before placing it in HTTP headers.
 * @param value - configured version string such as `1.7.43`.
 * @returns normalized trimmed version string.
 */
export function assertKiroClientVersion(value: string): string {
  const normalized = value.trim()
  if (!VERSION_PATTERN.test(normalized)) {
    throw new Error(`dsh-kiro: invalid clientVersion "${value}"`)
  }
  return normalized
}

/**
 * Build the Kiro IDE user-agent string that Kiro endpoints authorize against.
 * @param overrideVersion - optional validated per-deployment version override.
 * @returns the versioned `aws-sdk-js/... KiroIDE-<version>` identifier.
 */
export function kiroUserAgent(overrideVersion?: string): string {
  return `aws-sdk-js/3.738.0 KiroIDE-${overrideVersion ?? clientVersion}`
}

/**
 * Refresh the fallback Kiro IDE version from Kiro's public release metadata feed.
 * Best-effort: any transport or parse failure keeps the current version intact.
 */
export async function refreshKiroClientVersion(
  proxyUrl: string | undefined,
  request: typeof getJson = getJson,
  lifetime?: AbortSignal,
): Promise<void> {
  try {
    const timeout = AbortSignal.timeout(5_000)
    const signal = lifetime === undefined ? timeout : AbortSignal.any([timeout, lifetime])
    signal.throwIfAborted()
    const response = await request(RELEASE_METADATA_URL, {}, proxyUrl, signal)
    if (signal.aborted) return
    const latest = (response.body as { currentRelease?: unknown } | null)?.currentRelease
    if (response.status === 200 && typeof latest === 'string' && VERSION_PATTERN.test(latest)) {
      clientVersion = latest
    }
  } catch {
    // Keep the compiled-in version when the release feed is unreachable.
  }
}
