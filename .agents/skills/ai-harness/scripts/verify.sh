#!/usr/bin/env bash
# AI Harness: Unified Verification Script (global skill edition)
# Why: HARNESS_DIR locates bundled libs; PROJECT_DIR is the caller's git repo.
set -euo pipefail

HARNESS_DIR="$(dirname "$(dirname "${BASH_SOURCE[0]}")")"
PROJECT_DIR=$PWD
source "$HARNESS_DIR/scripts/lib/verify-lib.sh"

cd "$PROJECT_DIR"

echo "🔍 Running Unified Verification..."

STAGED_FILES=$(git diff --cached --name-only)
FILES_TO_CHECK=${STAGED_FILES:-$(git diff --name-only)}

if [ -z "$FILES_TO_CHECK" ]; then
    echo "✨ Nothing to verify."
    exit 0
fi

# One pass over changed paths. Deleted paths are skipped: grep and eslint cannot read them.
declare -a CHANGED=() SRC_FILES=() LINT_FILES=()
while IFS= read -r file; do
    [ -n "$file" ] || continue
    CHANGED+=("$file")
    [ -f "$file" ] || continue
    SRC_FILES+=("$file")
    case "$file" in
        *.js|*.jsx|*.ts|*.tsx|*.mjs|*.cjs) LINT_FILES+=("$file") ;;
    esac
done <<< "$FILES_TO_CHECK"

# 1. Debug residue. Scope to JS/TS: `debugger` is a JS keyword, not a shell token.
for file in ${LINT_FILES[@]+"${LINT_FILES[@]}"}; do
    if grep -nE "console\.log|debugger" "$file"; then
        echo "❌ Debug residue found in $file"
        exit 1
    fi
done

# 2. Stack-aware checks, only when relevant sources changed.
if [ -f package.json ] && [ "${#LINT_FILES[@]}" -gt 0 ]; then
    if [ -f tsconfig.json ]; then
        echo "📘 Running typecheck..."
        npx tsc --noEmit
    fi
    if grep -q "eslint" package.json; then
        echo "⬢ Linting changed JS/TS files..."
        npx eslint --fix "${LINT_FILES[@]}"
    fi
fi

# 3. File-level checks: security, accessibility, and hygiene.
echo "🧪 Checking changed files..."
for file in ${SRC_FILES[@]+"${SRC_FILES[@]}"}; do
    verify_changed_file "$file"
done

# 4. Self-test when verification code or its tests change.
need_selftest=0
for file in ${CHANGED[@]+"${CHANGED[@]}"}; do
    case "$file" in
        scripts/verify.sh|scripts/lib/*|tests/*) need_selftest=1 ;;
    esac
done
if [ "$need_selftest" -eq 1 ] && [ -f "$HARNESS_DIR/tests/verify-lib_test.sh" ]; then
    echo "🧪 Running verification self-tests..."
    bash "$HARNESS_DIR/tests/verify-lib_test.sh"
fi

echo "✅ Verification passed."
