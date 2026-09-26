// @vitest-environment node
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { createEvent } from 'h3'
import { expect, it } from 'vitest'
import { requireUserId, validUuid } from '../../server/utils/auth'
function event(header?: string) {
  const req = new IncomingMessage(new Socket())
  if (header) req.headers['x-user-id'] = header
  return createEvent(req, new ServerResponse(req))
}
it('requires a valid UUID header and rejects malformed gift parameters', () => {
  expect(() => requireUserId(event())).toThrow()
  expect(() => requireUserId(event('invalid'))).toThrow()
  const id = 'cfd1a83e-00e3-4b37-99ef-efc4d2d81a20'
  expect(requireUserId(event(id))).toBe(id)
  expect(validUuid(id)).toBe(id)
  for (const value of [undefined, '', [], 'bad'])
    expect(() => validUuid(value)).toThrow()
})
