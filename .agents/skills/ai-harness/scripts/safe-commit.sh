#!/usr/bin/env bash
# AI Harness: Safe Atomic Commit (global skill edition)
# Usage: ./safe-commit.sh "feat(ui): message" "Architectural reason here"
set -euo pipefail

HARNESS_DIR="$(dirname "$(dirname "${BASH_SOURCE[0]}")")"
PROJECT_DIR=$PWD
cd "$PROJECT_DIR"
source "$HARNESS_DIR/scripts/lib/commit-types.sh"

SUMMARY=${1:-}
BODY=${2:-}

if [ -z "$SUMMARY" ]; then
    echo "❌ Summary required: safe-commit.sh \"type(scope): description\""
    exit 1
fi

if ! "$HARNESS_DIR/scripts/verify.sh"; then
    echo "❌ Verification failed. Fix before committing."
    exit 1
fi

if [[ ! "$SUMMARY" =~ $(conventional_type_regex) ]]; then
    echo "❌ Summary must follow Conventional Commits format."
    exit 1
fi

# Prompt only for humans. Why: agents run without a TTY and must not block on EOF.
if [ -t 0 ]; then
    read -r -p "🧐 Final check: Has @grilling audit passed? (y/n) " answer
    if [ "$answer" != "y" ]; then
        echo "❌ Commit aborted."
        exit 1
    fi
fi

if [ -n "$BODY" ]; then
    git commit -m "$SUMMARY" -m "$BODY"
else
    git commit -m "$SUMMARY"
fi

echo "💾 Atomic commit successful."
