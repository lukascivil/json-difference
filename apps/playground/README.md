# Playground

Interactive test page for [`json-difference`](../../libs/json-difference). Paste two JSON documents and see the result of every public function of the library, in real time, in your browser.

🔗 **Live:** <https://lukascivil.github.io/json-difference/>

## Features

- One tab per function, each with the exact call that produced it and the time it took: `getDiff`, `getJsonPatch`, `getStructPaths`, `getEditedPaths` and `getPathsDiff`
- Table view (colored by added / removed / edited, or by JSON Patch operation) and raw JSON view with copy
- Path format switch: slash (`a/b/0[]`) or lodash (`a.b[0]`)
- Examples that show the edge cases: arrays compared by index, an array root, type changes, keys with `/`, `~`, `[]` or `""`, and a root that changes type
- Swap, format and clear both editors
- Share link: both documents and the options are stored in the URL hash, which browsers never send to a server
- Parse errors are shown per editor, and an error thrown by a function (for example a stack overflow on a very deep document) is shown in its tab instead of breaking the page

## Library version

The playground uses the library source from this repository (`libs/json-difference/src`), not the npm release: `tsconfig.json` maps `json-difference` to it, and Vite resolves imports through those paths. The page shows the version from `libs/json-difference/package.json`. The live site is rebuilt on each release, so it always matches the published version.

## Stack

- [React 19](https://react.dev)
- [Chakra UI v3](https://chakra-ui.com)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) (via `react-monaco-editor`) for the editors and the JSON view
- [Vite](https://vitejs.dev) build

## Structure

| Path | Contents |
|---|---|
| `src/App.tsx` | Page layout, editors, toolbar and state |
| `src/components/` | `Results` (one tab per function), `ResultPanel`, `DataTable`, `JsonEditor` |
| `src/lib/run.ts` | Parses the editors and runs every library function, with timing and error capture |
| `src/lib/share.ts` | Encodes and decodes the share link hash |
| `src/lib/examples.ts` | Example documents |

## Running locally

From the repository root:

```sh
yarn install
yarn nx serve playground
```

The app starts on `http://localhost:3000/json-difference/`.

## Other targets

```sh
yarn nx test playground        # Jest specs for src/lib
yarn nx build playground       # production build (outputs to apps/playground/dist)
yarn nx preview playground     # preview the production build
yarn nx lint playground        # lint
yarn nx type-check playground  # type-check
```

## Deployment

Deployed to GitHub Pages on each release by the [release workflow](../../.github/workflows/release-and-publish.yml).
