#!/usr/bin/env bash
# Trace one live publish from the commit to a page a reader can open.
#
#   tools/trace-publish.sh <owner/repo> <site-url> <story-page-path> "<expected headline>"
#   tools/trace-publish.sh ariel-378/First-Edition https://example.org/paper/ stories/new-gym.html "New gym opens Monday"
#
# Run it a few minutes after uploading published-content.js. Needs the GitHub
# CLI (gh), signed in. It changes nothing; it only reads. Save the output: it is
# the record that one publish reached readers without a second push.
set -euo pipefail
REPO="$1"; SITE="${2%/}/"; PAGE="$3"; WANT="$4"
echo "Trace recorded $(date -u +%Y-%m-%dT%H:%M:%SZ) for $REPO"
echo
echo "1. The last five commits on main (the publish, then the generated pages):"
gh api "repos/$REPO/commits?per_page=5" --jq '.[] | "   \(.sha[0:7])  \(.commit.author.date)  \(.commit.author.name): \(.commit.message | split("\n")[0])"'
echo
echo "2. Workflow runs since the publish (name, what started it, commit, result):"
gh api "repos/$REPO/actions/runs?per_page=12" --jq '.workflow_runs[] | "   \(.created_at)  \(.name)  [\(.event)]  \(.head_sha[0:7])  \(.conclusion // .status)"'
echo
echo "   Expect: Story pages [push] success, then a commit by github-actions[bot],"
echo "   then Deploy site [workflow_dispatch] success on that bot commit."
echo
echo "3. What a reader's browser is served, without running scripts:"
HTML="$(curl -fsSL "$SITE$PAGE" || true)"
if [ -z "$HTML" ]; then echo "   FAIL: $SITE$PAGE did not load"; exit 1; fi
GOT="$(printf '%s' "$HTML" | sed -n 's/.*<meta property="og:title" content="\([^"]*\)".*/\1/p' | head -1)"
echo "   og:title = $GOT"
if [ "$GOT" = "$WANT" ]; then echo "   PASS: the story page is live with the expected headline"; else echo "   FAIL: expected \"$WANT\""; exit 1; fi
