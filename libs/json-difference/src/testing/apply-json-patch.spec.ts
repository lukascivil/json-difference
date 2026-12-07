// Helpers
import { applyJsonPatch, JsonPatchError, JsonPatchOperation } from './apply-json-patch'

describe('applyJsonPatch (strict RFC 6902 test oracle)', () => {
  describe('add', () => {
    test('Should add a new member to an object', () => {
      expect(applyJsonPatch({ a: 1 }, [{ op: 'add', path: '/b', value: 2 }])).toEqual({ a: 1, b: 2 })
    })

    test('Should overwrite an existing object member (RFC 6902 §4.1)', () => {
      expect(applyJsonPatch({ a: 1 }, [{ op: 'add', path: '/a', value: 2 }])).toEqual({ a: 2 })
    })

    test('Should insert into an array shifting later elements right', () => {
      expect(applyJsonPatch([1, 3], [{ op: 'add', path: '/1', value: 2 }])).toEqual([1, 2, 3])
    })

    test('Should append to an array with the "-" token', () => {
      expect(applyJsonPatch([1], [{ op: 'add', path: '/-', value: 2 }])).toEqual([1, 2])
    })

    test('Should append to an array when the index equals its length', () => {
      expect(applyJsonPatch([1], [{ op: 'add', path: '/1', value: 2 }])).toEqual([1, 2])
    })

    test('Should replace the whole document when the path is the root pointer', () => {
      expect(applyJsonPatch({ a: 1 }, [{ op: 'add', path: '', value: [1] }])).toEqual([1])
    })
  })

  describe('remove', () => {
    test('Should remove an object member', () => {
      expect(applyJsonPatch({ a: 1, b: 2 }, [{ op: 'remove', path: '/b' }])).toEqual({ a: 1 })
    })

    test('Should remove an array element shifting later elements left', () => {
      expect(applyJsonPatch([1, 2, 3], [{ op: 'remove', path: '/1' }])).toEqual([1, 3])
    })
  })

  describe('replace', () => {
    test('Should replace an object member', () => {
      expect(applyJsonPatch({ a: 1 }, [{ op: 'replace', path: '/a', value: 9 }])).toEqual({ a: 9 })
    })

    test('Should replace an array element without changing the array length', () => {
      expect(applyJsonPatch([1, 2, 3], [{ op: 'replace', path: '/1', value: 9 }])).toEqual([1, 9, 3])
    })

    test('Should replace the whole document when the path is the root pointer', () => {
      expect(applyJsonPatch({ a: 1 }, [{ op: 'replace', path: '', value: 'x' }])).toEqual('x')
    })
  })

  describe('JSON Pointer (RFC 6901)', () => {
    test('Should decode "~1" as "/" and "~0" as "~"', () => {
      const document = { 'a/b': 1, 'c~d': 2 }
      const patch: Array<JsonPatchOperation> = [
        { op: 'replace', path: '/a~1b', value: 9 },
        { op: 'remove', path: '/c~0d' }
      ]

      expect(applyJsonPatch(document, patch)).toEqual({ 'a/b': 9 })
    })

    test('Should decode "~01" as the literal key "~1", not "/"', () => {
      const document = { '~1': 1, '/': 2 }

      expect(applyJsonPatch(document, [{ op: 'replace', path: '/~01', value: 9 }])).toEqual({ '~1': 9, '/': 2 })
    })

    test('Should address the empty-string key with "/"', () => {
      expect(applyJsonPatch({ '': { '': 1 } }, [{ op: 'replace', path: '//', value: 9 }])).toEqual({ '': { '': 9 } })
    })

    test('Should navigate through nested objects and arrays', () => {
      const document = { a: [{ b: 1 }] }

      expect(applyJsonPatch(document, [{ op: 'replace', path: '/a/0/b', value: 9 }])).toEqual({ a: [{ b: 9 }] })
    })
  })

  describe('safety', () => {
    test('Should not mutate the input document', () => {
      const document = { a: [1, 2], b: { c: 1 } }

      applyJsonPatch(document, [
        { op: 'remove', path: '/a/0' },
        { op: 'replace', path: '/b/c', value: 9 }
      ])

      expect(document).toEqual({ a: [1, 2], b: { c: 1 } })
    })

    test('Should not alias patch values into the result', () => {
      const value = { nested: [1] }
      const result = applyJsonPatch({}, [{ op: 'add', path: '/a', value }]) as { a: { nested: Array<number> } }

      result.a.nested.push(2)

      expect(value).toEqual({ nested: [1] })
    })

    test('Should store "__proto__" as an own member without touching Object.prototype', () => {
      const result = applyJsonPatch({}, [{ op: 'add', path: '/__proto__', value: { polluted: true } }])

      expect(Object.prototype.hasOwnProperty.call(result, '__proto__')).toBe(true)
      expect(({} as Record<string, unknown>)['polluted']).toBeUndefined()
    })

    test('Should refuse to traverse an inherited "__proto__" member', () => {
      expect(() => applyJsonPatch({}, [{ op: 'add', path: '/__proto__/polluted', value: true }])).toThrow(JsonPatchError)
      expect(({} as Record<string, unknown>)['polluted']).toBeUndefined()
    })

    test('Should apply operations in order so later ops see earlier results', () => {
      const patch: Array<JsonPatchOperation> = [
        { op: 'add', path: '/a', value: {} },
        { op: 'add', path: '/a/b', value: 1 }
      ]

      expect(applyJsonPatch({}, patch)).toEqual({ a: { b: 1 } })
    })
  })

  describe('rejects invalid operations', () => {
    test.each<[string, unknown, JsonPatchOperation]>([
      ['remove of a missing object member', { a: 1 }, { op: 'remove', path: '/b' }],
      ['replace of a missing object member', { a: 1 }, { op: 'replace', path: '/b', value: 1 }],
      ['add under a missing parent', {}, { op: 'add', path: '/a/b', value: 1 }],
      ['add under a primitive parent', { a: 1 }, { op: 'add', path: '/a/b', value: 1 }],
      ['add past the end of an array', [1], { op: 'add', path: '/2', value: 1 }],
      ['remove past the end of an array', [1], { op: 'remove', path: '/1' }],
      ['replace past the end of an array', [1], { op: 'replace', path: '/1', value: 1 }],
      ['array index with a leading zero', [1, 2], { op: 'replace', path: '/01', value: 1 }],
      ['negative array index', [1], { op: 'remove', path: '/-1' }],
      ['non-numeric array index', [1], { op: 'remove', path: '/a' }],
      ['"-" used outside of add', [1], { op: 'remove', path: '/-' }],
      ['pointer without a leading "/"', { a: 1 }, { op: 'remove', path: 'a' }],
      ['invalid "~" escape', { '~2': 1 }, { op: 'remove', path: '/~2' }],
      ['remove of the root document', { a: 1 }, { op: 'remove', path: '' }],
      ['add without a value member', {}, { op: 'add', path: '/a' }],
      ['unsupported operation', { a: 1 }, { op: 'move', path: '/b' }]
    ])('Should throw on %s', (_name, document, operation) => {
      expect(() => applyJsonPatch(document, [operation])).toThrow(JsonPatchError)
    })
  })
})
