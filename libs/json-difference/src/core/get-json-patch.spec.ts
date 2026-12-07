// Packages
import { readFileSync } from 'fs'
import { join } from 'path'

// Core
import { getJsonPatch } from './get-json-patch'

// Models
import { JsonPatch } from '../models'

// Helpers
import { applyJsonPatch } from '../testing/apply-json-patch'

const FIXTURE_DIR = join(__dirname, '..', '..', 'fixture')
const loadFixture = (name: string): any => JSON.parse(readFileSync(join(FIXTURE_DIR, name), 'utf8'))

describe('getJsonPatch function', () => {
  test('Should return an empty patch for equal structures', () => {
    expect(getJsonPatch({ a: [1, { b: null }] }, { a: [1, { b: null }] })).toEqual([])
  })

  test('Should replace, remove and add object members', () => {
    const expectedResult: Array<JsonPatch> = [
      { op: 'replace', path: '/baz', value: 'boo' },
      { op: 'remove', path: '/foo' },
      { op: 'add', path: '/hello', value: ['world'] }
    ]

    expect(getJsonPatch({ baz: 'qux', foo: 'bar' }, { baz: 'boo', hello: ['world'] })).toEqual(expectedResult)
  })

  test('Should add a new subtree with a single operation', () => {
    expect(getJsonPatch({}, { x: { y: { z: 1 } } })).toEqual([{ op: 'add', path: '/x', value: { y: { z: 1 } } }])
  })

  test('Should remove a subtree with a single operation', () => {
    expect(getJsonPatch({ x: { y: { z: 1 } } }, {})).toEqual([{ op: 'remove', path: '/x' }])
  })

  describe('arrays', () => {
    test('Should replace changed items and remove the tail when an array shrinks', () => {
      expect(getJsonPatch([1, 2, 3], [1, 3])).toEqual([
        { op: 'replace', path: '/1', value: 3 },
        { op: 'remove', path: '/2' }
      ])
    })

    test('Should remove tail items from the highest index down', () => {
      expect(getJsonPatch([1, 2, 3, 4], [1])).toEqual([
        { op: 'remove', path: '/3' },
        { op: 'remove', path: '/2' },
        { op: 'remove', path: '/1' }
      ])
    })

    test('Should add tail items from the lowest index up', () => {
      expect(getJsonPatch([1], [1, 2, 3])).toEqual([
        { op: 'add', path: '/1', value: 2 },
        { op: 'add', path: '/2', value: 3 }
      ])
    })

    test('Should patch nested arrays before removing outer items', () => {
      expect(getJsonPatch({ a: [{ b: [1, 2] }, { b: [3] }] }, { a: [{ b: [1] }] })).toEqual([
        { op: 'remove', path: '/a/0/b/1' },
        { op: 'remove', path: '/a/1' }
      ])
    })
  })

  describe('type changes', () => {
    test.each<[string, Record<string, any>, Record<string, any>, JsonPatch]>([
      ['object to primitive', { x: { y: 1 } }, { x: 5 }, { op: 'replace', path: '/x', value: 5 }],
      ['primitive to object', { x: 5 }, { x: { y: 1 } }, { op: 'replace', path: '/x', value: { y: 1 } }],
      ['null to object', { a: null }, { a: { b: 1 } }, { op: 'replace', path: '/a', value: { b: 1 } }],
      ['empty array to object', { a: [] }, { a: { b: 1 } }, { op: 'replace', path: '/a', value: { b: 1 } }],
      ['object with key "0" to array', { x: { '0': 1 } }, { x: [1] }, { op: 'replace', path: '/x', value: [1] }],
      ['root object to root array', { x: 1 }, [1], { op: 'replace', path: '', value: [1] }]
    ])('Should replace the whole value: %s', (_name, oldStruct, newStruct, expectedOperation) => {
      expect(getJsonPatch(oldStruct, newStruct)).toEqual([expectedOperation])
    })
  })

  test('Should escape keys as RFC 6901 tokens', () => {
    const oldStruct = { 'a/b': 1, 'c~d': 2, 'x[]': 3, '': 4 }
    const newStruct = { 'a/b': 9, 'c~d': 8, 'x[]': 7, '': 6 }

    expect(getJsonPatch(oldStruct, newStruct)).toEqual([
      { op: 'replace', path: '/a~1b', value: 9 },
      { op: 'replace', path: '/c~0d', value: 8 },
      { op: 'replace', path: '/x[]', value: 7 },
      { op: 'replace', path: '/', value: 6 }
    ])
  })

  test('Should accept JSON strings', () => {
    expect(getJsonPatch('{"a":1}', '{"a":2}')).toEqual([{ op: 'replace', path: '/a', value: 2 }])
  })

  test('Should treat "__proto__" as an ordinary own key', () => {
    expect(getJsonPatch(JSON.parse('{"__proto__":1}'), JSON.parse('{"__proto__":2}'))).toEqual([
      { op: 'replace', path: '/__proto__', value: 2 }
    ])
  })

  test('Should not alias values of the modified structure', () => {
    const newStruct = { a: { b: [1] } }
    const [operation] = getJsonPatch({}, newStruct) as Array<{ value: { b: Array<number> } }>

    operation.value.b.push(2)

    expect(newStruct).toEqual({ a: { b: [1] } })
  })

  test('Should transform oldJson into newJson', () => {
    const oldJson = loadFixture('oldJson.json')
    const newJson = loadFixture('newJson.json')

    expect(applyJsonPatch(oldJson, getJsonPatch(oldJson, newJson))).toEqual(newJson)
  })

  /**
   * Property test: for random pairs of documents, applying the patch to the original with a
   * strict RFC 6902 applier must give the modified document. The seed is fixed, so a failure
   * always reproduces with the same pair.
   */
  describe('round trip with random documents', () => {
    const KEYS = ['a', 'b', '0', '1', 'a/b', '~', 'x[]', '']
    const PRIMITIVES = [null, true, false, 0, 1, 'x', '']

    const createRandom = (seed: number): (() => number) => {
      let state = seed

      return () => {
        state = (state * 1103515245 + 12345) % 2147483648

        return state / 2147483648
      }
    }

    const createDocument = (random: () => number, depth = 0): unknown => {
      const roll = random()

      if (depth > 0 && (depth > 3 || roll < 0.35)) {
        return PRIMITIVES[Math.floor(random() * PRIMITIVES.length)]
      }

      if (roll < 0.65) {
        return Array.from({ length: Math.floor(random() * 4) }, () => createDocument(random, depth + 1))
      }

      const document: Record<string, unknown> = {}

      for (const key of KEYS) {
        if (random() < 0.4) {
          document[key] = createDocument(random, depth + 1)
        }
      }

      return document
    }

    test('Should transform the original into the modified document for 2000 random pairs', () => {
      const random = createRandom(42)

      for (let i = 0; i < 2000; i++) {
        const oldStruct = createDocument(random) as Record<string, any>
        const newStruct = createDocument(random) as Record<string, any>

        expect(applyJsonPatch(oldStruct, getJsonPatch(oldStruct, newStruct))).toEqual(newStruct)
      }
    })

    test('Should return an empty patch when a random document is compared with itself', () => {
      const random = createRandom(7)

      for (let i = 0; i < 500; i++) {
        const document = createDocument(random) as Record<string, any>

        expect(getJsonPatch(document, JSON.parse(JSON.stringify(document)))).toEqual([])
      }
    })
  })
})
