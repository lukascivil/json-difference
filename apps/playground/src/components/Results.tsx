// Packages
import { useState } from 'react'
import { Badge, Code, Grid, Tabs } from '@chakra-ui/react'
import type { PathsDiff, StructPaths } from 'json-difference'

// Components
import { DataTable, Kind, Path, Value } from './DataTable'
import { ResultPanel, ResultView } from './ResultPanel'

// Lib
import type { PlaygroundResults } from '../lib/run'

type FunctionName = keyof PlaygroundResults

const pathRows = (paths: Array<PathsDiff>) => paths.map(([path, value]) => [<Path path={path} />, <Value value={value} />])

const structRows = (paths: StructPaths) => pathRows(Object.entries(paths))

// Number shown next to each tab name; null when a count would not mean much
const countOf = (results: PlaygroundResults, name: FunctionName): number | null => {
  switch (name) {
    case 'getDiff': {
      if (!results.getDiff.ok) return null
      const { added, removed, edited } = results.getDiff.value

      return added.length + removed.length + edited.length
    }
    case 'getJsonPatch':
      return results.getJsonPatch.ok ? results.getJsonPatch.value.length : null
    case 'getEditedPaths':
      return results.getEditedPaths.ok ? results.getEditedPaths.value.length : null
    case 'getPathsDiff':
      return results.getPathsDiff.ok ? results.getPathsDiff.value.removed.length + results.getPathsDiff.value.added.length : null
    default:
      return null
  }
}

const FUNCTION_NAMES: Array<FunctionName> = ['getDiff', 'getJsonPatch', 'getStructPaths', 'getEditedPaths', 'getPathsDiff']

interface ResultsProps {
  results: PlaygroundResults
  isLodashLike: boolean
  view: ResultView
}

export const Results = ({ results, isLodashLike, view }: ResultsProps) => {
  const [tab, setTab] = useState<FunctionName>('getDiff')
  const lodashArgument = isLodashLike ? ', true' : ''
  const original = `getStructPaths(original${lodashArgument})`
  const modified = `getStructPaths(modified${lodashArgument})`

  return (
    <Tabs.Root value={tab} onValueChange={(details) => setTab(details.value as FunctionName)} lazyMount unmountOnExit variant="enclosed">
      <Tabs.List flexWrap="wrap">
        {FUNCTION_NAMES.map((name) => {
          const count = countOf(results, name)

          return (
            <Tabs.Trigger key={name} value={name} fontFamily="mono">
              {name}
              {count !== null ? (
                <Badge size="sm" variant="solid" colorPalette={count > 0 ? 'green' : 'gray'}>
                  {count}
                </Badge>
              ) : null}
              {!results[name].ok ? (
                <Badge size="sm" variant="solid" colorPalette="red">
                  error
                </Badge>
              ) : null}
            </Tabs.Trigger>
          )
        })}
      </Tabs.List>

      <Tabs.Content value="getDiff">
        <ResultPanel
          call={`getDiff(original, modified${isLodashLike ? ', { isLodashLike: true }' : ''})`}
          note="The high-level entry point: every leaf path that was added, removed or edited."
          outcome={results.getDiff}
          view={view}
        >
          {({ added, removed, edited }) => (
            <DataTable
              headers={['Change', 'Path', 'Original value', 'Modified value']}
              rows={[
                ...added.map(([path, value]) => [
                  <Kind kind="added" />,
                  <Path path={path} />,
                  <Value value={undefined} />,
                  <Value value={value} />
                ]),
                ...removed.map(([path, value]) => [
                  <Kind kind="removed" />,
                  <Path path={path} />,
                  <Value value={value} />,
                  <Value value={undefined} />
                ]),
                ...edited.map(([path, oldValue, newValue]) => [
                  <Kind kind="edited" />,
                  <Path path={path} />,
                  <Value value={oldValue} />,
                  <Value value={newValue} />
                ])
              ]}
              empty="No differences."
            />
          )}
        </ResultPanel>
      </Tabs.Content>

      <Tabs.Content value="getJsonPatch">
        <ResultPanel
          call="getJsonPatch(original, modified)"
          note={
            <>
              An RFC 6902 JSON Patch that turns the original into the modified document. Paths are RFC 6901 pointers built from the real
              keys (<Code size="sm">"a/b"</Code> becomes <Code size="sm">/a~1b</Code>), so the path format option does not apply.
            </>
          }
          outcome={results.getJsonPatch}
          view={view}
        >
          {(patch) => (
            <DataTable
              headers={['#', 'Operation', 'Path', 'Value']}
              rows={patch.map((operation, index) => [
                index + 1,
                <Kind kind={operation.op} />,
                <Path path={operation.path} emptyLabel='"" (whole document)' />,
                <Value value={operation.op === 'remove' ? undefined : operation.value} />
              ])}
              empty="No operations: the documents are equal."
            />
          )}
        </ResultPanel>
      </Tabs.Content>

      <Tabs.Content value="getStructPaths">
        <ResultPanel
          call={`${original}\n${modified}`}
          note={
            <>
              Flattens a document into a map of path → value. <Code size="sm">"@{'{}'}"</Code> and <Code size="sm">"@[]"</Code> mark an
              object or array that has children, and <Code size="sm">__root__</Code> records the type of the root.
            </>
          }
          outcome={results.getStructPaths}
          view={view}
        >
          {({ original: originalPaths, modified: modifiedPaths }) => (
            <Grid templateColumns={{ base: '1fr', lg: 'repeat(2, 1fr)' }} gap={4}>
              <DataTable caption="Original" headers={['Path', 'Value']} rows={structRows(originalPaths)} empty="No paths." />
              <DataTable caption="Modified" headers={['Path', 'Value']} rows={structRows(modifiedPaths)} empty="No paths." />
            </Grid>
          )}
        </ResultPanel>
      </Tabs.Content>

      <Tabs.Content value="getEditedPaths">
        <ResultPanel
          call={`getEditedPaths(${original}, ${modified})`}
          note={
            <>
              Paths present in both maps whose value changed. This is the raw output, so a <Code size="sm">"@{'{}'}"</Code> or{' '}
              <Code size="sm">"@[]"</Code> can still show on the modified side. getDiff then drops containers that only gained children and
              turns the remaining sentinels into <Code size="sm">{'{}'}</Code> or <Code size="sm">[]</Code>.
            </>
          }
          outcome={results.getEditedPaths}
          view={view}
        >
          {(edited) => (
            <DataTable
              headers={['Path', 'Original value', 'Modified value']}
              rows={edited.map(([path, oldValue, newValue]) => [
                <Path path={path} />,
                <Value value={oldValue} />,
                <Value value={newValue} />
              ])}
              empty="No edited paths."
            />
          )}
        </ResultPanel>
      </Tabs.Content>

      <Tabs.Content value="getPathsDiff">
        <ResultPanel
          call={`getPathsDiff(${original}, ${modified}) // removed\ngetPathsDiff(${modified}, ${original}) // added`}
          note="Paths present in the first map and missing from the second. getDiff calls it twice: original − modified gives removed, modified − original gives added."
          outcome={results.getPathsDiff}
          view={view}
        >
          {({ removed, added }) => (
            <Grid templateColumns={{ base: '1fr', lg: 'repeat(2, 1fr)' }} gap={4}>
              <DataTable caption="Only in original (removed)" headers={['Path', 'Value']} rows={pathRows(removed)} empty="No paths." />
              <DataTable caption="Only in modified (added)" headers={['Path', 'Value']} rows={pathRows(added)} empty="No paths." />
            </Grid>
          )}
        </ResultPanel>
      </Tabs.Content>
    </Tabs.Root>
  )
}
