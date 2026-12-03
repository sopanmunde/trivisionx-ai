import { describe, expect, it, vi } from 'vitest'
import { streamWorkflowEvents } from '../lib/workflow-stream'

describe('streamWorkflowEvents', () => {
  it('authenticates with the bearer token and parses SSE frames', async () => {
    const encoder = new TextEncoder()
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"type":"node_started","node_id":"n1"}\n\n'))
        controller.enqueue(encoder.encode('data: {"type":"node_completed","node_id":"n1"}\n\n'))
        controller.close()
      },
    })
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, body })
    vi.stubGlobal('fetch', fetchMock)

    const onEvent = vi.fn()
    await streamWorkflowEvents({
      workflowId: 'wf_1',
      token: 'test-token',
      signal: new AbortController().signal,
      onEvent,
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/workflows/wf_1/stream'),
      expect.objectContaining({ headers: { Authorization: 'Bearer test-token' } }),
    )
    expect(onEvent).toHaveBeenCalledTimes(2)
    expect(onEvent).toHaveBeenNthCalledWith(1, { type: 'node_started', node_id: 'n1' })
    expect(onEvent).toHaveBeenNthCalledWith(2, { type: 'node_completed', node_id: 'n1' })
  })
})
