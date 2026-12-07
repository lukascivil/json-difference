// Lib
import { createShareHash, readShareHash } from './share'

const toHash = (payload: unknown): string => `#s=${Buffer.from(JSON.stringify(payload)).toString('base64url')}`

describe('share link', () => {
  const state = { original: '{ "name": "ação 🚀", "a/b": [1] }', modified: '[\n  1,\n  2\n]', isLodashLike: true }

  test('Should restore the same state from the hash it creates', () => {
    expect(readShareHash(createShareHash(state))).toEqual(state)
  })

  test('Should create a hash with URL-safe characters only', () => {
    expect(createShareHash(state)).toMatch(/^#s=[A-Za-z0-9_-]+$/)
  })

  test.each([
    ['an empty hash', ''],
    ['a hash without state', '#other=1'],
    ['an empty state', '#s='],
    ['text that is not base64', '#s=%%%'],
    ['base64 that is not JSON', `#s=${Buffer.from('not json').toString('base64url')}`],
    ['a payload with the wrong shape', toHash({ o: 1, m: '{}', l: false })],
    ['a payload without the lodash flag', toHash({ o: '{}', m: '{}' })]
  ])('Should return null for %s', (_name, hash) => {
    expect(readShareHash(hash)).toBeNull()
  })
})
