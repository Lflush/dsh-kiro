import type { RequestMessage, ToolSchema } from '@deepseek-ai/dsh-llm';
/** Only translated names need entries; all other names pass through verbatim. */
export interface ToolNameIndex {
    readonly toWire: ReadonlyMap<string, string>;
    readonly fromWire: ReadonlyMap<string, string>;
}
/**
 * Reserve legal names first, including calls replayed after a tool was removed.
 * Allocate aliases in sorted order so a catalog reorder cannot change the wire
 * prefix, even if a real tool has claimed another tool's generated alias.
 */
export declare function toolNameIndex(tools: readonly Pick<ToolSchema, 'name'>[] | undefined, messages?: readonly RequestMessage[]): ToolNameIndex;
