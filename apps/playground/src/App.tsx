// Packages
import { useDeferredValue, useMemo, useState } from 'react'
import {
  Alert,
  Badge,
  Box,
  Button,
  Code,
  Container,
  Grid,
  Heading,
  HStack,
  Link,
  NativeSelect,
  SegmentGroup,
  Stack,
  Text
} from '@chakra-ui/react'
import { version as jsonDifferenceVersion } from 'json-difference/package.json'
import { ArrowLeftRight, Braces, Check, ExternalLink, Link as LinkIcon, Trash2 } from 'lucide-react'

// Components
import { JsonEditor } from './components/JsonEditor'
import { Results } from './components/Results'
import { ResultView } from './components/ResultPanel'

// Lib
import { EXAMPLES, toEditorText } from './lib/examples'
import { parseDocument, runAll } from './lib/run'
import { createShareHash, readShareHash, ShareState } from './lib/share'

const LINKS = [
  { label: 'GitHub', href: 'https://github.com/lukascivil/json-difference' },
  { label: 'npm', href: 'https://www.npmjs.com/package/json-difference' },
  { label: 'Documentation', href: 'https://github.com/lukascivil/json-difference/tree/master/libs/json-difference#readme' },
  { label: 'Report an issue', href: 'https://github.com/lukascivil/json-difference/issues' }
]

const PATH_FORMATS = [
  { value: 'slash', label: 'Slash  a/b/0[]' },
  { value: 'lodash', label: 'Lodash  a.b[0]' }
]

const VIEWS = [
  { value: 'table', label: 'Table' },
  { value: 'json', label: 'JSON' }
]

const DEFAULT_STATE: ShareState = {
  original: toEditorText(EXAMPLES[0].original),
  modified: toEditorText(EXAMPLES[0].modified),
  isLodashLike: false
}

// Formats a document when it is valid JSON, and leaves the text alone otherwise
const formatText = (text: string): string => {
  const parsed = parseDocument(text)

  return parsed.ok ? toEditorText(parsed.value) : text
}

const App = () => {
  // A shared link restores both documents and the options
  const [initialState] = useState(() => readShareHash(window.location.hash) ?? DEFAULT_STATE)
  const [original, setOriginal] = useState(initialState.original)
  const [modified, setModified] = useState(initialState.modified)
  const [isLodashLike, setIsLodashLike] = useState(initialState.isLodashLike)
  const [view, setView] = useState<ResultView>('table')
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'in-address-bar'>('idle')

  // Keep typing responsive on large documents
  const deferredOriginal = useDeferredValue(original)
  const deferredModified = useDeferredValue(modified)
  const parsedOriginal = useMemo(() => parseDocument(deferredOriginal), [deferredOriginal])
  const parsedModified = useMemo(() => parseDocument(deferredModified), [deferredModified])
  const results = useMemo(
    () => (parsedOriginal.ok && parsedModified.ok ? runAll(parsedOriginal.value, parsedModified.value, isLodashLike) : null),
    [parsedOriginal, parsedModified, isLodashLike]
  )

  const currentExample = EXAMPLES.find(
    (example) => toEditorText(example.original) === original && toEditorText(example.modified) === modified
  )

  const setDocuments = (nextOriginal: string, nextModified: string) => {
    setOriginal(nextOriginal)
    setModified(nextModified)
    setShareStatus('idle')
  }

  // Each editor updates only its own document: typing in one editor right after the other,
  // before React renders again, must not write a stale copy of the other document back
  const handleOriginalChange = (value: string) => {
    setOriginal(value)
    setShareStatus('idle')
  }

  const handleModifiedChange = (value: string) => {
    setModified(value)
    setShareStatus('idle')
  }

  const handleExampleChange = (id: string) => {
    const example = EXAMPLES.find((item) => item.id === id)

    if (example) {
      setDocuments(toEditorText(example.original), toEditorText(example.modified))
    }
  }

  const handleShare = async () => {
    const hash = createShareHash({ original, modified, isLodashLike })

    window.history.replaceState(null, '', hash)

    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareStatus('copied')
    } catch {
      setShareStatus('in-address-bar')
    }
  }

  return (
    <Container maxW="7xl" py={{ base: 6, md: 8 }}>
      <Stack gap={6}>
        <Stack gap={2}>
          <HStack gap={3} flexWrap="wrap">
            <Heading size="2xl">
              <Text as="span" color="green.500">
                json-difference
              </Text>{' '}
              playground
            </Heading>
            <Badge colorPalette="green" variant="surface" title="Version of the library running on this page">
              v{jsonDifferenceVersion}
            </Badge>
          </HStack>
          <Text color="fg.muted">
            Try every function of the library with your own JSON. Everything runs in your browser; nothing is uploaded.
          </Text>
          <HStack gap={4} flexWrap="wrap" fontSize="sm">
            <Code>npm install json-difference</Code>
            {LINKS.map(({ label, href }) => (
              <Link key={href} href={href} target="_blank" rel="noreferrer" color="green.600">
                {label} <ExternalLink size={12} />
              </Link>
            ))}
          </HStack>
        </Stack>

        <Stack gap={3}>
          <HStack gap={3} flexWrap="wrap" justify="space-between">
            <HStack gap={3} flexWrap="wrap">
              <NativeSelect.Root size="sm" width="auto">
                <NativeSelect.Field
                  aria-label="Load an example"
                  value={currentExample?.id ?? ''}
                  onChange={(event) => handleExampleChange(event.currentTarget.value)}
                >
                  <option value="" disabled>
                    Load an example…
                  </option>
                  {EXAMPLES.map((example) => (
                    <option key={example.id} value={example.id}>
                      {example.label}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
              <HStack gap={2}>
                <Text fontSize="sm" color="fg.muted">
                  Path format
                </Text>
                <SegmentGroup.Root
                  size="sm"
                  value={isLodashLike ? 'lodash' : 'slash'}
                  onValueChange={(details) => setIsLodashLike(details.value === 'lodash')}
                >
                  <SegmentGroup.Indicator />
                  <SegmentGroup.Items items={PATH_FORMATS} fontFamily="mono" />
                </SegmentGroup.Root>
              </HStack>
            </HStack>
            <HStack gap={2} flexWrap="wrap">
              <Button size="sm" variant="outline" onClick={() => setDocuments(modified, original)}>
                <ArrowLeftRight size={14} /> Swap
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDocuments(formatText(original), formatText(modified))}>
                <Braces size={14} /> Format
              </Button>
              <Button size="sm" variant="outline" colorPalette="red" onClick={() => setDocuments('', '')}>
                <Trash2 size={14} /> Clear
              </Button>
              <Button size="sm" colorPalette="green" onClick={handleShare}>
                {shareStatus === 'copied' ? <Check size={14} /> : <LinkIcon size={14} />}
                {shareStatus === 'copied' ? 'Link copied' : shareStatus === 'in-address-bar' ? 'Link in the address bar' : 'Share link'}
              </Button>
            </HStack>
          </HStack>
          {currentExample ? (
            <Text fontSize="sm" color="fg.muted">
              <Text as="span" fontWeight="semibold">
                {currentExample.label}:
              </Text>{' '}
              {currentExample.description}
            </Text>
          ) : null}
          <Grid templateColumns={{ base: '1fr', lg: 'repeat(2, 1fr)' }} gap={4}>
            <JsonEditor label="Original" value={original} onChange={handleOriginalChange} parsed={parsedOriginal} />
            <JsonEditor label="Modified" value={modified} onChange={handleModifiedChange} parsed={parsedModified} />
          </Grid>
        </Stack>

        <Stack gap={3}>
          <HStack justify="space-between" flexWrap="wrap" gap={3}>
            <Heading size="lg">Results</Heading>
            <SegmentGroup.Root size="sm" value={view} onValueChange={(details) => setView(details.value === 'json' ? 'json' : 'table')}>
              <SegmentGroup.Indicator />
              <SegmentGroup.Items items={VIEWS} />
            </SegmentGroup.Root>
          </HStack>
          {results ? (
            <Results results={results} isLodashLike={isLodashLike} view={view} />
          ) : (
            <Alert.Root status="info">
              <Alert.Indicator />
              <Alert.Title>Fix the JSON in both editors to see the results of every function.</Alert.Title>
            </Alert.Root>
          )}
        </Stack>

        <Box as="footer" borderTopWidth="1px" pt={4} fontSize="sm" color="fg.muted">
          MIT licensed. The share link keeps both documents in the URL hash, which browsers do not send to servers.
        </Box>
      </Stack>
    </Container>
  )
}

export default App
