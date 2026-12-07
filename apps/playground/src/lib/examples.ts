export interface Example {
  id: string
  label: string
  // What to look at in the results
  description: string
  original: Record<string, any>
  modified: Record<string, any>
}

export const EXAMPLES: Array<Example> = [
  {
    id: 'basic',
    label: 'Basic object',
    description: 'Edited values, one key removed and one key added.',
    original: { color: { color1: 'black', color2: 'brown' }, special: true },
    modified: { color: { color1: 'red', color2: 'blue' }, special2: false }
  },
  {
    id: 'config-drift',
    label: 'Config drift',
    description: 'Nested settings: values edited, a new subtree, a new key inside an object and an array item removed.',
    original: {
      name: 'api',
      version: '1.4.0',
      port: 8080,
      features: { auth: true, cache: { ttl: 60 } },
      hosts: ['a.example.com', 'b.example.com']
    },
    modified: {
      name: 'api',
      version: '1.5.0',
      port: 8443,
      features: { auth: true, cache: { ttl: 300, maxSize: 1000 }, beta: ['search'] },
      hosts: ['a.example.com']
    }
  },
  {
    id: 'arrays',
    label: 'Arrays (compared by index)',
    description: 'Arrays are compared by index: removing the first tag shows as edits plus one removal at the end.',
    original: {
      tags: ['json', 'diff', 'patch'],
      matrix: [
        [1, 2],
        [3, 4]
      ]
    },
    modified: { tags: ['diff', 'patch'], matrix: [[1, 2], [3, 5], [6]] }
  },
  {
    id: 'array-root',
    label: 'Array at the root',
    description: 'The root can be an array, like a list returned by an API.',
    original: [
      { id: 1, name: 'Item A', roles: ['admin'] },
      { id: 2, name: 'Item B', roles: [] }
    ],
    modified: [
      { id: 1, name: 'Item A', roles: ['admin', 'editor'] },
      { id: 2, name: 'Item B', roles: [], active: false }
    ]
  },
  {
    id: 'type-changes',
    label: 'Type changes',
    description:
      'A value that changes type (null, [] or text becoming an object or array) is an edit in getDiff and a single replace in JSON Patch.',
    original: { a: null, b: [], c: 'text', d: { x: 1 } },
    modified: { a: { id: 1 }, b: { id: 2 }, c: [1], d: [1] }
  },
  {
    id: 'special-keys',
    label: 'Keys with "/", "~", "[]" or ""',
    description:
      'In the slash format the key "a/b" and the nested a.b share the path a/b, so getDiff reports only one of the two changes. JSON Patch keeps both: /a~1b and /a/b.',
    original: { 'a/b': 1, a: { b: 'nested' }, 'c~d': true, 'x[]': 'old', '': 0 },
    modified: { 'a/b': 2, a: { b: 'changed' }, 'c~d': false, 'x[]': 'new', '': 1 }
  },
  {
    id: 'root-type',
    label: 'Root object becomes an array',
    description: 'getDiff reports the root change as __root__, and JSON Patch replaces the whole document.',
    original: { id: 1 },
    modified: [{ id: 1 }]
  }
]

export const toEditorText = (value: unknown): string => JSON.stringify(value, null, 2)
