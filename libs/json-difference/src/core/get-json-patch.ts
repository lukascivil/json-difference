// Models
import { JsonPatch } from '../models'

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const hasOwn = (object: object, key: string): boolean => Object.prototype.hasOwnProperty.call(object, key)

// Patch values must not alias the modified structure
const clone = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)))

// RFC 6901: escape "~" before "/" so a "~1" inside a key is not read back as "/"
const toToken = (key: string | number): string => String(key).replace(/~/g, '~0').replace(/\//g, '~1')

const diffValues = (oldValue: unknown, newValue: unknown, pointer: string, patch: Array<JsonPatch>): void => {
  if (Array.isArray(oldValue) && Array.isArray(newValue)) {
    const commonLength = Math.min(oldValue.length, newValue.length)

    for (let index = 0; index < commonLength; index++) {
      diffValues(oldValue[index], newValue[index], `${pointer}/${index}`, patch)
    }

    // Highest index first, so each remove leaves the lower indices in place
    for (let index = oldValue.length - 1; index >= newValue.length; index--) {
      patch.push({ op: 'remove', path: `${pointer}/${index}` })
    }

    for (let index = oldValue.length; index < newValue.length; index++) {
      patch.push({ op: 'add', path: `${pointer}/${index}`, value: clone(newValue[index]) })
    }

    return
  }

  if (isPlainObject(oldValue) && isPlainObject(newValue)) {
    for (const key of Object.keys(oldValue)) {
      const path = `${pointer}/${toToken(key)}`

      if (hasOwn(newValue, key)) {
        diffValues(oldValue[key], newValue[key], path, patch)
      } else {
        patch.push({ op: 'remove', path })
      }
    }

    for (const key of Object.keys(newValue)) {
      if (!hasOwn(oldValue, key)) {
        patch.push({ op: 'add', path: `${pointer}/${toToken(key)}`, value: clone(newValue[key]) })
      }
    }

    return
  }

  // Different primitives, or a type change (null, primitive, array, object): replace the whole value
  if (oldValue !== newValue) {
    patch.push({ op: 'replace', path: pointer, value: clone(newValue) })
  }
}

/**
 * This method returns an RFC 6902 JSON Patch that transforms the original structure into the
 * modified one. Paths are RFC 6901 JSON Pointers built from the real keys, so any key is
 * supported ("a/b", "x[]", "~", "").
 *
 * Only "add", "remove" and "replace" are emitted. Arrays are compared by index, like getDiff.
 * A subtree that only exists on one side is a single "add" or "remove", and a value that
 * changes type is a single "replace". Operations are ordered so they can be applied in sequence.
 *
 * @param oldStruct Original structure (object, array or JSON string)
 * @param newStruct Modified structure (object, array or JSON string)
 * @returns returns a list of JSON Patch operations
 *
 * @example
 *  const result = getJsonPatch({ a: 1, b: 2 }, { a: 9, c: 3 })
 *
 *  console.log(result)
 *  // Output: [
 *  //   { op: 'replace', path: '/a', value: 9 },
 *  //   { op: 'remove', path: '/b' },
 *  //   { op: 'add', path: '/c', value: 3 }
 *  // ]
 */
export const getJsonPatch = (oldStruct: Record<string, any> | string, newStruct: Record<string, any> | string): Array<JsonPatch> => {
  const preparedOldStruct = typeof oldStruct === 'string' ? JSON.parse(oldStruct) : oldStruct
  const preparedNewStruct = typeof newStruct === 'string' ? JSON.parse(newStruct) : newStruct
  const patch: Array<JsonPatch> = []

  diffValues(preparedOldStruct, preparedNewStruct, '', patch)

  return patch
}
