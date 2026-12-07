export interface ShareState {
  original: string
  modified: string
  isLodashLike: boolean
}

// Short keys keep the link shorter
interface SharePayload {
  o: string
  m: string
  l: boolean
}

const HASH_KEY = 's'

const toBase64Url = (text: string): string => {
  const binary = Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join('')

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromBase64Url = (encoded: string): string => {
  const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))

  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))
}

const isSharePayload = (value: unknown): value is SharePayload => {
  const payload = value as SharePayload

  return (
    typeof value === 'object' &&
    value !== null &&
    typeof payload.o === 'string' &&
    typeof payload.m === 'string' &&
    typeof payload.l === 'boolean'
  )
}

/**
 * Builds the URL hash that stores both documents and the options. The state stays in the
 * hash, so it is never sent to a server.
 */
export const createShareHash = (state: ShareState): string => {
  const payload: SharePayload = { o: state.original, m: state.modified, l: state.isLodashLike }

  return `#${HASH_KEY}=${toBase64Url(JSON.stringify(payload))}`
}

/**
 * Reads the state from a URL hash created by createShareHash. Returns null for anything else.
 */
export const readShareHash = (hash: string): ShareState | null => {
  const encoded = new URLSearchParams(hash.replace(/^#/, '')).get(HASH_KEY)

  if (!encoded) {
    return null
  }

  try {
    const payload: unknown = JSON.parse(fromBase64Url(encoded))

    return isSharePayload(payload) ? { original: payload.o, modified: payload.m, isLodashLike: payload.l } : null
  } catch {
    return null
  }
}
