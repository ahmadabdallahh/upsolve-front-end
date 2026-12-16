#!/usr/bin/env bash
# AI Harness Bootstrap (global skill edition)
# Usage: run from the target project root.

set -euo pipefail

HARNESS_DIR="$(dirname "$(dirname "${BASH_SOURCE[0]}")")"
PROJECT_DIR=$PWD

echo "🚀 Bootstrapping AI Harness in $PROJECT_DIR..."

chmod +x "$HARNESS_DIR"/scripts/*.sh "$HARNESS_DIR"/scripts/lib/*.sh

# Link rules into the caller's project without clobbering a regular file someone edited.
link_rules() {
    local target=$1 link_name=$2
    if [ -e "$PROJECT_DIR/$link_name" ] && [ ! -L "$PROJECT_DIR/$link_name" ]; then
        echo "⚠️ Skipping $link_name: regular file exists; not overwritten."
        return 0
    fi
    ln -sfn "$target" "$PROJECT_DIR/$link_name"
}

echo "🔗 Linking rules..."
link_rules "$HARNESS_DIR/agents/AGENTS.md" CLAUDE.md
link_rules "$HARNESS_DIR/agents/AGENTS.md" .rules
link_rules "$HARNESS_DIR/agents/PROTOCOL.md" .PROTOCOL.md
link_rules "$HARNESS_DIR/agents/AGENTS.md" .claude.md

echo "✅ Environment ready."
