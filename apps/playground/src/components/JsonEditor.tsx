// Packages
import { Box, Text } from '@chakra-ui/react'
import MonacoEditor from 'react-monaco-editor'

// Lib
import type { ParseResult } from '../lib/run'

const EDITOR_OPTIONS = {
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  fontSize: 13,
  tabSize: 2
}

interface JsonEditorProps {
  label: string
  value: string
  onChange: (value: string) => void
  parsed: ParseResult
}

export const JsonEditor = ({ label, value, onChange, parsed }: JsonEditorProps) => (
  // minW 0 lets the editor shrink inside the grid instead of overflowing on small screens
  <Box minW="0">
    <Text fontWeight="semibold" mb={1}>
      {label}
    </Text>
    <Box rounded="md" overflow="hidden" borderWidth="2px" borderColor={parsed.ok ? 'transparent' : 'red.500'}>
      <MonacoEditor height="320" language="json" theme="vs-dark" value={value} onChange={onChange} options={EDITOR_OPTIONS} />
    </Box>
    <Text minH="5" mt={1} fontSize="sm" color="red.500">
      {parsed.ok ? '' : parsed.error}
    </Text>
  </Box>
)
