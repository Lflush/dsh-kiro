import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * A render harness for the shipped settings page.
 *
 * `client/index.cjs` is registered into the host's module loader and builds its
 * tree with `React.createElement`. The contract tests read its source; this one
 * runs it, so a page that throws, drops the account list, or wires a button to
 * the wrong endpoint fails here rather than in the browser.
 */

interface Element {
  type: unknown
  props: Record<string, any>
}

/** React subset the page uses: elements, hooks, and Fragment. */
function createReact(): Record<string, any> {
  const state: { slots: any[]; index: number; effects: (() => void)[] } = { slots: [], index: 0, effects: [] }
  const same = (a: unknown, b: unknown): boolean =>
    Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, index) => value === b[index])

  const React: Record<string, any> = {
    Fragment: Symbol('Fragment'),
    useId: () => 'turn-panel-id',
    createElement(type: unknown, props: Record<string, any> | null, ...children: unknown[]): Element {
      const flattened = children.length === 1 ? children[0] : children
      return { type, props: { ...props, ...children.length === 0 ? {} : { children: flattened } } }
    },
    useState(initial: unknown): [unknown, (next: unknown) => void] {
      const index = state.index++
      if (!(index in state.slots)) state.slots[index] = typeof initial === 'function' ? (initial as () => unknown)() : initial
      return [state.slots[index], (next: unknown) => {
        state.slots[index] = typeof next === 'function' ? next(state.slots[index]) : next
      }]
    },
    useMemo(factory: () => unknown, deps: unknown[]): unknown {
      const index = state.index++
      const previous = state.slots[index] as { value: unknown; deps: unknown[] } | undefined
      if (previous === undefined || !same(previous.deps, deps)) state.slots[index] = { value: factory(), deps }
      return (state.slots[index] as { value: unknown }).value
    },
    useCallback(callback: unknown, deps: unknown[]): unknown {
      return React['useMemo'](() => callback, deps)
    },
    useRef(initial: unknown): unknown {
      return React['useMemo'](() => ({ current: initial }), [])
    },
    useSyncExternalStore(_subscribe: unknown, getSnapshot: () => unknown): unknown {
      return getSnapshot()
    },
    useEffect(effect: () => void, deps: unknown[]): void {
      const index = state.index++
      const previous = state.slots[index] as { deps: unknown[]; cleanup?: () => void } | undefined
      if (previous === undefined || !same(previous.deps, deps)) {
        state.slots[index] = { deps }
        state.effects.push(() => {
          previous?.cleanup?.()
          state.slots[index].cleanup = effect()
        })
      }
    },
  }
  return {
    React,
    /** Render one pass of a component, running the effects it newly scheduled. */
    render(component: (props: any) => unknown, props: unknown): Element {
      state.index = 0
      state.effects = []
      const tree = component(props) as Element
      if (tree?.props?.['ref']) tree.props['ref'].current = tree
      const scheduled = state.effects
      state.effects = []
      for (const effect of scheduled) effect()
      return tree
    },
  }
}

/** Depth-first list of every element in a tree. */
function findAll(node: unknown, found: Element[] = []): Element[] {
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, found)
    return found
  }
  if (typeof node !== 'object' || node === null) return found
  const element = node as Element
  if (!('type' in element) || !('props' in element)) return found
  found.push(element)
  findAll(element.props['children'], found)
  return found
}

/** Concatenated text of one element subtree. */
function textOf(node: unknown): string {
  if (typeof node === 'string') return node
  if (typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node !== 'object' || node === null) return ''
  return textOf((node as Element).props?.['children'])
}

/** Whether one element carries a class token. */
function hasClass(element: Element, name: string): boolean {
  return String(element.props?.['className'] ?? '').split(/\s+/u).includes(name)
}

/** The first button whose whole label is one string. */
function findButton(tree: Element, label: string): Element | undefined {
  return findAll(tree).find(element => element.type === 'button' && textOf(element) === label)
}

/** One status payload shaped exactly like the running server's. */
function statusPayload(
  accounts: unknown[],
  activeAccountId: string | null,
  contextWindowCap?: number,
): Record<string, unknown> {
  return {
    authenticated: accounts.length > 0,
    credentialSource: accounts.length > 0 ? 'dsh' : 'none',
    authMethod: 'builder-id',
    region: 'us-east-1',
    profileArn: 'arn:aws:codewhisperer:us-east-1:123456789012:profile/TEST',
    accounts: { revision: 3, activeAccountId, accounts, migrated: false },
    activeAccountId,
    login: { status: 'idle' },
    models: { source: 'live', models: [], enabledModelIds: [] },
    usage: undefined,
    ...contextWindowCap === undefined ? {} : { contextWindowCap },
  }
}

let restore: (() => void)[] = []

beforeEach(() => {
  restore = []
})

afterEach(() => {
  for (const undo of restore.reverse()) undo()
  vi.restoreAllMocks()
})

describe('the shipped settings page and composer chip', () => {
  /** Load the shipped page and render it against one status payload. */
  async function renderPage(
    payload: Record<string, unknown>,
    usage?: Record<string, unknown>,
    only: 'settings' | 'stats' | 'quota' | 'turn-credits' = 'settings',
    selected: { provider: string; model: string } = { provider: 'kiro', model: 'claude-opus-5' },
    turnCredits?: { credits: number; calls: number; sessionCredits?: number; inputTokens?: number; outputTokens?: number; estimated?: boolean; durationMs?: number },
    turnProps?: Record<string, unknown>,
    options: {
      stats?: (path: string) => unknown
      saveModels?: (path: string, body: any) => unknown
      accountAction?: (path: string, body: any) => unknown
      statsProps?: { sessionTitles?: ReadonlyMap<string, string>; openSession?: (id: string) => void; currentSessionId?: string }
      locale?: string
      enabled?: boolean
      alertStorage?: { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void }
      observer?: unknown
      catalog?: Record<string, unknown>
      open?: (id: string) => void
      close?: () => void
    } = {},
  ): Promise<{
    tree: Element | null
    rerender: () => Element | null
    calls: { path: string; method: string | undefined; body: unknown }[]
  }> {
    const calls: { path: string; method: string | undefined; body: unknown }[] = []
    const source = readFileSync(new URL('../client/index.cjs', import.meta.url), 'utf8')

    const original = {
      window: (globalThis as any).window,
      document: (globalThis as any).document,
      fetch: (globalThis as any).fetch,
    }
    restore.push(() => {
      for (const [key, value] of Object.entries(original)) {
        if (value === undefined) delete (globalThis as any)[key]
        else (globalThis as any)[key] = value
      }
    })

    let registration: any
    const win: any = {
      __ModuleLoader__: { load: (definition: unknown) => { registration = definition } },
      IntersectionObserver: options.observer,
      localStorage: options.alertStorage ?? { getItem: () => String(options.enabled !== false) },
      setInterval: () => 0,
      clearInterval: () => undefined,
      setTimeout: (callback: () => void) => { callback(); return 0 },
      clearTimeout: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      requestAnimationFrame: (callback: () => void) => { callback(); return 0 },
      confirm: () => true,
      location: { href: 'http://localhost/' },
    }
    ;(globalThis as any).window = win
    ;(globalThis as any).document = {
      getElementById: () => null,
      createElement: () => ({ style: {}, appendChild: () => undefined }),
      head: { appendChild: () => undefined },
      body: { appendChild: () => undefined },
      documentElement: {},
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }
    ;(globalThis as any).fetch = async (url: string, init?: { method?: string; body?: string }) => {
      const path = String(url).replace('/kiro/api', '')
      calls.push({
        path,
        method: init?.method,
        body: init?.body === undefined ? undefined : JSON.parse(init.body),
      })
      const value = path.startsWith('/usage')
        ? usage
        : path.startsWith('/turn-credits')
          ? turnCredits
          : path.startsWith('/credits/stats?') || path.startsWith('/credits/details?')
            ? await options.stats?.(path)
            : options.saveModels && path.startsWith('/models')
              ? options.saveModels(path, calls.at(-1)?.body)
              : options.accountAction && path.startsWith('/accounts/')
                ? await options.accountAction(path, calls.at(-1)?.body)
                : payload
      if (value === undefined) {
        return { ok: false, status: 500, json: async () => ({ ok: false, error: 'no ' + path }) }
      }
      return { ok: true, status: 200, json: async () => ({ ok: true, value }) }
    }

    // eslint-disable-next-line no-eval
    ;(0, eval)(source)
    expect(registration?.id).toBe('dsh-kiro')

    const hooks = createReact()
    const module = registration.factory((name: string) => {
      if (name === 'react') return hooks.React
      throw new Error('unexpected module ' + name)
    })

    let renderSettings: ((props: unknown) => unknown) | undefined
    let renderQuota: ((props: unknown) => unknown) | undefined
    let renderTurnCredits: ((props: unknown) => unknown) | undefined
    const directory = {
      getSnapshot: () => ({ status: 'ready', current: selected, routable: true }),
      subscribe: () => () => undefined,
    }
    const scope: any = {
      effect: () => undefined,
      slots: {
        inject: (_name: string, use: () => void) => use(),
        register: (options: { name?: string }, render: (props: unknown) => unknown) => {
          if (options.name === 'conversation.input.right') renderQuota = render
          else if (options.name === 'conversation.chat.assistant-actions') renderTurnCredits = render
          else if (options.name === 'settings.section') renderSettings = render
        },
      },
      modelDirectories: { directoryFor: () => ({ store: directory }) },
    }
    module.apply({
      ...scope,
      get: (name: string) => name === 'uiWorkspace' && options.open ? { openSession: options.open } : undefined,
      inject: (_names: string[], use: (injected: unknown) => void) => use(scope),
      locale: {
        register: () => undefined,
        bind: () => (key: string) => key,
        getLocale: () => ({ active: options.locale ?? 'en' }),
      },
    })
    expect(renderSettings).toBeDefined()
    expect(renderQuota).toBeDefined()
    expect(renderTurnCredits).toBeDefined()

    // One root per load; the always-mounted stats card, when requested, gets
    // the same hook positions after its parent in every render pass.
    const mounted = (only === 'quota'
      ? renderQuota!({ directory })
      : only === 'turn-credits'
        ? renderTurnCredits!(turnProps ?? {})
        : renderSettings!({ close: options.close, useSessions: (select: (list: unknown) => unknown) =>
            select({ byId: options.catalog ?? {}, ids: Object.keys(options.catalog ?? {}) }) })) as Element
    const component = mounted.type as (props: unknown) => unknown
    const rerender = (): Element | null => hooks.render((props: unknown) => {
      const tree = component(props)
      if (only !== 'stats') return tree
      const stats = findAll(tree).find(node => typeof node.type === 'function' && node.type.name === 'KiroCreditStats')
      if (typeof stats?.type !== 'function') throw new Error('Missing KiroCreditStats')
      return stats.type({ ...stats.props, ...options.statsProps })
    }, mounted.props) as Element | null
    let tree = rerender()
    // The status read is a promise, and an effect that reacts to it runs after
    // the pass that saw it: two turns settle the page the user ends up looking at.
    await new Promise(resolve => setTimeout(resolve, 0))
    tree = rerender()
    await new Promise(resolve => setTimeout(resolve, 0))
    tree = rerender()
    return { tree, rerender, calls }
  }

  it('lists every account, marks the active one, and offers the others', async () => {
    const { tree } = await renderPage(statusPayload([
      {
        id: 'one', label: 'Work', authMethod: 'builder-id', region: 'us-east-1',
        active: true, createdAt: 1, updatedAt: 1, credentialRevision: 0, state: 'ready',
      },
      {
        id: 'two', label: 'Personal', authMethod: 'google', region: 'eu-central-1',
        active: false, createdAt: 2, updatedAt: 2, credentialRevision: 1, state: 'refresh-required',
      },
    ], 'one'))

    const rows = findAll(tree).filter(element => hasClass(element, 'dshk-account'))
    expect(rows).toHaveLength(2)
    expect(textOf(rows[0])).toContain('Work')
    expect(textOf(rows[0])).toContain('Active')
    expect(textOf(rows[1])).toContain('Personal')
    expect(textOf(rows[1])).toContain('Refreshes on next use')
    // Only the inactive account offers to be switched to.
    const switchedTo = rows.map(row => findAll(row).some(element => element.type === 'button' && textOf(element) === 'Use'))
    expect(switchedTo).toEqual([false, true])
    expect(textOf(tree)).toContain('Sign out all')
  })

  const accountRows = [
    { id: 'one', label: 'Work', active: true, state: 'ready', credentialRevision: 1 },
    { id: 'two', label: 'Personal', active: false, state: 'ready', credentialRevision: 1 },
  ]

  it('edits a managed account label with its original revision and rejects whitespace', async () => {
    const view = await renderPage(statusPayload(accountRows, 'one'), usagePayload(62), 'settings', undefined, undefined, undefined, {
      locale: 'zh-CN', accountAction: (_, body) => statusPayload(accountRows.map(row =>
        row.id === body.accountId ? { ...row, label: body.label } : row), 'one'),
    })
    findButton(view.tree!, '改备注')!.props['onClick']()
    setFilter(view.rerender(), '账号备注', '    ')
    expect(findButton(view.rerender()!, '保存')?.props['disabled']).toBe(true)
    setFilter(view.rerender(), '账号备注', ' 主账号 ')
    await findAll(view.rerender()).find(el => hasClass(el, 'dshk-rename'))!.props['onSubmit']({ preventDefault: vi.fn() })
    expect(view.calls.filter(call => call.path.startsWith('/accounts/'))).toEqual([
      { path: '/accounts/rename', method: 'POST', body: { accountId: 'one', label: '主账号', revision: 3 } },
    ])
    expect(textOf(view.rerender())).toContain('主账号')
    expect(textOf(view.rerender())).toContain('备注已保存')
  })

  it('loads inactive balances on demand, preserves the last reading on failure and never activates', async () => {
    const view = await renderPage(statusPayload(accountRows, 'one'), usagePayload(62), 'settings', undefined, undefined, undefined, {
      accountAction: (_, body) => body.force ? undefined : {
        accountId: body.accountId, revision: 3, usage: { ...usagePayload(12), plan: 'Personal Plan' },
      },
    })
    expect(view.calls.some(call => call.path.startsWith('/accounts/'))).toBe(false)
    await findButton(view.tree!, 'Check balance')!.props['onClick']()
    const rows = findAll(view.rerender()).filter(el => hasClass(el, 'dshk-account'))
    expect(textOf(rows[0])).toContain('KIRO PRO+')
    expect(textOf(rows[0])).not.toContain('Personal Plan')
    expect(textOf(rows[1])).toContain('Personal Plan')
    expect(textOf(rows[1])).toContain('61.3 left')
    expect(textOf(rows[1])).toContain('Resets')
    await findButton(view.rerender()!, 'Refresh balance')!.props['onClick']()
    expect(textOf(view.rerender())).toContain('Could not read this balance')
    expect(textOf(view.rerender())).toContain('Personal Plan')
    findButton(view.rerender()!, 'Hide balance')!.props['onClick']()
    expect(textOf(view.rerender())).not.toContain('Personal Plan')
    expect(view.calls.filter(call => call.path.startsWith('/accounts/'))).toEqual([false, true].map(force => ({
      path: '/accounts/usage', method: 'POST', body: { accountId: 'two', force },
    })))
  })

  it('refuses to show the wrong account and does not create managed controls for IDE sign-in', async () => {
    const view = await renderPage(statusPayload(accountRows, 'one'), usagePayload(62), 'settings', undefined, undefined, undefined, {
      accountAction: () => ({ accountId: 'one', usage: { ...usagePayload(9), plan: 'WRONG' } }),
    })
    await findButton(view.tree!, 'Check balance')!.props['onClick']()
    expect(textOf(view.rerender())).not.toContain('WRONG')
    expect(textOf(view.rerender())).toContain('Could not read this balance')
    const ide = await renderPage({ ...statusPayload([], null), authenticated: true, credentialSource: 'kiro' }, usagePayload(50))
    expect(textOf(ide.tree)).toContain('KIRO PRO+')
    expect(findButton(ide.tree!, 'Rename')).toBeUndefined()
    expect(findButton(ide.tree!, 'Check balance')).toBeUndefined()
  })

  it('re-reads usage once on switching accounts even with identical expiration and method', async () => {
    const view = await renderPage(statusPayload(accountRows, 'one'), usagePayload(62), 'settings', undefined, undefined, undefined, {
      accountAction: () => statusPayload(accountRows.map(row => ({ ...row, active: !row.active })), 'two'),
    })
    expect(view.calls.filter(call => call.path === '/usage')).toHaveLength(1)
    await findButton(view.tree!, 'Use')!.props['onClick']()
    expect(textOf(view.rerender())).not.toContain('KIRO PRO+')
    await new Promise(resolve => setTimeout(resolve, 0))
    const rows = findAll(view.rerender()).filter(el => hasClass(el, 'dshk-account'))
    expect(textOf(rows[0])).not.toContain('KIRO PRO+')
    expect(textOf(rows[1])).toContain('KIRO PRO+')
    expect(view.calls.filter(call => call.path === '/usage')).toHaveLength(2)
  })

  it('switches accounts through the account API when Use is pressed', async () => {
    const { tree, calls } = await renderPage(statusPayload([
      {
        id: 'one', label: 'Work', authMethod: 'builder-id', region: 'us-east-1',
        active: true, createdAt: 1, updatedAt: 1, credentialRevision: 0, state: 'ready',
      },
      {
        id: 'two', label: 'Personal', authMethod: 'google', region: 'eu-central-1',
        active: false, createdAt: 2, updatedAt: 2, credentialRevision: 1, state: 'ready',
      },
    ], 'one'))

    const use = findButton(tree, 'Use')
    expect(use).toBeDefined()
    await (use!.props['onClick'] as () => Promise<void>)()

    expect(calls).toContainEqual({ path: '/accounts/activate', method: 'POST', body: { accountId: 'two' } })
  })

  it('removes the active account by naming a replacement', async () => {
    const { tree, calls } = await renderPage(statusPayload([
      {
        id: 'one', label: 'Work', authMethod: 'builder-id', region: 'us-east-1',
        active: true, createdAt: 1, updatedAt: 1, credentialRevision: 0, state: 'ready',
      },
      {
        id: 'two', label: 'Personal', authMethod: 'google', region: 'eu-central-1',
        active: false, createdAt: 2, updatedAt: 2, credentialRevision: 1, state: 'ready',
      },
    ], 'one'))

    const remove = findButton(tree, 'Remove')
    expect(remove).toBeDefined()
    await (remove!.props['onClick'] as () => Promise<void>)()

    expect(calls).toContainEqual({
      path: '/accounts/remove',
      method: 'POST',
      body: { accountId: 'one', replacementId: 'two' },
    })
  })

  it('renders a signed-out page with no account rows and an add action', async () => {
    const { tree, rerender, calls } = await renderPage(statusPayload([], null))
    expect(findAll(tree).filter(element => hasClass(element, 'dshk-account'))).toHaveLength(0)
    expect(textOf(tree)).toContain('Not signed in')

    // With no account stored the action is the sign-in entry point, and it opens
    // the connect dialog on a page that holds no account.
    const add = findButton(tree, 'Sign in')
    expect(add).toBeDefined()
    await (add!.props['onClick'] as () => void)()
    const opened = rerender()
    expect(textOf(opened)).toContain('Connect Kiro')
    expect(textOf(opened)).toContain('AWS Builder ID')
    expect(textOf(opened)).toContain('IAM Identity Center')
    expect(findAll(opened).some(element => element.type === 'button' && textOf(element).length > 0)).toBe(true)
    expect(calls.every(call => call.method === undefined || call.method === 'GET' || call.method === 'POST')).toBe(true)
  })
  /** One usage payload shaped like the Host's. */
  function usagePayload(remainingPercent: number, extra: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      plan: 'KIRO PRO+',
      fetchedAt: Date.parse('2026-10-11T02:00:00Z'),
      resetAt: '2026-11-01T00:00:00.000Z',
      rows: [{
        id: 'credit', label: 'Credits', used: 1938.7, limit: 2000, remaining: 61.3,
        usedPercent: 100 - remainingPercent, remainingPercent,
        resetAt: '2026-11-01T00:00:00.000Z', kind: 'subscription', ...extra,
      }],
    }
  }

  it('persists valid local thresholds for IDE settings and chip, including the off switch', async () => {
    const cache = new Map<string, string>()
    const alertStorage = { getItem: (key: string) => cache.get(key) ?? null,
      setItem: (key: string, value: string) => { cache.set(key, value) } }
    const ide = { ...statusPayload([], null), authenticated: true, credentialSource: 'kiro' }
    const render = (only: 'settings' | 'quota') => renderPage(ide, usagePayload(28), only, undefined, undefined, undefined, { alertStorage })
    const view = await render('settings')
    setFilter(view.tree, 'Low (%)', '4')
    expect(findButton(view.rerender()!, 'Save')?.props['disabled']).toBe(true)
    expect(cache.size).toBe(0)
    setFilter(view.rerender(), 'Low (%)', '40')
    setFilter(view.rerender(), 'Critical (%)', '30')
    findButton(view.rerender()!, 'Save')!.props['onClick']()
    expect(textOf(view.rerender())).toContain('Below 30%')
    expect(cache.size).toBe(1)
    expect(hasClass((await render('quota')).tree!, 'dshk-quota-critical')).toBe(true)
    const again = await render('settings')
    const section = findAll(again.tree).find(el => hasClass(el, 'dshk-alerts'))
    findAll(section).find(el => el.props['type'] === 'checkbox')!.props['onChange']({ target: { checked: false } })
    const muted = (await render('quota')).tree!
    expect(textOf(muted)).toBe('28% left')
    expect(hasClass(muted, 'dshk-quota-critical')).toBe(false)
  })

  it('does not mislabel expiring bonuses as renewable quota', async () => {
    const balance = usagePayload(20, { kind: 'bonus', resetAt: '2026-10-31T00:00:00Z' })
    const view = await renderPage(statusPayload([], null), balance, 'quota')
    expect(view.tree?.props['title']).toContain('Expires')
    expect(hasClass(view.tree!, 'dshk-quota-low')).toBe(false)
  })

  it('unlocks editing if the account being renamed disappears', async () => {
    const view = await renderPage(statusPayload(accountRows, 'one'), usagePayload(62), 'settings', undefined, undefined, undefined, {
      accountAction: () => statusPayload([accountRows[0]], 'one'),
    })
    const second = findAll(view.tree).filter(el => hasClass(el, 'dshk-account'))[1]!
    findButton(second, 'Rename')!.props['onClick']()
    await findButton(second, 'Remove')!.props['onClick']()
    view.rerender()
    expect(findButton(view.rerender()!, 'Rename')?.props['disabled']).toBe(false)
  })

  it('shows the tightest quota beside the composer', async () => {
    const { tree, calls } = await renderPage(statusPayload([], null), usagePayload(3.1), 'quota')
    const chip = tree as Element
    expect(chip.type).toBe('button')
    expect(hasClass(chip, 'dshk-quota')).toBe(true)
    expect(textOf(chip)).toBe('3.1% left')
    // Nothing before 5% left is a detail: it changes what the next turn costs.
    expect(hasClass(chip, 'dshk-quota-critical')).toBe(true)
    expect(String(chip.props['title'])).toContain('KIRO PRO+')
    expect(String(chip.props['title'])).toContain('Credits')
    expect(String(chip.props['title'])).toContain('Resets')
    expect(calls.some(call => call.path === '/usage')).toBe(true)
  })

  it('marks a low quota without calling it critical', async () => {
    const { tree } = await renderPage(statusPayload([], null), usagePayload(12), 'quota')
    const chip = tree as Element
    expect(textOf(chip)).toBe('12% left')
    expect(hasClass(chip, 'dshk-quota-low')).toBe(true)
    expect(hasClass(chip, 'dshk-quota-critical')).toBe(false)
  })

  it('leaves a healthy quota unmarked', async () => {
    const { tree } = await renderPage(statusPayload([], null), usagePayload(62), 'quota')
    const chip = tree as Element
    expect(textOf(chip)).toBe('62% left')
    expect(hasClass(chip, 'dshk-quota-low')).toBe(false)
    expect(hasClass(chip, 'dshk-quota-critical')).toBe(false)
  })

  it('reports an unlimited row without inventing a percentage', async () => {
    const { tree } = await renderPage(
      statusPayload([], null),
      usagePayload(0, { unlimited: true }),
      'quota',
    )
    expect(textOf(tree as Element)).toBe('no limit')
  })

  it('renders nothing when the quota cannot be read', async () => {
    // A figure that only decorates the composer must not become an error box.
    const { tree } = await renderPage(statusPayload([], null), undefined, 'quota')
    expect(tree).toBeNull()
  })

  it('stays hidden while the session is routed to another provider', async () => {
    const { tree, calls } = await renderPage(
      statusPayload([], null),
      usagePayload(3.1),
      'quota',
      { provider: 'deepseek-official', model: 'deepseek-flash' },
    )
    expect(tree).toBeNull()
    // Not merely hidden: a session that cannot spend the quota must not poll it.
    expect(calls).toEqual([])
  })

  it('appears only when Kiro is the selected model', async () => {
    const { tree, calls } = await renderPage(
      statusPayload([], null),
      usagePayload(3.1),
      'quota',
      { provider: 'antigravity', model: 'gemini-3.8-flash-tiered' },
    )
    expect(tree).toBeNull()
    expect(calls).toEqual([])

    const kiro = await renderPage(statusPayload([], null), usagePayload(3.1), 'quota',
      { provider: 'kiro', model: 'claude-opus-5' })
    expect(textOf(kiro.tree as Element)).toBe('3.1% left')
    expect(kiro.calls.some(call => call.path === '/usage')).toBe(true)
  })
  it('shows the context ceiling and writes a change back to the Host', async () => {
    const { tree, rerender, calls } = await renderPage(statusPayload([], null, 600000))
    const input = findAll(tree!).find(element => element.type === 'input' && element.props['aria-label'] === 'Max context')
    expect(input).toBeDefined()
    expect(String(input!.props['value'])).toBe('600000')

    const apply = findButton(tree!, 'Apply')
    expect(apply).toBeDefined()
    ;(apply!.props['onClick'] as () => void)()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(calls).toContainEqual({ path: '/context', method: 'POST', body: { maxContextWindow: 600000 } })

    // Clearing the field hands the decision back to each model.
    ;(input!.props['onChange'] as (event: unknown) => void)({ target: { value: '' } })
    const cleared = findButton(rerender()!, 'Apply')
    expect(cleared).toBeDefined()
    ;(cleared!.props['onClick'] as () => void)()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(calls).toContainEqual({ path: '/context', method: 'POST', body: { maxContextWindow: null } })
  })

  it('refuses a ceiling that is not a whole number without calling the Host', async () => {
    const { tree, rerender, calls } = await renderPage(statusPayload([], null, 600000))
    const input = findAll(tree!).find(element => element.type === 'input' && element.props['aria-label'] === 'Max context')
    ;(input!.props['onChange'] as (event: unknown) => void)({ target: { value: '12.5' } })
    const apply = findButton(rerender()!, 'Apply')
    expect(apply).toBeDefined()
    ;(apply!.props['onClick'] as () => void)()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(calls.some(call => call.path === '/context')).toBe(false)
  })

  function action(sessionId: string, turn: number, from: number, to?: number) {
    const tail = { closing: { finalNode: { messageId: 'final' } } }
    const row = { turn, start: { time: from }, end: to === undefined ? undefined : { time: to },
      data: { get: (key: string) => key === 'turn-tail' ? tail : undefined } }
    const timeline = { turnOrder: [turn], turns: new Map([[turn, row]]) }
    return { sessionId, messageId: 'final', useChat: (select: (snapshot: unknown) => unknown) => select({ timeline }) }
  }

  const modelFixtures = [
    { id: 'claude-sonnet-5', name: 'Sonnet', family: 'Claude', enabled: true, rateMultiplier: 2 },
    { id: 'gpt-mini', name: 'Mini', family: 'GPT', enabled: true, rateMultiplier: 0 },
    { id: 'claude-fast', name: 'Fast', family: 'Claude', enabled: false, rateMultiplier: 0.25 },
    { id: 'auto', name: 'Auto', family: 'Auto', enabled: false },
  ]
  const modelStatus = { ...statusPayload([], null), models: { models: modelFixtures, source: 'live' } }
  const names = (tree: Element | null) => findAll(tree).filter(row => hasClass(row, 'dshk-model-name')).map(textOf)
  function setFilter(tree: Element | null, label: string, value: string) {
    findAll(tree).find(el => el.props['aria-label'] === label)!.props['onChange']({ target: { value } })
  }

  it('combines case-insensitive search, family and rate without mutating the hidden selection', async () => {
    const { tree, rerender, calls } = await renderPage(modelStatus, undefined, 'settings', undefined, undefined, undefined, {
      locale: 'zh-CN', saveModels: () => modelStatus.models,
    })
    setFilter(tree, '模型系列', 'Claude')
    expect(names(rerender())).toEqual(['Sonnet', 'Fast'])
    setFilter(rerender(), '倍率', '0.25')
    setFilter(rerender(), '搜索模型名称或 ID', '  fAst  CLAUDE ')
    expect(names(rerender())).toEqual(['Fast'])
    expect(calls.filter(call => call.path.startsWith('/models'))).toEqual([])
    await findButton(rerender()!, '启用筛选结果 (1)')!.props['onClick']()
    expect(calls.at(-1)).toEqual({ method: 'POST', path: '/models', body: {
      enabledModelIds: ['claude-sonnet-5', 'gpt-mini', 'claude-fast'], scopeModelIds: ['claude-fast'],
    } })
    findButton(rerender()!, '清除筛选')!.props['onClick']()
    expect(names(rerender())).toHaveLength(4)
    setFilter(rerender(), '倍率', '0')
    expect(names(rerender())).toEqual(['Mini'])
    await findButton(rerender()!, '停用筛选结果 (1)')!.props['onClick']()
    expect(calls.at(-1)?.body).toEqual({ enabledModelIds: ['claude-sonnet-5'], scopeModelIds: ['gpt-mini'] })
    setFilter(rerender(), '倍率', 'unknown')
    expect(names(rerender())).toEqual(['Auto'])
    setFilter(rerender(), '模型系列', 'Claude')
    expect(textOf(rerender())).toContain('没有符合条件的模型')
    expect(findButton(rerender()!, '启用筛选结果 (0)')?.props['disabled']).toBe(true)
  })

  it('pins a disabled favorite and filters stars without enabling it', async () => {
    const { rerender, calls } = await renderPage(modelStatus, undefined, 'settings', undefined, undefined, undefined, {
      saveModels: (_, body) => ({ models: modelFixtures.map(row => ({ ...row, favorite: row.id === body.id && body.favorite })) }),
    })
    const star = (label: string) => findAll(rerender()).find(el => el.props['aria-label'] === label)!
    await star('Favorite Fast').props['onClick']()
    expect(calls.at(-1)).toEqual({ path: '/models/favorite', method: 'POST', body: { id: 'claude-fast', favorite: true } })
    expect(names(rerender())[0]).toBe('Fast')
    expect(textOf(rerender())).toContain('Added Fast to favorites')
    findButton(rerender()!, 'Favorites only')!.props['onClick']()
    expect(names(rerender())).toEqual(['Fast'])
    expect(findButton(rerender()!, 'Disable shown (1)')?.props['disabled']).toBe(true)
    await star('Remove Fast from favorites').props['onClick']()
    expect(textOf(rerender())).toContain('No favorites in this catalog')
    expect(calls.some(call => call.path === '/models')).toBe(false)
  })

  it('keeps prior state and shows inline feedback on a failed star edit', async () => {
    const { tree, rerender } = await renderPage(modelStatus, undefined, 'settings', undefined, undefined, undefined, {
      saveModels: () => undefined,
    })
    await findAll(tree).find(el => el.props['aria-label'] === 'Favorite Fast')!.props['onClick']()
    expect(textOf(rerender())).toContain('Could not save this change')
    expect(names(rerender())).toEqual(names(tree))
    await findButton(rerender()!, 'Discover models')!.props['onClick']()
    expect(textOf(rerender())).toContain('Could not refresh')
  })

  it('renders each model credit multiplier badge in settings and turn credits on assistant replies', async () => {
    const base = statusPayload([], null)
    base['models'] = {
      source: 'live',
      enabledModelIds: ['claude-opus-5'],
      models: [{
        id: 'claude-opus-5',
        name: 'Claude Opus 5',
        enabled: true,
        rateMultiplier: 2,
        rateUnit: 'Credit',
        contextWindow: 1_000_000,
      }],
    }
    const settingsView = await renderPage(base)
    const rateBadges = findAll(settingsView.tree!).filter(element => hasClass(element, 'dshk-rate'))
    expect(rateBadges.map(textOf)).toEqual(['2x'])
    expect(textOf(settingsView.tree!)).toContain('Show credits per turn')
    const toggle = (tree: Element | null) => findAll(tree).find(node => hasClass(node, 'dshk-pref'))
      ?.props['children'][0].props
    expect(toggle(settingsView.tree).checked).toBe(true)
    toggle(settingsView.tree).onChange({ target: { checked: false } })
    expect(toggle(settingsView.rerender()).checked).toBe(false)

    const turnView = await renderPage(
      statusPayload([], null), undefined, 'turn-credits', undefined,
      { credits: 1.25, calls: 2, sessionCredits: 10.75, inputTokens: 150, outputTokens: 48, durationMs: 640, estimated: true },
      action('session-abc', 1, 10_000, 15_000),
    )
    expect(textOf(turnView.tree)).toBe('1.25')
    const button = findButton(turnView.tree!, '1.25')!
    expect(button.props['title']).toContain('2 model calls')
    expect(button.props['aria-expanded']).toBe(false)
    const panel = findAll(turnView.tree).find(node => node.props['popover'] === 'auto')!
    expect(button.props['popoverTarget']).toBe(panel.props['id'])
    expect(button.props['popoverTargetAction']).toBe('toggle')
    panel.props['onToggle']({ newState: 'open' })
    const details = textOf(turnView.rerender())
    expect(details).toContain('including auxiliary tasks')
    expect(details).toContain('10.75 credits')
    expect(details).toContain('≈150')
    expect(details).toContain('640 ms')
    expect(turnView.calls.map(call => call.path)).toEqual(['/turn-credits?sessionId=session-abc&turn=1&from=10000&to=15000'])
  })

  it('does not query disabled or unfinished turns and hides zero-call results', async () => {
    const status = statusPayload([], null)
    const props = action('other', 3, 5, 10)
    const disabled = await renderPage(status, undefined, 'turn-credits', undefined, undefined, props, { enabled: false })
    const pending = await renderPage(status, undefined, 'turn-credits', undefined, undefined,
      action('other', 3, 5))
    const wrong = await renderPage(status, undefined, 'turn-credits', undefined, undefined, { ...props, messageId: 'not-final' })
    for (const view of [disabled, pending, wrong]) {
      expect(view.tree).toBeNull()
      expect(view.calls).toEqual([])
    }
    const empty = await renderPage(status, undefined, 'turn-credits', undefined,
      { credits: 0, calls: 0, sessionCredits: 9 }, props)
    expect(empty.tree).toBeNull()
    expect(empty.calls).toHaveLength(1)
  })

  it('loads historical turns once when they near the viewport, not when the session opens', async () => {
    let notify!: (entries: { isIntersecting: boolean }[]) => void
    const disconnect = vi.fn()
    class Observer {
      constructor(callback: typeof notify) { notify = callback }
      observe(): void {}
      disconnect = disconnect
    }
    const view = await renderPage(statusPayload([], null), undefined, 'turn-credits', undefined,
      { credits: 0, calls: 1, sessionCredits: 0 },
      action('session-0', 0, 0, 1), { observer: Observer })
    notify([{ isIntersecting: false }])
    expect(view.calls).toHaveLength(0)
    notify([{ isIntersecting: true }])
    expect(disconnect).toHaveBeenCalledOnce()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(textOf(view.rerender())).toBe('0')
    view.rerender()
    expect(view.calls.map(call => call.path)).toEqual(['/turn-credits?sessionId=session-0&turn=0&from=0&to=1'])
  })

  function sampleStats(period: string) {
    const day = { key: '2026-12-30', calls: 3, credits: 2.75 }
    return {
      period, from: 10, to: 20, credits: 2.75, calls: 3, legacyCalls: 1,
      days: period === 'today' ? [day] : [{ key: '2026-12-29', calls: 0, credits: 0 }, day],
      models: [{ ...day, key: 'claude-opus-5' }],
      accounts: [{ key: 'work', credits: 2.5, calls: 2 }, { key: '', credits: 0.25, calls: 1 }],
      sessions: [{ ...day, key: 'session-xyz' }],
      purposes: [{ key: 'chat', credits: 2.5, calls: 2 }, { key: 'compact', credits: 0.25, calls: 1 }],
    }
  }

  it('resolves only visible host titles and navigates through the workspace service', async () => {
    const open = vi.fn(), close = vi.fn()
    const view = await renderPage(statusPayload([], null), undefined, 'stats', undefined, undefined, undefined, {
      stats: () => sampleStats('today'), open, close,
      catalog: { 'session-xyz': { title: 'Real title', retainedBy: { mainView: 1 } } },
    })
    findButton(view.tree!, 'Session')!.props['onClick']()
    findButton(view.rerender()!, 'Current · Real title')!.props['onClick']()
    expect(close).toHaveBeenCalledOnce()
    expect(open).toHaveBeenCalledWith('session-xyz')
  })

  it('groups one local snapshot by model, known and unassigned accounts, session and purpose', async () => {
    const status = statusPayload([{ id: 'work', label: 'Work' }, { id: 'private', label: 'Other' }], 'private')
    const { tree, rerender, calls } = await renderPage(status, undefined, 'stats', undefined, undefined, undefined,
      { stats: () => sampleStats('today') })
    expect(textOf(tree)).toContain('2.75')
    expect(textOf(tree)).toContain('not your plan balance')
    expect(textOf(tree)).toContain('older calls (1)')
    expect(textOf(tree)).toContain('claude-opus-5')
    findButton(tree!, 'Account')!.props['onClick']()
    const byAccount = textOf(findAll(rerender()).find(node => node.type === 'tbody'))
    expect(byAccount).toContain('Work')
    expect(byAccount).toContain('Unassigned history')
    expect(byAccount).not.toContain('Other')
    findButton(rerender()!, 'Session')!.props['onClick']()
    expect(textOf(rerender())).toContain('session-xyz')
    findButton(rerender()!, 'Purpose')!.props['onClick']()
    expect(textOf(rerender())).toContain('Chat')
    expect(textOf(rerender())).toContain('Context compaction')
    expect(calls.filter(call => call.path.startsWith('/credits/'))).toEqual([
      { path: '/credits/stats?period=today', method: undefined, body: undefined },
    ])
  })

  it('separates auxiliary spend, localizes purposes and shows only meaningful share bars', async () => {
    const data = {
      ...sampleStats('today'), credits: 0.74904, calls: 3, legacyCalls: 0,
      models: [{ key: 'claude-sonnet-5.6', credits: 0.74904, calls: 3 }],
      accounts: [{ key: 'source:kiro', credits: 0.74, calls: 1 }, { key: 'source:managed', credits: 0.00904, calls: 2 }],
      purposes: [{ key: 'chat', credits: 0.74, calls: 1 }, { key: 'session-title', credits: 0.009028, calls: 1 },
        { key: 'third-party', credits: 0.000012, calls: 1 }],
    }
    const { tree, rerender } = await renderPage(statusPayload([], null), undefined, 'stats', undefined, undefined, undefined,
      { stats: () => data, locale: 'zh-CN' })
    expect(textOf(tree)).toContain('次均消耗0.25')
    expect(textOf(tree)).toContain('对话生成 0.74')
    expect(textOf(tree)).toContain('辅助任务 0.0090')
    expect(textOf(tree)).toContain('100%')
    expect(findAll(tree).filter(node => hasClass(node, 'dshk-stats-share'))).toHaveLength(0)
    findButton(tree!, '账号')!.props['onClick']()
    expect(textOf(rerender())).toContain('Kiro 本机登录（IDE/CLI）')
    expect(textOf(rerender())).toContain('DSH 本地登录')
    findButton(rerender()!, '用途')!.props['onClick']()
    const breakdown = rerender()
    expect(textOf(breakdown)).toContain('生成会话标题')
    expect(textOf(breakdown)).not.toContain('session-title')
    expect(textOf(breakdown)).toContain('其他辅助任务')
    expect(textOf(breakdown)).toContain('<0.0001')
    expect(findAll(breakdown).filter(node => hasClass(node, 'dshk-stats-share'))).toHaveLength(3)
    expect(findAll(breakdown).find(node => node.props['title'] === '0.009028')).toBeDefined()
  })

  it('shows available session titles and only links visible sessions; supports rolling periods and all time', async () => {
    const openSession = vi.fn()
    const missing = 'session-inaccessible-1234567890'
    const { tree, rerender, calls } = await renderPage(statusPayload([], null), undefined, 'stats', undefined, undefined, undefined, {
      stats: path => ({ ...sampleStats(path.split('=')[1]!), sessions: [
        { key: 'session-xyz', credits: 2.5, calls: 2 }, { key: missing, credits: 0.25, calls: 1 },
      ] }),
      statsProps: { openSession, sessionTitles: new Map([['session-xyz', 'Example']]), currentSessionId: 'session-xyz' },
    })
    findButton(tree!, 'Session')!.props['onClick']()
    const sessions = rerender()!
    findButton(sessions, 'Current · Example')!.props['onClick']()
    expect(openSession).toHaveBeenCalledWith('session-xyz')
    expect(textOf(sessions)).toContain('…1234567890')
    expect(textOf(sessions)).not.toContain(missing)
    expect(findAll(sessions).find(node => node.props['title'] === missing)?.type).toBe('span')
    for (const label of ['Last 7 days', 'Last 30 days', 'All time']) {
      findButton(rerender()!, label)!.props['onClick']()
      rerender()
      await new Promise(resolve => setTimeout(resolve, 0))
      const trend = findAll(rerender()).some(node => hasClass(node, 'dshk-stats-bars'))
      expect(trend).toBe(label !== 'All time')
    }
    expect(calls.filter(call => call.path.startsWith('/credits/')).map(call => call.path)).toEqual([
      '/credits/stats?period=today', '/credits/stats?period=7d', '/credits/stats?period=30d', '/credits/stats?period=all',
    ])
  })

  it('loads call details only on demand and pages with the summary cutoff, including partial legacy records', async () => {
    const item = { timestamp: 17, model: 'auto', purpose: 'session-title', accountId: 'source:kiro', sessionId: 's',
      credits: 0.009028, turn: 1, step: 2, inputTokens: 32, outputTokens: 0, durationMs: 380, outcome: 'stop', legacy: false }
    const openSession = vi.fn()
    const { tree, rerender, calls } = await renderPage(statusPayload([], null), undefined, 'stats', undefined, undefined, undefined, {
      locale: 'zh-CN', statsProps: { openSession, sessionTitles: new Map([['s', '示例会话']]) },
      stats: path => path.startsWith('/credits/stats') ? { ...sampleStats('today'), calls: 11 } : {
        period: 'today', from: 10, to: 20, total: 11,
        items: path.includes('offset=10') ? [{ timestamp: 10, credits: 0.1, legacy: true, purpose: '', accountId: '' }]
          : [{ ...item, estimated: false }, ...Array.from({ length: 9 }, () => item)],
      },
    })
    expect(calls.some(call => call.path.startsWith('/credits/details'))).toBe(false)
    findButton(tree!, '调用明细')!.props['onClick']()
    expect(textOf(rerender())).toContain('正在读取调用明细')
    await new Promise(resolve => setTimeout(resolve, 0))
    const page = rerender()!
    const rows = findAll(page).filter(node => node.type === 'details')
    expect(rows).toHaveLength(10)
    expect(textOf(rows[0])).not.toContain('≈')
    expect(textOf(rows[1])).toContain('≈32')
    expect(textOf(rows[1])).toContain('≈0')
    expect(textOf(rows[1])).toContain('0.009028')
    expect(textOf(rows[1])).toContain('380 ms')
    expect(textOf(rows[1])).toContain('正常结束')
    findButton(page, '示例会话')!.props['onClick']()
    expect(openSession).toHaveBeenCalledWith('s')
    findButton(page, '下一页')!.props['onClick']()
    rerender()
    await new Promise(resolve => setTimeout(resolve, 0))
    const last = rerender()!
    expect(textOf(last)).toContain('历史未归属')
    expect(textOf(last)).toContain('输入 Token—')
    expect(findButton(last, '下一页')?.props['disabled']).toBe(true)
    findButton(last, '上一页')!.props['onClick']()
    rerender()
    expect(calls.filter(call => call.path.startsWith('/credits/details')).map(call => call.path)).toEqual(
      [0, 10, 0].map(offset => `/credits/details?period=today&offset=${offset}&limit=10&to=20`))
  })

  it('retries a failed details page and ignores late results after refreshing the snapshot', async () => {
    let cutoff = 20
    let pending!: (value: unknown) => void
    const delayed = new Promise(resolve => { pending = resolve })
    const details = vi.fn().mockResolvedValueOnce(undefined).mockReturnValueOnce(delayed).mockResolvedValueOnce({
      period: 'today', to: 45, total: 1, items: [{ timestamp: 44, credits: 1, model: 'fresh-model' }],
    })
    const { tree, rerender } = await renderPage(statusPayload([], null), undefined, 'stats', undefined, undefined, undefined, {
      stats: path => path.startsWith('/credits/stats') ? { ...sampleStats('today'), to: cutoff } : details(),
    })
    findButton(tree!, 'Call details')!.props['onClick']()
    rerender()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(textOf(rerender())).toContain('Could not load call details')
    findButton(rerender()!, 'Retry')!.props['onClick']()
    rerender()
    cutoff = 45
    findButton(rerender()!, 'Refresh stats')!.props['onClick']()
    rerender()
    await new Promise(resolve => setTimeout(resolve, 0))
    rerender()
    await new Promise(resolve => setTimeout(resolve, 0))
    pending({ period: 'today', to: 20, total: 0, items: [] })
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(textOf(rerender())).toContain('fresh-model')
    expect(details).toHaveBeenCalledTimes(3)
  })

  it('switches calendar periods, ignores a late result and keeps zero days in the trend', async () => {
    let finish!: (value: unknown) => void
    const week = new Promise(resolve => { finish = resolve })
    const { tree, rerender, calls } = await renderPage(statusPayload([], null), undefined, 'stats', undefined, undefined, undefined,
      { stats: path => path.endsWith('week') ? week : sampleStats(path.endsWith('today') ? 'today' : 'month') })
    findButton(tree!, 'This week')!.props['onClick']()
    const loading = rerender()!
    expect(textOf(loading)).toContain('Loading credit usage')
    expect(textOf(loading)).not.toContain('2.75')
    findButton(loading, 'This month')!.props['onClick']()
    rerender()
    await new Promise(resolve => setTimeout(resolve, 0))
    finish({ ...sampleStats('week'), credits: 500 })
    await new Promise(resolve => setTimeout(resolve, 0))
    const monthly = rerender()!
    expect(textOf(monthly)).toContain('2.75')
    expect(textOf(monthly)).not.toContain('500')
    const bars = findAll(monthly).find(node => hasClass(node, 'dshk-stats-bars'))
    const days = findAll(bars).filter(node => node.type === 'button')
    expect(days).toHaveLength(2)
    expect(days.map(day => day.props['tabIndex'])).toEqual([-1, 0])
    expect(textOf(monthly)).toContain('Period totals')
    days[0]!.props['onClick']()
    expect(textOf(rerender())).toContain('2026-12-29 · Credits: 0 · Model calls: 0')
    expect(calls.filter(call => call.path.startsWith('/credits/')).map(call => call.path)).toEqual([
      '/credits/stats?period=today', '/credits/stats?period=week', '/credits/stats?period=month',
    ])
  })

  it('supports a localized retry, then an empty state without requiring sign-in', async () => {
    const stats = vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce({ ...sampleStats('today'), calls: 0, credits: 0 })
    const { tree, rerender } = await renderPage(statusPayload([], null), undefined, 'stats', undefined, undefined, undefined,
      { stats, locale: 'zh-CN' })
    expect(textOf(tree)).toContain('无法读取本地用量')
    findButton(tree!, '刷新统计')!.props['onClick']()
    rerender()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(textOf(rerender())).toContain('此时段暂无 Kiro 调用记录')
    expect(stats).toHaveBeenCalledTimes(2)
  })

  it('disposes locale dictionaries across hot-reloads and survives an already-occupied namespace', () => {
    const source = readFileSync(new URL('../client/index.cjs', import.meta.url), 'utf8')
    let captured: { id: string; factory: (req: (name: string) => unknown) => { apply: (ctx: unknown) => void } } | undefined
    ;(globalThis as any).window = {
      __ModuleLoader__: { load: (entry: typeof captured) => { captured = entry } },
      addEventListener: () => {},
      removeEventListener: () => {},
      setInterval: () => 1,
      clearInterval: () => {},
      setTimeout: () => 1,
      clearTimeout: () => {},
    }
    ;(globalThis as any).document = {
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '' }),
      head: { appendChild: () => {} },
      body: {},
      querySelectorAll: () => [],
    }
    ;(globalThis as any).MutationObserver = class { observe(): void {} disconnect(): void {} }
    new Function(source)()
    expect(captured?.id).toBe('dsh-kiro')

    const plugin = captured!.factory(() => createReact()['React'])
    const activeNamespaces = new Set<string>()
    const makeCtx = () => {
      const disposers: (() => void)[] = []
      return {
        disposers,
        ctx: {
          effect: (fn: () => (() => void) | void) => {
            const cleanup = fn()
            if (typeof cleanup === 'function') disposers.push(cleanup)
          },
          locale: {
            register: (ns: string) => {
              if (activeNamespaces.has(ns)) throw new Error(`locale namespace "${ns}" already has locale "en"`)
              activeNamespaces.add(ns)
              return () => { activeNamespaces.delete(ns) }
            },
          },
          slots: { inject: (_name: string, register: () => void) => register(), register: () => () => {} },
        },
      }
    }

    // Reload 1 -> dispose -> Reload 2 reuses 'dsh-kiro' cleanly.
    const first = makeCtx()
    plugin.apply(first.ctx)
    expect(activeNamespaces.has('dsh-kiro')).toBe(true)
    for (const d of first.disposers) d()
    expect(activeNamespaces.has('dsh-kiro')).toBe(false)

    const second = makeCtx()
    plugin.apply(second.ctx)
    expect(activeNamespaces.has('dsh-kiro')).toBe(true)

    // Even if a prior legacy version leaked 'dsh-kiro' without disposing, apply() still succeeds.
    const third = makeCtx()
    expect(() => plugin.apply(third.ctx)).not.toThrow()
    expect(activeNamespaces.size).toBe(2)
  })
})
