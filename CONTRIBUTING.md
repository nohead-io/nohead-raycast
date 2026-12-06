# Contributing

## Development

```bash
npm install
npm run dev        # loads the extension into Raycast, reloading on changes
npm test           # unit tests (Vitest)
npm run lint && npm run typecheck && npm run build
```

To try it against a local Nohead, start it with the local API's URL, `NOHEAD_API_URL=http://localhost:3000 npm run dev`; its web app is expected on port 5173, and its sign-in is kept apart from Nohead's. Only development builds read it.

## Releasing

`npm run publish` opens or updates the extension's pull request in [raycast/extensions](https://github.com/raycast/extensions). It sends what's committed, without what only this repository needs: tests, the license, development scripts and these notes (`.gitattributes` lists them), as the Store asks.

Changes made there by others come back with `npx @raycast/api@latest pull-contributions`. Their copy has no tests, so keep only their changes: put back `package.json`'s `test` script and `vitest`, and the lockfile, if it takes them out.
