# The plugin releases on its own, like the engine it depends on:
#   just release [patch|minor|major|X.Y.Z]   the version on main, pushed for CI to check
#   just publish                             once CI has passed: tag and GitHub release, which Obsidian reads

default:
    @just --list

# Install, test, lint, typecheck and build main.js.
build:
    npm ci --no-audit --no-fund
    just test
    npm run lint
    npm run typecheck
    npm run build

test:
    npm test
    ./scripts/publish.test.sh

# Put the next version on main and push it, so CI checks the release commit. BUMP: patch|minor|major or X.Y.Z.
release bump='patch': _on-origin-main
    #!/usr/bin/env bash
    set -euo pipefail
    npm version --no-git-tag-version "{{bump}}" >/dev/null
    V=$(node -p "require('./package.json').version")
    node scripts/set-version.mjs "$V"
    git commit -q -m "chore: release $V" manifest.json versions.json package.json package-lock.json
    git push -q origin main
    echo "✓ main carries $V. Next, once CI has passed on it:  just publish"

# Build the release on main and ship it. Each step is skipped once done, so a failed run is simply run again.
publish: _on-origin-main build
    ./scripts/publish.sh "$(node -p "require('./manifest.json').version")"

_on-origin-main:
    #!/usr/bin/env bash
    set -euo pipefail
    git fetch -q origin
    if [ "$(git branch --show-current)" != main ] || [ -n "$(git status --porcelain)" ] \
        || [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
        echo "Error: release from a clean main at origin/main — 'git switch main && git pull' first." >&2
        exit 1
    fi
