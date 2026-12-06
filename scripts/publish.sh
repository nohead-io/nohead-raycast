#!/bin/sh
# `npm run publish`: sends the Raycast Store the committed extension without
# what only this repository needs (tests, the license, development scripts
# and notes; .gitattributes lists them), as the Store asks.
set -eu
cd "$(dirname "$0")/.."
if [ -n "$(git status --porcelain)" ]; then
  echo "Commit or stash your changes first: the Store gets what's committed." >&2
  exit 1
fi
head=$(git rev-parse --short HEAD)
copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
git archive HEAD | tar -x -C "$copy"
cd "$copy"
node -e '
const fs = require("node:fs")
const p = JSON.parse(fs.readFileSync("package.json", "utf8"))
delete p.scripts.test
delete p.devDependencies.vitest
p.scripts.dev = "ray develop"
p.scripts.publish = "npx @raycast/api@latest publish"
fs.writeFileSync("package.json", JSON.stringify(p, null, 2) + "\n")
'
npm install --package-lock-only --no-audit --no-fund --silent
npm ci --no-audit --no-fund --silent
# Raycast's publish runs only in a git repository.
git init -q
git add -A
git commit -q -m "Store copy of $head"
npx @raycast/api@latest publish
