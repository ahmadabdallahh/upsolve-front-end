#!/usr/bin/env bash
# Backward-compatible alias for safe-commit.sh (global skill edition).
# Why: older docs and agents still call this path; keep one gate implementation.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
# Adjust parent levels if this alias sits deeper than two levels below repo root.
HARNESS_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd -P)"
TARGET_SCRIPT="$HARNESS_DIR/scripts/safe-commit.sh"

if [[ ! -x "$TARGET_SCRIPT" ]]; then
  echo "Error: target script not executable at $TARGET_SCRIPT" >&2
  exit 1
fi

exec "$TARGET_SCRIPT" "$@"
