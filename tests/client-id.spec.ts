import { describe, expect, it, vi } from 'vitest'
import {
  assertKiroClientVersion,
  KIRO_CLIENT_VERSION,
  kiroUserAgent,
  refreshKiroClientVersion,
} from '../src/client-id.ts'
import { resolveAdapterOptions } from '../src/index.ts'

describe('kiro client version identifier', () => {
  it('includes a versioned KiroIDE user-agent by default', () => {
    expect(kiroUserAgent()).toBe(`aws-sdk-js/3.738.0 KiroIDE-${KIRO_CLIENT_VERSION}`)
  })

  it('honors an explicit clientVersion override and rejects malformed values', () => {
    expect(assertKiroClientVersion(' 1.8.0 ')).toBe('1.8.0')
    expect(kiroUserAgent('1.8.0')).toBe('aws-sdk-js/3.738.0 KiroIDE-1.8.0')
    expect(() => assertKiroClientVersion('1.7.43\r\nx-injected: 1')).toThrow(/invalid clientVersion/u)
    expect(resolveAdapterOptions({ clientVersion: '1.9.2' }).clientVersion).toBe('1.9.2')
    expect(resolveAdapterOptions({ clientVersion: '   ' }).clientVersion).toBeUndefined()
  })

  it('ignores a delayed metadata response after unloading the plugin', async () => {
    const lifetime = new AbortController()
    const before = kiroUserAgent()
    let cancelled = false
    await refreshKiroClientVersion(undefined, async (_url, _headers, _proxy, signal) => {
      lifetime.abort()
      cancelled = signal.aborted
      return { status: 200, body: { currentRelease: '9.9.9' } }
    }, lifetime.signal)
    expect(cancelled).toBe(true)
    expect(kiroUserAgent()).toBe(before)
  })

  it('updates the fallback client version from Kiro release metadata and ignores invalid payloads', async () => {
    await refreshKiroClientVersion(
      'http://proxy.example:8080',
      vi.fn().mockResolvedValue({ status: 200, body: { currentRelease: '1.99.0' } }),
    )
    expect(kiroUserAgent()).toBe('aws-sdk-js/3.738.0 KiroIDE-1.99.0')

    await refreshKiroClientVersion(
      undefined,
      vi.fn().mockResolvedValue({ status: 200, body: { currentRelease: 'not-a-version' } }),
    )
    expect(kiroUserAgent()).toBe('aws-sdk-js/3.738.0 KiroIDE-1.99.0')

    await refreshKiroClientVersion(
      undefined,
      vi.fn().mockRejectedValue(new Error('offline')),
    )
    expect(kiroUserAgent()).toBe('aws-sdk-js/3.738.0 KiroIDE-1.99.0')

    await refreshKiroClientVersion(
      undefined,
      vi.fn().mockResolvedValue({ status: 200, body: { currentRelease: KIRO_CLIENT_VERSION } }),
    )
    expect(kiroUserAgent()).toBe(`aws-sdk-js/3.738.0 KiroIDE-${KIRO_CLIENT_VERSION}`)
  })
})
