import { describe, expect, it, vi } from 'vitest'
import { AttachmentId } from '@deepseek-ai/dsh-attachment'
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment'
import { offloadedImageText } from '@deepseek-ai/dsh-llm'
import type { GenerateOptions, ImageBlock } from '@deepseek-ai/dsh-llm'
import { imageOffloadFailure, imageTarget, prepareImages, projectKiroImages } from '../src/images.ts'
import { serializeRequest } from '../src/serialize.ts'

const wide: ImageAttachmentRef = {
  attachmentId: AttachmentId('wide'), mediaType: 'image/png', bytes: 3, width: 6000, height: 216,
}
const retained: ImageBlock = { type: 'image', attachment: wide }
const omitted: ImageBlock = { ...retained, offloaded: true }
const signal = new AbortController().signal
const limits = { maxImageBytes: 3_750_000, imageTargetBytes: 3_750_000 }

function request(...groups: ImageBlock[][]): GenerateOptions {
  return { provider: 'kiro', model: 'auto', messages: groups.map(content => ({ role: 'user', content })) }
}

function store() {
  return { readImageRequest: vi.fn(async () => ({ data: Uint8Array.of(1, 2, 3), mediaType: 'image/webp' as const })) }
}

describe('Kiro request images', () => {
  it('preserves ordinary image sizing and never enlarges small images', () => {
    expect(imageTarget(wide)).toEqual({ width: 6000, height: 216, ...limits })
    expect(imageTarget({ ...wide, width: 9000, height: 9000 }, 20)).toEqual({ width: 8000, height: 8000, ...limits })
    expect(imageTarget({ ...wide, width: 324, height: 3510 }, 21)).toEqual({ width: 277, height: 3000, ...limits })
    expect(imageTarget({ ...wide, width: 100 }, 21)).toEqual({ width: 100, height: 216, ...limits })
  })

  it('counts across messages before deduplication and sends every retained occurrence in order', async () => {
    const other: ImageBlock = { type: 'image', attachment: { ...wide, attachmentId: AttachmentId('other') } }
    const options = request(Array(19).fill(retained), [other, retained])
    expect(projectKiroImages(options)).toBe(options)
    const attachments = store()
    const images = await prepareImages(options, attachments, signal)
    expect(attachments.readImageRequest).toHaveBeenCalledTimes(2)
    expect(attachments.readImageRequest).toHaveBeenCalledWith(wide, { width: 3000, height: 108, ...limits }, signal)
    expect(images.get(wide.attachmentId)).toEqual({ format: 'webp', source: { bytes: 'AQID' } })
    const wire = serializeRequest(options, {}, 'conv', undefined, undefined, undefined, images)
    const sent = wire.conversationState.currentMessage.userInputMessage.images
    expect(sent).toHaveLength(21)
    expect(sent?.[19]).toBe(images.get(other.attachment.attachmentId))
    expect(sent?.[20]).toBe(images.get(wide.attachmentId))
  })

  it('replaces only the omitted occurrence of a shared id and keeps the 20 retained images full-size', async () => {
    const original = request([omitted], Array(20).fill(retained))
    const projected = projectKiroImages(original)
    expect(original.messages[0]?.content).toEqual([omitted])
    expect(projected.messages[1]).toBe(original.messages[1])
    const attachments = store()
    const images = await prepareImages(projected, attachments, signal)
    expect(attachments.readImageRequest).toHaveBeenCalledTimes(1)
    expect(attachments.readImageRequest).toHaveBeenCalledWith(wide, imageTarget(wide), signal)
    const wire = serializeRequest(projected, {}, 'conv', undefined, undefined, undefined, images)
    expect(wire.conversationState.currentMessage.userInputMessage.content).toBe(offloadedImageText(wide))
    expect(wire.conversationState.currentMessage.userInputMessage.images).toHaveLength(20)
  })

  it('does not need the attachment service when all occurrences were offloaded', async () => {
    const original = request([omitted])
    expect(await prepareImages(original, undefined, signal)).toEqual(new Map())
    const wire = serializeRequest(projectKiroImages(original), {}, 'conv')
    expect(wire.conversationState.currentMessage.userInputMessage.images).toBeUndefined()
    expect(wire.conversationState.currentMessage.userInputMessage.content).toBe(offloadedImageText(wide))
  })

  it('does not send a store result over the encoded-byte ceiling', async () => {
    const oversized = { readImageRequest: async () => ({ mediaType: 'image/png' as const, data: new Uint8Array(3_750_001) }) }
    await expect(prepareImages(request([retained]), oversized, signal)).rejects.toMatchObject({ code: 'UNSUPPORTED_CONTENT' })
  })

  it('honors cancellation before starting any reads', async () => {
    const attachments = store()
    await expect(prepareImages(request([retained]), attachments, AbortSignal.abort())).rejects.toMatchObject({ name: 'AbortError' })
    expect(attachments.readImageRequest).not.toHaveBeenCalled()
  })
})

describe('Kiro many-image recovery', () => {
  const message = 'messages.156.content.1.image.source.base64.data: At least one of the image dimensions exceed max allowed size for many-image requests: 3000 pixels'
  const { messages } = request([omitted], Array(22).fill(retained))

  it('asks DSH to remove just enough retained occurrences to leave the many-image regime', () => {
    expect(imageOffloadFailure(400, JSON.stringify({ message }), messages)).toEqual({
      code: 'IMAGE_OFFLOAD_REQUIRED', offloadImages: 2,
    })
    expect(imageOffloadFailure(400, message, request([omitted], Array(20).fill(retained)).messages)).toBeUndefined()
  })

  it('leaves unrelated 400s and all other statuses to normal error handling', () => {
    expect(imageOffloadFailure(403, message, messages)).toBeUndefined()
    expect(imageOffloadFailure(400, 'Invalid image format', messages)).toBeUndefined()
    expect(imageOffloadFailure(400, 'Input is too long', messages)).toBeUndefined()
    expect(imageOffloadFailure(400, message.replace('many-image', 'single-image'), messages)).toBeUndefined()
    expect(imageOffloadFailure(400, message.replace('3000', '8000'), messages)).toBeUndefined()
  })
})
