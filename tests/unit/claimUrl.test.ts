import { expect, it } from 'vitest'
import { parseClaimUrl } from '../../app/utils/claimUrl'
const id = 'cfd1a83e-00e3-4b37-99ef-efc4d2d81a20'
it('accepts only same origin claim URLs with UUID token', () => {
  expect(
    parseClaimUrl(
      `https://wedding.test/claim?token=${id}`,
      'https://wedding.test',
    ),
  ).toBe(id)
  for (const url of [
    `https://other.test/claim?token=${id}`,
    `https://wedding.test/scan?token=${id}`,
    'https://wedding.test/claim',
    'https://wedding.test/claim?token=no',
    'not a url',
  ])
    expect(parseClaimUrl(url, 'https://wedding.test')).toBeNull()
})
