/** Request-scoped translation between DSH tool names and Kiro identifiers. */
import { createHash } from 'node:crypto'
import { LlmError } from '@deepseek-ai/dsh-llm'
import type { RequestMessage, ToolSchema } from '@deepseek-ai/dsh-llm'

const ACCEPTED = /^[A-Za-z][A-Za-z0-9_]{0,63}$/

/** Only translated names need entries; all other names pass through verbatim. */
export interface ToolNameIndex {
  readonly toWire: ReadonlyMap<string, string>
  readonly fromWire: ReadonlyMap<string, string>
}

/**
 * Reserve legal names first, including calls replayed after a tool was removed.
 * Allocate aliases in sorted order so a catalog reorder cannot change the wire
 * prefix, even if a real tool has claimed another tool's generated alias.
 */
export function toolNameIndex(
  tools: readonly Pick<ToolSchema, 'name'>[] | undefined,
  messages: readonly RequestMessage[] = [],
): ToolNameIndex {
  const names = new Set<string>()
  for (const { name } of tools ?? []) {
    if (names.has(name)) {
      throw new LlmError(`Duplicate tool declaration: ${name}`, 'INVALID_REQUEST')
    }
    names.add(name)
  }
  for (const message of messages) {
    if (message.role !== 'assistant') continue
    for (const block of message.content) {
      if (block.type === 'tool-call') names.add(block.name)
    }
  }

  const toWire = new Map<string, string>()
  const fromWire = new Map<string, string>()
  for (const name of [...names].filter(name => !ACCEPTED.test(name)).sort()) {
    const stem = (/^[A-Za-z]/.test(name) ? '' : 't') + name.replace(/[^A-Za-z0-9_]/gu, '_')
    const hash = createHash('sha256').update(name).digest('hex').slice(0, 12)
    let n = 0
    let alias: string
    do {
      const suffix = n === 0 ? `_${hash}` : `_${hash}_${n}`
      alias = stem.slice(0, 64 - suffix.length) + suffix
      n++
    } while (names.has(alias) || fromWire.has(alias))
    toWire.set(name, alias)
    fromWire.set(alias, name)
  }
  return { toWire, fromWire }
}
