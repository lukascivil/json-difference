// Packages
import { ReactNode } from 'react'
import { Alert, Box, Button, Clipboard, HStack, Stack, Text } from '@chakra-ui/react'
import MonacoEditor from 'react-monaco-editor'
import { Timer } from 'lucide-react'

// Lib
import type { Outcome } from '../lib/run'

export type ResultView = 'table' | 'json'

const JSON_VIEW_OPTIONS = {
  readOnly: true,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  fontSize: 13
}

interface ResultPanelProps<T> {
  // The exact call that produced the result, shown as a snippet
  call: string
  note: ReactNode
  outcome: Outcome<T>
  view: ResultView
  children: (value: T) => ReactNode
}

export const ResultPanel = <T,>({ call, note, outcome, view, children }: ResultPanelProps<T>) => {
  const json = outcome.ok ? JSON.stringify(outcome.value, null, 2) : ''

  return (
    <Stack gap={3}>
      <Text fontSize="sm" color="fg.muted">
        {note}
      </Text>
      <HStack align="start" justify="space-between" gap={3} flexWrap="wrap">
        <Box as="pre" flex="1" minW="0" overflowX="auto" bg="gray.900" color="gray.100" fontSize="xs" px={3} py={2} rounded="md">
          {call}
        </Box>
        <HStack gap={3}>
          <HStack gap={1} fontSize="xs" color="fg.muted" title="Time spent in this call, measured in your browser">
            <Timer size={14} />
            <Text>{outcome.ms.toFixed(2)} ms</Text>
          </HStack>
          {outcome.ok ? (
            <Clipboard.Root value={json}>
              <Clipboard.Trigger asChild>
                <Button size="xs" variant="surface">
                  <Clipboard.Indicator />
                  Copy JSON
                </Button>
              </Clipboard.Trigger>
            </Clipboard.Root>
          ) : null}
        </HStack>
      </HStack>
      {!outcome.ok ? (
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>The function threw an error</Alert.Title>
            <Alert.Description>{outcome.error}</Alert.Description>
          </Alert.Content>
        </Alert.Root>
      ) : view === 'json' ? (
        <Box rounded="md" overflow="hidden">
          <MonacoEditor height="420" language="json" theme="vs-dark" value={json} options={JSON_VIEW_OPTIONS} />
        </Box>
      ) : (
        children(outcome.value)
      )}
    </Stack>
  )
}
