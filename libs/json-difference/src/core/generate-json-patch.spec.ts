// Packages
import { readFileSync } from 'fs'
import { join } from 'path'
import { getDiff } from '.'

// Models
import { JsonPatch } from '../models/json-difference.model'
import { generateJsonPatch } from './generate-json-patch'

// Helpers
import { applyJsonPatch } from '../testing/apply-json-patch'

const FIXTURE_DIR = join(__dirname, '..', '..', 'fixture')
const loadFixture = (name: string): any => JSON.parse(readFileSync(join(FIXTURE_DIR, name), 'utf8'))

describe('GenerateJsonPatch function', () => {
  test('Should generate JSON Patch operations with nested array/object swap', () => {
    const struct1 = { '0': [{ '0': 1 }] }
    const struct2 = { '0': { '0': [1] } }
    const expectedResult: Array<JsonPatch> = [
      { op: 'remove', path: '/0/0/0' },
      { op: 'remove', path: '/0/0' },
      { op: 'replace', path: '/0', value: {} },
      { op: 'add', path: '/0/0', value: [] },
      { op: 'add', path: '/0/0/0', value: 1 }
    ]
    const delta = getDiff(struct1, struct2)
    const result = generateJsonPatch(delta)

    expect(result).toEqual(expectedResult)
  })

  test('Should generate JSON Patch operations with flat add/remove/replace', () => {
    const struct1 = {
      baz: 'qux',
      foo: 'bar'
    }
    const struct2 = {
      baz: 'boo',
      hello: ['world']
    }
    const expectedResult: Array<JsonPatch> = [
      { op: 'remove', path: '/foo' },
      { op: 'replace', path: '/baz', value: 'boo' },
      { op: 'add', path: '/hello', value: [] },
      { op: 'add', path: '/hello/0', value: 'world' }
    ]
    const delta = getDiff(struct1, struct2)
    const result = generateJsonPatch(delta)

    expect(result).toEqual(expectedResult)
  })

  test('Should emit a replace at the root pointer when the top-level type changes', () => {
    const struct1 = [] as any
    const struct2 = {}
    const expectedResult: Array<JsonPatch> = [{ op: 'replace', path: '', value: {} }]
    const delta = getDiff(struct1, struct2)
    const result = generateJsonPatch(delta)

    expect(result).toEqual(expectedResult)
  })

  test('Should return an empty array when the delta is empty', () => {
    const result = generateJsonPatch({ added: [], removed: [], edited: [] })

    expect(result).toEqual([])
  })

  test('Should remove the deepest paths first', () => {
    const struct1 = { a: { b: { c: 1 } } }
    const struct2 = { a: {} }
    const expectedResult: Array<JsonPatch> = [
      { op: 'remove', path: '/a/b/c' },
      { op: 'remove', path: '/a/b' }
    ]
    const delta = getDiff(struct1, struct2)
    const result = generateJsonPatch(delta)

    expect(result).toEqual(expectedResult)
  })

  /**
   * Integration tests covering the large stress fixtures. Patches from these
   * deltas contain hundreds of ops — structural invariants are asserted
   * instead of concrete values.
   */
  describe('with fixture files', () => {
    const oldJson = loadFixture('oldJson.json')
    const newJson = loadFixture('newJson.json')

    test('Should generate the full JSON Patch that transforms oldJson into newJson', () => {
      const expectedResult: Array<JsonPatch> = loadFixture('jsonPatch.json')

      const delta = getDiff(oldJson, newJson)
      const result = generateJsonPatch(delta)

      expect(result).toEqual(expectedResult)
    })
  })
  /**
   * Round trip: applying the generated patch to the original document with a strict
   * RFC 6902 applier must produce the modified document. The expected value is the
   * modified document itself, so it does not depend on the generator.
   */
  describe('round trip with a strict RFC 6902 applier', () => {
    test.each<[string, unknown, unknown]>([
      ['flat add/remove/replace', { baz: 'qux', foo: 'bar' }, { baz: 'boo', hello: ['world'] }],
      ['array shrinking in the middle', [1, 2, 3], [1, 3]],
      ['array growing', [1], [1, 2, 3]],
      ['nested arrays shrinking', { a: [{ b: [1, 2] }, { b: [3] }] }, { a: [{ b: [1] }] }],
      ['object replaced by a primitive', { x: { y: 1 } }, { x: 5 }],
      ['primitive replaced by an object', { x: 5 }, { x: { y: 1 } }],
      ['object emptied', { x: { y: 1 } }, { x: {} }],
      ['nested array/object swap', { '0': [{ '0': 1 }] }, { '0': { '0': [1] } }],
      ['root type change', { x: 1 }, [1]],
      ['key containing "~"', { 'a~b': 1 }, { 'a~b': 2 }],
      ['empty-string keys', { '': { '': 1 } }, { '': { '': 2 } }]
    ])('Should transform the original into the modified document: %s', (_name, original, modified) => {
      const patch = generateJsonPatch(getDiff(original as Record<string, any>, modified as Record<string, any>))

      expect(applyJsonPatch(original, patch)).toEqual(modified)
    })

    test('Should transform oldJson into newJson', () => {
      const oldJson = loadFixture('oldJson.json')
      const newJson = loadFixture('newJson.json')

      expect(applyJsonPatch(oldJson, generateJsonPatch(getDiff(oldJson, newJson)))).toEqual(newJson)
    })
  })
})
