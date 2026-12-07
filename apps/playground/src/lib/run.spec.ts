// Packages
import { getDiff, getEditedPaths, getJsonPatch, getPathsDiff, getStructPaths } from 'json-difference'

// Lib
import { parseDocument, runAll } from './run'

describe('parseDocument', () => {
  test.each([
    ['an object', '{ "a": [1, null] }', { a: [1, null] }],
    ['an array', '[{ "a": 1 }]', [{ a: 1 }]]
  ])('Should accept %s', (_name, text, expectedValue) => {
    expect(parseDocument(text)).toEqual({ ok: true, value: expectedValue })
  })

  test('Should ask for a document when the text is blank', () => {
    expect(parseDocument('  \n ')).toEqual({ ok: false, error: 'Paste a JSON object or array' })
  })

  test('Should return the parser message for invalid JSON', () => {
    const result = parseDocument('{ "a": }')

    expect(result.ok).toBe(false)
    expect(result.ok === false && result.error.length > 0).toBe(true)
  })

  test.each(['5', '"text"', 'null', 'true'])('Should reject a root that is not an object or array: %s', (text) => {
    expect(parseDocument(text)).toEqual({ ok: false, error: 'The root must be an object or an array' })
  })
})

describe('runAll', () => {
  const original = { a: 1, list: [1, 2], nested: { b: 1 }, gone: true }
  const modified = { a: 2, list: [1], nested: { b: 2 }, added: null }

  test('Should return what each library function returns', () => {
    const results = runAll(original, modified, false)

    expect(results.getDiff).toEqual({ ok: true, value: getDiff(original, modified, { isLodashLike: false }), ms: expect.any(Number) })
    expect(results.getJsonPatch).toEqual({ ok: true, value: getJsonPatch(original, modified), ms: expect.any(Number) })
    expect(results.getStructPaths).toEqual({
      ok: true,
      value: { original: getStructPaths(original, false), modified: getStructPaths(modified, false) },
      ms: expect.any(Number)
    })
    expect(results.getEditedPaths).toEqual({
      ok: true,
      value: getEditedPaths(getStructPaths(original, false), getStructPaths(modified, false)),
      ms: expect.any(Number)
    })
    expect(results.getPathsDiff).toEqual({
      ok: true,
      value: {
        removed: getPathsDiff(getStructPaths(original, false), getStructPaths(modified, false)),
        added: getPathsDiff(getStructPaths(modified, false), getStructPaths(original, false))
      },
      ms: expect.any(Number)
    })
  })

  test('Should pass the lodash option to every path-based function', () => {
    const results = runAll(original, modified, true)

    expect(results.getDiff).toEqual({ ok: true, value: getDiff(original, modified, { isLodashLike: true }), ms: expect.any(Number) })
    expect(results.getDiff.ok && results.getDiff.value.edited.map(([path]) => path)).toContain('nested.b')
    expect(results.getStructPaths.ok && Object.keys(results.getStructPaths.value.original)).toContain('list[1]')
    expect(results.getEditedPaths.ok && results.getEditedPaths.value.map(([path]) => path)).toContain('nested.b')
    expect(results.getPathsDiff.ok && results.getPathsDiff.value.removed.map(([path]) => path)).toContain('list[1]')
  })

  test('Should report an error from a library function instead of throwing', () => {
    let deep: Record<string, unknown> = {}

    for (let i = 0; i < 100000; i++) {
      deep = { a: deep }
    }

    const results = runAll(deep, {}, false)

    expect(results.getDiff).toEqual({ ok: false, error: expect.stringContaining('call stack'), ms: expect.any(Number) })
  })
})
