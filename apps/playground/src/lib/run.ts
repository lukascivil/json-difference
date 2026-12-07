// Packages
import { getDiff, getEditedPaths, getJsonPatch, getPathsDiff, getStructPaths } from 'json-difference'
import type { Delta, EditedPath, JsonPatch, PathsDiff, StructPaths } from 'json-difference'

export type ParseResult = { ok: true; value: Record<string, any> } | { ok: false; error: string }

export type Outcome<T> = { ok: true; value: T; ms: number } | { ok: false; error: string; ms: number }

export interface PlaygroundResults {
  getDiff: Outcome<Delta>
  getJsonPatch: Outcome<Array<JsonPatch>>
  getStructPaths: Outcome<{ original: StructPaths; modified: StructPaths }>
  getEditedPaths: Outcome<Array<EditedPath>>
  getPathsDiff: Outcome<{ removed: Array<PathsDiff>; added: Array<PathsDiff> }>
}

/**
 * Parses an editor's text. The library compares JSON documents, so the root must be an
 * object or an array.
 */
export const parseDocument = (text: string): ParseResult => {
  if (text.trim() === '') {
    return { ok: false, error: 'Paste a JSON object or array' }
  }

  let value: unknown

  try {
    value = JSON.parse(text)
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) }
  }

  if (typeof value !== 'object' || value === null) {
    return { ok: false, error: 'The root must be an object or an array' }
  }

  return { ok: true, value: value as Record<string, any> }
}

// Runs one call, timing it and turning a thrown error (e.g. a stack overflow) into a result
const measure = <T>(call: () => T): Outcome<T> => {
  const start = performance.now()

  try {
    const value = call()

    return { ok: true, value, ms: performance.now() - start }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error), ms: performance.now() - start }
  }
}

/**
 * Runs every public function of the library on the same pair of documents, exactly as the
 * code snippets shown in the playground call them.
 */
export const runAll = (original: Record<string, any>, modified: Record<string, any>, isLodashLike: boolean): PlaygroundResults => ({
  getDiff: measure(() => getDiff(original, modified, { isLodashLike })),
  getJsonPatch: measure(() => getJsonPatch(original, modified)),
  getStructPaths: measure(() => ({
    original: getStructPaths(original, isLodashLike),
    modified: getStructPaths(modified, isLodashLike)
  })),
  getEditedPaths: measure(() => getEditedPaths(getStructPaths(original, isLodashLike), getStructPaths(modified, isLodashLike))),
  getPathsDiff: measure(() => ({
    removed: getPathsDiff(getStructPaths(original, isLodashLike), getStructPaths(modified, isLodashLike)),
    added: getPathsDiff(getStructPaths(modified, isLodashLike), getStructPaths(original, isLodashLike))
  }))
})
