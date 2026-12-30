import type { AttachmentId, ImageAttachmentRef, ImageRequestTarget } from '@deepseek-ai/dsh-attachment';
import { IMAGE_OFFLOAD_REQUIRED_CODE } from '@deepseek-ai/dsh-llm';
import type { GenerateOptions, RequestMessage } from '@deepseek-ai/dsh-llm';
import type { AttachmentStore } from './adapter.ts';
import type { WireImageBlock } from './types.ts';
/** Use the single-image target for host queries; request assembly also knows the retained count. */
export declare function imageTarget(ref: ImageAttachmentRef, occurrences?: number): ImageRequestTarget;
/** Replace omitted occurrences before the modality check and serialization, even for a shared id. */
export declare function projectKiroImages<Purpose extends string>(options: GenerateOptions<Purpose>): GenerateOptions<Purpose>;
/** Count retained occurrences for sizing, but encode only once per immutable attachment id. */
export declare function prepareImages(options: Pick<GenerateOptions, 'messages'>, store: AttachmentStore | undefined, signal: AbortSignal): Promise<Map<AttachmentId, WireImageBlock>>;
/** Only a confirmed many-image dimension rejection warrants falling back to the ordinary regime. */
export declare function imageOffloadFailure(status: number, body: string, messages: readonly RequestMessage[]): {
    code: typeof IMAGE_OFFLOAD_REQUIRED_CODE;
    offloadImages: number;
} | undefined;
