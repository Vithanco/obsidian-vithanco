#!/usr/bin/env bash
# Tag the release commit (HEAD), then attach the build to its GitHub release,
# which is where Obsidian downloads the plugin from. A re-run skips each step already done.
#
#   scripts/publish.sh <version>
set -euo pipefail
V=$1
ASSETS=(main.js manifest.json styles.css)
for f in "${ASSETS[@]}"; do
    [ -f "$f" ] || { echo "Error: $f is missing — 'just build' makes it." >&2; exit 1; }
done
NOTES=$("$(dirname "$0")/changelog.sh" notes "$V")

# --exit-code answers 2 for "no such tag"; anything else means origin was not reached.
REMOTE=0
git ls-remote --exit-code --tags origin "refs/tags/$V" >/dev/null || REMOTE=$?
case $REMOTE in
0) echo "· tag $V is on origin" ;;
2)
    if git rev-parse -q --verify "refs/tags/$V" >/dev/null; then
        if [ "$(git rev-parse "$V^{commit}")" != "$(git rev-parse HEAD)" ]; then
            echo "Error: the local tag $V names another commit than HEAD." >&2
            exit 1
        fi
    else
        git tag -a "$V" -m "$V"
    fi
    git push -q origin "refs/tags/$V" ;;
*)
    echo "Error: could not reach origin to look for tag $V." >&2
    exit 1 ;;
esac

if gh release view "$V" >/dev/null 2>&1; then
    echo "· GitHub release $V exists"
else
    # Publishing it starts the attest workflow, which rebuilds this tag and attests the assets.
    gh release create "$V" --verify-tag --title "$V" --notes-file - "${ASSETS[@]}" <<< "$NOTES"
fi
