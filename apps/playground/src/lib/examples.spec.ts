// Packages
import { getJsonPatch } from 'json-difference'

// Lib
import { EXAMPLES, toEditorText } from './examples'

describe('examples', () => {
  test('Should have unique ids', () => {
    const ids = EXAMPLES.map(({ id }) => id)

    expect(new Set(ids).size).toBe(ids.length)
  })

  test.each(EXAMPLES.map((example) => [example.label, example] as const))('Should show at least one change: %s', (_label, example) => {
    expect(getJsonPatch(example.original, example.modified).length).toBeGreaterThan(0)
  })

  test('Should format editor text as indented JSON', () => {
    expect(toEditorText({ a: [1] })).toBe('{\n  "a": [\n    1\n  ]\n}')
  })
})
