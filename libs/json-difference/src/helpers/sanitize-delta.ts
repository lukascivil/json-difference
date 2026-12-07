import { Delta, EditedPath } from '../models'
import { ARRAY_SENTINEL, OBJECT_SENTINEL, unwrapSentinel } from './unwrap-sentinel'

const isPlainObject = (value: unknown): boolean => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * This method returns the sanitized delta.
 * Some paths returned by getStructPaths() may not make much sense and be redundant to the end user.
 *
 * @param delta Delta to be sanitized
 * @returns Sanitized Delta
 */
const sanitizeDelta = (delta: Delta): Delta => {
  delta.edited = delta.edited
    .filter((editedPath) => {
      // Unnecessary path: a container that keeps its type and only gains children
      // is not an edit, the children are already reported in `added`.
      // [{}] vs [{"":""}] and [[]] vs [[1]] => false
      // A type change such as null or [] becoming a non-empty object must be kept.
      const objectGainedChildren = editedPath[2] === OBJECT_SENTINEL && isPlainObject(editedPath[1])
      const arrayGainedItems = editedPath[2] === ARRAY_SENTINEL && Array.isArray(editedPath[1])

      if (objectGainedChildren || arrayGainedItems) {
        return false
      }

      return true
    })
    .map((editedPath): EditedPath => {
      // Sentinel values ("@{}" / "@[]") are for internal use only and must never
      // leak to user-facing output. Preserve original tuple reference when no
      // sentinel is present to avoid unnecessary allocations.
      const unwrapped = unwrapSentinel(editedPath[2])

      return unwrapped === editedPath[2] ? editedPath : [editedPath[0], editedPath[1], unwrapped]
    })

  return delta
}

export default sanitizeDelta
