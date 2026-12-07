// Packages
import { ReactNode } from 'react'
import { Badge, Stack, Table, Text } from '@chakra-ui/react'

// Rendering thousands of rows makes typing slow; the JSON view always has everything
const ROW_LIMIT = 500

export const Value = ({ value }: { value: unknown }) =>
  value === undefined ? (
    <Text color="fg.subtle">—</Text>
  ) : (
    <Text fontFamily="mono" fontSize="xs" wordBreak="break-all">
      {JSON.stringify(value)}
    </Text>
  )

// An empty path is the key "" in path maps, and the whole document in a JSON Pointer
export const Path = ({ path, emptyLabel = '""' }: { path: string; emptyLabel?: string }) => (
  <Text fontFamily="mono" fontSize="xs" wordBreak="break-all">
    {path === '' ? emptyLabel : path}
  </Text>
)

const KIND_COLORS: Record<string, string> = {
  added: 'green',
  add: 'green',
  removed: 'red',
  remove: 'red',
  edited: 'orange',
  replace: 'orange'
}

export const Kind = ({ kind }: { kind: string }) => (
  <Badge colorPalette={KIND_COLORS[kind] ?? 'gray'} variant="subtle" fontFamily="mono">
    {kind}
  </Badge>
)

interface DataTableProps {
  caption?: string
  headers: Array<string>
  rows: Array<Array<ReactNode>>
  empty: string
}

export const DataTable = ({ caption, headers, rows, empty }: DataTableProps) => (
  <Stack gap={1} minW="0">
    {caption ? (
      <Text fontSize="sm" fontWeight="semibold">
        {caption} <Badge variant="outline">{rows.length}</Badge>
      </Text>
    ) : null}
    {rows.length === 0 ? (
      <Text fontSize="sm" color="fg.muted" borderWidth="1px" rounded="md" px={3} py={2}>
        {empty}
      </Text>
    ) : (
      <Table.ScrollArea borderWidth="1px" rounded="md" maxH="480px">
        <Table.Root size="sm" stickyHeader>
          <Table.Header>
            <Table.Row>
              {headers.map((header) => (
                <Table.ColumnHeader key={header}>{header}</Table.ColumnHeader>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.slice(0, ROW_LIMIT).map((cells, rowIndex) => (
              <Table.Row key={rowIndex}>
                {cells.map((cell, cellIndex) => (
                  <Table.Cell key={cellIndex} verticalAlign="top">
                    {cell}
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
    )}
    {rows.length > ROW_LIMIT ? (
      <Text fontSize="xs" color="fg.muted">
        Showing the first {ROW_LIMIT} of {rows.length} rows. Switch to the JSON view to see all of them.
      </Text>
    ) : null}
  </Stack>
)
