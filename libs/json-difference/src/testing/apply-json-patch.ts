/**
 * Strict RFC 6902 applier used ONLY as a test oracle for the JSON Patch generator.
 * It is intentionally not exported from the package entry point.
 *
 * "Strict" means every operation is validated against RFC 6902 / RFC 6901 and an
 * invalid one throws a JsonPatchError instead of being silently ignored, so a
 * wrong patch can never make a round-trip test pass by accident.
 *
 * Supports the operations the generator emits: add, remove and replace.
 */

export interface JsonPatchOperation {
  op: string
  path: string
  value?: unknown
}

export class JsonPatchError extends Error {
  override name = 'JsonPatchError'
}

type Container = Record<string, unknown> | Array<unknown>

const ARRAY_INDEX = /^(0|[1-9][0-9]*)$/
const INVALID_ESCAPE = /~(?![01])/

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

const isContainer = (value: unknown): value is Container => typeof value === 'object' && value !== null

const hasOwn = (object: object, key: string): boolean => Object.prototype.hasOwnProperty.call(object, key)

// defineProperty creates an own data property even for "__proto__", so a patch can
// never reach Object.prototype through an assignment.
const setMember = (object: Record<string, unknown>, key: string, value: unknown): void => {
  Object.defineProperty(object, key, { value, writable: true, enumerable: true, configurable: true })
}

const parsePointer = (pointer: string): Array<string> => {
  if (pointer === '') {
    return []
  }

  if (!pointer.startsWith('/')) {
    throw new JsonPatchError(`Invalid JSON Pointer "${pointer}": must be empty or start with "/"`)
  }

  return pointer
    .slice(1)
    .split('/')
    .map((token) => {
      if (INVALID_ESCAPE.test(token)) {
        throw new JsonPatchError(`Invalid JSON Pointer "${pointer}": "~" must be followed by 0 or 1`)
      }

      // RFC 6901 §4: decode "~1" before "~0" so "~01" becomes "~1" and not "/"
      return token.replace(/~1/g, '/').replace(/~0/g, '~')
    })
}

const parseIndex = (token: string, path: string): number => {
  if (!ARRAY_INDEX.test(token)) {
    throw new JsonPatchError(`Invalid array index "${token}" in "${path}"`)
  }

  return Number(token)
}

const resolveParent = (document: unknown, tokens: Array<string>, path: string): Container => {
  let current = document

  for (const token of tokens.slice(0, -1)) {
    if (!isContainer(current)) {
      throw new JsonPatchError(`Path "${path}" traverses a non-container value`)
    }

    if (Array.isArray(current)) {
      const index = parseIndex(token, path)

      if (index >= current.length) {
        throw new JsonPatchError(`Path "${path}" does not exist`)
      }

      current = current[index]
    } else {
      if (!hasOwn(current, token)) {
        throw new JsonPatchError(`Path "${path}" does not exist`)
      }

      current = current[token]
    }
  }

  if (!isContainer(current)) {
    throw new JsonPatchError(`Parent of "${path}" is not an object or array`)
  }

  return current
}

const requireValue = (operation: JsonPatchOperation): unknown => {
  if (!hasOwn(operation, 'value') || operation.value === undefined) {
    throw new JsonPatchError(`"${operation.op}" at "${operation.path}" is missing a "value" member`)
  }

  return clone(operation.value)
}

const applyToArray = (array: Array<unknown>, operation: JsonPatchOperation, token: string): void => {
  const { op, path } = operation

  if (op === 'add') {
    const index = token === '-' ? array.length : parseIndex(token, path)

    if (index > array.length) {
      throw new JsonPatchError(`Index out of bounds in "${path}"`)
    }

    array.splice(index, 0, requireValue(operation))

    return
  }

  const index = parseIndex(token, path)

  if (index >= array.length) {
    throw new JsonPatchError(`Index out of bounds in "${path}"`)
  }

  if (op === 'remove') {
    array.splice(index, 1)
  } else {
    array[index] = requireValue(operation)
  }
}

const applyToObject = (object: Record<string, unknown>, operation: JsonPatchOperation, key: string): void => {
  const { op, path } = operation

  if (op !== 'add' && !hasOwn(object, key)) {
    throw new JsonPatchError(`Path "${path}" does not exist`)
  }

  if (op === 'remove') {
    delete object[key]
  } else {
    setMember(object, key, requireValue(operation))
  }
}

const applyOperation = (document: unknown, operation: JsonPatchOperation): unknown => {
  const { op, path } = operation

  if (op !== 'add' && op !== 'remove' && op !== 'replace') {
    throw new JsonPatchError(`Unsupported operation "${op}"`)
  }

  const tokens = parsePointer(path)

  if (tokens.length === 0) {
    if (op === 'remove') {
      throw new JsonPatchError('Removing the root document is not supported')
    }

    return requireValue(operation)
  }

  const parent = resolveParent(document, tokens, path)
  const lastToken = tokens[tokens.length - 1]

  if (Array.isArray(parent)) {
    applyToArray(parent, operation, lastToken)
  } else {
    applyToObject(parent, operation, lastToken)
  }

  return document
}

/**
 * Apply an RFC 6902 patch and return the new document. The input document and the
 * patch values are cloned, never mutated or aliased. Throws JsonPatchError on the
 * first invalid operation.
 */
export const applyJsonPatch = (document: unknown, patch: ReadonlyArray<JsonPatchOperation>): unknown =>
  patch.reduce<unknown>(applyOperation, clone(document))
