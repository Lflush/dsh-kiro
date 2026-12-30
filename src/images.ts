/** Project Kiro request images without changing the durable conversation. */
import { longEdgeDimensions, requestImageDimensions } from '@deepseek-ai/dsh-attachment'
import type { AttachmentId, ImageAttachmentRef, ImageMediaType, ImageRequestTarget } from '@deepseek-ai/dsh-attachment'
import {
  IMAGE_OFFLOAD_REQUIRED_CODE, LlmError, offloadedImageText, projectOffloadedImages, requiredImageOffload,
} from '@deepseek-ai/dsh-llm'
import type { GenerateOptions, RequestMessage } from '@deepseek-ai/dsh-llm'
import type { AttachmentStore } from './adapter.ts'
import type { WireImageBlock } from './types.ts'

const IMAGE_MAX_PIXELS = 8000 * 8000
const IMAGE_MAX_BYTES = 3_750_000 // Encoded bytes, before base64 expansion.
// More than 20 occurrences triggers a side limit, not a limit on the number allowed.
const MANY_IMAGE_THRESHOLD = 20
const MANY_IMAGE_LONG_EDGE = 3000
const MANY_IMAGE_ERROR = /\bimage dimensions exceed max allowed size for many-image requests:\s*3000 pixels\b/iu

const IMAGE_FORMATS = new Map<ImageMediaType, WireImageBlock['format']>([
  ['image/png', 'png'],
  ['image/jpeg', 'jpeg'],
  ['image/gif', 'gif'],
  ['image/webp', 'webp'],
])

/** Use the single-image target for host queries; request assembly also knows the retained count. */
export function imageTarget(ref: ImageAttachmentRef, occurrences = 1): ImageRequestTarget {
  const dimensions = occurrences > MANY_IMAGE_THRESHOLD
    ? longEdgeDimensions(ref.width, ref.height, MANY_IMAGE_LONG_EDGE)
    : requestImageDimensions(ref.width, ref.height, IMAGE_MAX_PIXELS)
  return { ...dimensions, maxImageBytes: IMAGE_MAX_BYTES, imageTargetBytes: IMAGE_MAX_BYTES }
}

/** Replace omitted occurrences before the modality check and serialization, even for a shared id. */
export function projectKiroImages<Purpose extends string>(options: GenerateOptions<Purpose>): GenerateOptions<Purpose> {
  if (!options.messages.some(message => message.content.some(block => block.type === 'image' && block.offloaded))) {
    return options
  }
  const messages = projectOffloadedImages(options.messages, offloadedImageText)
  return { ...options, messages: [...messages] }
}

/** Count retained occurrences for sizing, but encode only once per immutable attachment id. */
export async function prepareImages(
  options: Pick<GenerateOptions, 'messages'>,
  store: AttachmentStore | undefined,
  signal: AbortSignal,
): Promise<Map<AttachmentId, WireImageBlock>> {
  const refs = new Map<AttachmentId, ImageAttachmentRef>()
  let occurrences = 0
  for (const message of options.messages) {
    for (const block of message.content) {
      if (block.type !== 'image' || block.offloaded === true) continue
      occurrences++
      refs.set(block.attachment.attachmentId, block.attachment)
    }
  }
  const prepared = new Map<AttachmentId, WireImageBlock>()
  if (occurrences === 0) return prepared
  if (store === undefined) {
    throw new LlmError('Kiro cannot send images because this profile mounts no attachment service.', 'UNSUPPORTED_CONTENT')
  }
  for (const [id, ref] of refs) {
    signal.throwIfAborted()
    const version = await store.readImageRequest(ref, imageTarget(ref, occurrences), signal)
    const format = IMAGE_FORMATS.get(version.mediaType)
    if (format === undefined) {
      throw new LlmError(
        `Kiro accepts png, jpeg, gif and webp images; ${version.mediaType} is not one of them.`,
        'UNSUPPORTED_CONTENT',
      )
    }
    if (version.data.byteLength > IMAGE_MAX_BYTES) {
      throw new LlmError(`Encoded Kiro image exceeds ${IMAGE_MAX_BYTES} bytes.`, 'UNSUPPORTED_CONTENT')
    }
    prepared.set(id, { format, source: { bytes: Buffer.from(version.data).toString('base64') } })
  }
  return prepared
}

/** Only a confirmed many-image dimension rejection warrants falling back to the ordinary regime. */
export function imageOffloadFailure(
  status: number,
  body: string,
  messages: readonly RequestMessage[],
): { code: typeof IMAGE_OFFLOAD_REQUIRED_CODE; offloadImages: number } | undefined {
  if (status !== 400 || !MANY_IMAGE_ERROR.test(body)) return undefined
  // A count-only recovery target: no aggregate byte quota is known for this error.
  const offloadImages = requiredImageOffload(messages, {
    representation: 'base64', maxImages: MANY_IMAGE_THRESHOLD,
  }, () => 0)
  return offloadImages === 0 ? undefined : { code: IMAGE_OFFLOAD_REQUIRED_CODE, offloadImages }
}
