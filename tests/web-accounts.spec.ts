import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { KiroAccountStore } from '../src/accounts.ts'
import { KiroCreditLedger } from '../src/credits.ts'
import { resolveAdapterOptions } from '../src/index.ts'
import { saveManagedCredentials } from '../src/login.ts'
import { FileModelSettingsStore } from '../src/model-settings.ts'
import { registerWebApi } from '../src/web.ts'
import type { WebDependencies } from '../src/web.ts'

let home: string
let ledger: KiroCreditLedger
let directory: string
let handler: (request: IncomingMessage, response: ServerResponse) => Promise<void>
let getBalance: (id: string, force: boolean) => Promise<unknown>

/** Drive one request through the registered Kiro API handler. */
async function call(method: string, path: string, body?: unknown): Promise<{ status: number; value: any }> {
  const chunks = body === undefined ? [] : [Buffer.from(JSON.stringify(body))]
  const request = {
    method,
    url: path,
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) yield chunk
    },
  } as unknown as IncomingMessage
  let status = 0
  let payload = ''
  const response = {
    writeHead: (code: number) => { status = code },
    end: (value: string) => { payload = value },
  } as unknown as ServerResponse
  await handler(request, response)
  return { status, value: payload.length === 0 ? undefined : JSON.parse(payload) }
}

/** One credential record shaped like a stored account credential. */
function credential(accessToken: string, clientIdHash?: string): Record<string, unknown> {
  return {
    accessToken,
    refreshToken: accessToken + '-refresh',
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    region: 'us-east-1',
    authMethod: 'builder-id',
    ...clientIdHash === undefined ? {} : { clientIdHash },
  }
}

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'dsh-kiro-web-'))
  process.env.DSH_HOME = home
  directory = join(home, 'storages', 'kiro-auth')
  ledger = new KiroCreditLedger(join(home, 'storages', 'kiro-credits'))
  getBalance = async () => { throw new Error('unexpected balance request') }
  const ctx = {
    emit: () => undefined,
    logger: { warn: () => undefined, error: () => undefined },
    inject: (_names: string[], use: (scope: unknown) => void) => {
      use({
        effect: (run: () => unknown) => run(),
        webServer: {
          register: (options: { handler: typeof handler }) => {
            handler = options.handler
            return () => undefined
          },
        },
      })
    },
  }
  const dependencies = {
    credits: ledger,
    managedDirectory: directory,
    options: () => resolveAdapterOptions({ region: 'us-east-1' }),
    discovery: { current: () => undefined, clear: () => undefined, list: async () => [] },
    modelSettings: new FileModelSettingsStore(),
    usage: { current: () => undefined, clear: () => undefined, get: async () => ({}),
      getForAccount: (_connection: unknown, _signal: AbortSignal, id: string, force: boolean) => getBalance(id, force) },
    resolveToken: async () => { throw new Error('not used by these routes') },
  } as unknown as WebDependencies
  registerWebApi(ctx as never, dependencies)
})

afterEach(async () => {
  delete process.env.DSH_HOME
  await rm(home, { recursive: true, force: true })
})

describe('local model favorites', () => {
  it('stars an unchecked model without login or changes to the model selection', async () => {
    const catalog = (await call('GET', '/kiro/api/models')).value.value
    const id = catalog.models[0].id
    const disabled = await call('POST', '/kiro/api/models', { scopeModelIds: [id], enabledModelIds: [] })
    expect(disabled.status).toBe(200)
    const starred = await call('POST', '/kiro/api/models/favorite', { id, favorite: true })
    expect(starred.status).toBe(200)
    expect(starred.value.value.enabledModelIds).toEqual(disabled.value.value.enabledModelIds)
    expect((await call('GET', '/kiro/api/models')).value.value.models).toContainEqual(
      expect.objectContaining({ id, favorite: true, enabled: false, family: expect.any(String) }))
  })

  it('rejects invalid edits and out-of-catalog targets', async () => {
    for (const body of [{ favorite: true }, { id: 'missing-model', favorite: true }, { id: 'auto', favorite: 'no' }]) {
      expect((await call('POST', '/kiro/api/models/favorite', body)).status).toBe(400)
    }
    for (const scopeModelIds of [[], 'bad', ['missing-model']]) {
      expect((await call('POST', '/kiro/api/models', { scopeModelIds, enabledModelIds: [] })).status).toBe(400)
    }
  })
})

describe('local credit API', () => {
  it('aggregates across sessions without a login and keeps auxiliary work out of the reply', async () => {
    await ledger.record('s', 1, Date.now(), { turn: 9, model: 'auto' })
    await ledger.record('s', 0.125, Date.now(), { purpose: 'session-title' })
    const stats = await call('GET', '/kiro/api/credits/stats?period=month')
    expect(stats.value.value).toMatchObject({ credits: 1.125, period: 'month', calls: 2 })
    const result = await call('GET', '/kiro/api/turn-credits?sessionId=s&turn=9&from=1&to=2')
    expect(result.value.value).toEqual({ credits: 1, calls: 1, sessionCredits: 1.125 })
    const legacy = await call('GET', '/kiro/api/turn-credits?sessionId=s')
    expect(legacy.value.value).toEqual({ credits: 1.125, calls: 2 })
  })

  it.each(['all', '7d', '30d'])('pages through %s without mixing in newer calls', async period => {
    const now = Date.now()
    await ledger.record('test', 0.009028, now, { purpose: 'session-title', accountId: 'source:kiro', attemptId: 'private' })
    const stats = await call('GET', `/kiro/api/credits/stats?period=${period}`)
    const cutoff = stats.value.value.to
    await ledger.record('test', 1, cutoff + 1)
    const result = await call('GET', `/kiro/api/credits/details?period=${period}&offset=0&limit=1&to=${cutoff}`)
    expect(result.value.value).toMatchObject({ total: 1, items: [{ credits: 0.009028, purpose: 'session-title', accountId: 'source:kiro' }] })
    expect(JSON.stringify(result.value)).not.toContain('private')
  })

  it.each(['credits/details?offset=-1', 'credits/details?limit=51', 'credits/details?limit=1.5',
    'credits/details?to=NaN', 'credits/details?period=year', 'credits/stats?period=year', 'turn-credits?sessionId=s&turn=2',
    'turn-credits?sessionId=s&turn=-1&from=0&to=1', 'turn-credits?sessionId=s&turn=0&from=2&to=1'])('rejects %s', async path => {
    expect((await call('GET', '/kiro/api/' + path)).status).toBe(400)
  })
})

describe('Kiro account API', () => {
  it('renames a non-active account with optimistic locking and leaves credential revisions intact', async () => {
    const store = new KiroAccountStore(directory)
    const { accountId } = await store.upsert({ credential: credential('test-only-secret') })
    await store.upsert({ credential: credential('other'), activate: true })
    const before = await store.snapshot()
    expect(before.activeAccountId).not.toBe(accountId)
    const body = { accountId, revision: before.revision, label: '  个人  ' }
    for (const label of ['', '    ', 'a\nb', 'x'.repeat(321), 42]) {
      expect((await call('POST', '/kiro/api/accounts/rename', { ...body, label })).status).toBe(400)
    }
    const updated = await call('POST', '/kiro/api/accounts/rename', body)
    expect(updated.status).toBe(200)
    expect(JSON.stringify(updated.value)).not.toContain('test-only-secret')
    expect((await store.snapshot()).activeAccountId).toBe(before.activeAccountId)
    const row = (await store.snapshot()).accounts.find(a => a.id === accountId)
    expect(row?.label).toBe('个人')
    expect(row?.credentialRevision).toBe(before.accounts.find(a => a.id === accountId)?.credentialRevision)
    expect((await call('POST', '/kiro/api/accounts/rename', body)).status).toBe(409)
    expect((await call('POST', '/kiro/api/accounts/rename', { accountId, label: 'old tab' })).status).toBe(400)
  })

  it('queries only the requested stored account and discards responses after removal', async () => {
    const store = new KiroAccountStore(directory)
    const { accountId } = await store.upsert({ credential: credential('one') })
    const active = await store.upsert({ credential: credential('two'), activate: true })
    expect((await store.snapshot()).activeAccountId).toBe(active.accountId)
    const path = '/kiro/api/accounts/usage'
    const calls: unknown[] = []
    getBalance = async (id, force) => { calls.push([id, force]); return { plan: 'example', rows: [] } }
    expect((await call('POST', path, { accountId: 'unknown' })).status).toBe(404)
    expect((await call('POST', path, { accountId, force: 'true' })).status).toBe(400)
    const result = await call('POST', path, { accountId, force: true })
    expect(result.value.value).toMatchObject({ accountId, usage: { plan: 'example' } })
    expect(calls).toEqual([[accountId, true]])
    expect((await store.snapshot()).activeAccountId).toBe(active.accountId)
    getBalance = async () => { throw new Error('provider-private') }
    expect(JSON.stringify(await call('POST', path, { accountId }))).not.toContain('provider-private')
    getBalance = async () => { await store.remove(accountId); return { plan: 'removed' } }
    expect((await call('POST', path, { accountId })).status).toBe(404)
  })

  it('lists no accounts before anything is stored', async () => {
    const result = await call('GET', '/kiro/api/accounts')
    expect(result.status).toBe(200)
    expect(result.value.value).toMatchObject({ activeAccountId: null, accounts: [] })
  })

  it('reports every stored account through status', async () => {
    const store = new KiroAccountStore(directory)
    const first = await store.upsert({ credential: credential('one') })
    await store.upsert({ credential: credential('two'), authMethod: 'google' })
    const result = await call('GET', '/kiro/api/status')
    expect(result.status).toBe(200)
    expect(result.value.value.accounts.accounts).toHaveLength(2)
    expect(result.value.value.activeAccountId).toBe(first.accountId)
  })

  it('switches the active account and mirrors it into the legacy file', async () => {
    const store = new KiroAccountStore(directory)
    await store.upsert({ credential: credential('one') })
    const second = await store.upsert({ credential: credential('two'), authMethod: 'google' })
    const result = await call('POST', '/kiro/api/accounts/activate', { accountId: second.accountId })
    expect(result.status).toBe(200)
    expect(result.value.value.activeAccountId).toBe(second.accountId)
    const mirror = JSON.parse(await readFile(join(directory, 'kiro-auth-token.json'), 'utf8'))
    expect(mirror.accessToken).toBe('two')
  })

  it('refuses to switch to an account that is not stored', async () => {
    const result = await call('POST', '/kiro/api/accounts/activate', { accountId: 'missing' })
    expect(result.status).toBe(500)
    expect(result.value.error).toContain('not stored')
  })

  it('requires a revision field to be a non-negative integer', async () => {
    const store = new KiroAccountStore(directory)
    const added = await store.upsert({ credential: credential('one') })
    const result = await call('POST', '/kiro/api/accounts/activate', { accountId: added.accountId, revision: 'two' })
    expect(result.status).toBe(500)
    expect(result.value.error).toContain('revision')
  })

  it('requires a replacement to remove the active account', async () => {
    const store = new KiroAccountStore(directory)
    const first = await store.upsert({ credential: credential('one') })
    const second = await store.upsert({ credential: credential('two'), authMethod: 'google' })
    const refused = await call('POST', '/kiro/api/accounts/remove', { accountId: first.accountId })
    expect(refused.status).toBe(500)
    expect(refused.value.error).toContain('replacement')
    const removed = await call('POST', '/kiro/api/accounts/remove', {
      accountId: first.accountId,
      replacementId: second.accountId,
    })
    expect(removed.status).toBe(200)
    expect(removed.value.value.activeAccountId).toBe(second.accountId)
    expect(removed.value.value.accounts.accounts.map((account: { id: string }) => account.id))
      .toEqual([second.accountId])
  })


  it('selects the account a login added and leaves a re-login alone', async () => {
    const store = new KiroAccountStore(directory)
    const first = await store.upsert({ credential: credential('one') })
    const second = await store.upsert({ credential: credential('two'), authMethod: 'google' })
    // Adding through the login path activates the credential just entered...
    const added = await saveManagedCredentials(directory, {
      accessToken: 'three',
      refreshToken: 'three-refresh',
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      region: 'us-east-1',
      authMethod: 'google',
    })
    expect((await store.snapshot()).activeAccountId).toBe(added.accountId)
    // ...while re-authenticating a named account does not move the selection.
    await saveManagedCredentials(directory, {
      accessToken: 'one-again',
      refreshToken: 'one-refresh',
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      region: 'us-east-1',
      authMethod: 'builder-id',
    }, { accountId: first.accountId })
    const snapshot = await store.snapshot()
    expect(snapshot.activeAccountId).toBe(added.accountId)
    expect(snapshot.accounts.map((account: { id: string }) => account.id).sort())
      .toEqual([first.accountId, second.accountId, added.accountId].sort())
  })

  it('deletes the device registration of the account it removes', async () => {
    const hash = 'a'.repeat(64)
    const store = new KiroAccountStore(directory)
    const first = await store.upsert({ credential: credential('one', hash) })
    const second = await store.upsert({ credential: credential('two'), authMethod: 'google' })
    await writeFile(join(directory, hash + '.json'), JSON.stringify({ clientId: 'c', clientSecret: 's' }), { mode: 0o600 })
    const result = await call('POST', '/kiro/api/accounts/remove', {
      accountId: first.accountId,
      replacementId: second.accountId,
    })
    expect(result.status).toBe(200)
    await expect(stat(join(directory, hash + '.json'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('leaves the installation signed out after the last account goes', async () => {
    const store = new KiroAccountStore(directory)
    const only = await store.upsert({ credential: credential('one') })
    const result = await call('POST', '/kiro/api/accounts/remove', { accountId: only.accountId })
    expect(result.status).toBe(200)
    expect(result.value.value.accounts.accounts).toEqual([])
    expect(result.value.value.accounts.activeAccountId).toBeNull()
    await expect(stat(join(directory, 'kiro-auth-token.json'))).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
