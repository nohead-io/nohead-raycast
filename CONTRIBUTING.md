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

Changes made there by others, such as the changelog's date and optimised images after a merge, come back with `npx @raycast/api@latest pull-contributions`, as a merge the next `npm run publish` waits for. Their `package.json` has no tests, so keep ours and our lockfile: `git checkout HEAD -- package.json package-lock.json`, unless they changed something else in them.
