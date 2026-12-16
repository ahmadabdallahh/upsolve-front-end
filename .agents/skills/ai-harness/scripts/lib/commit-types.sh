#!/usr/bin/env bash
# Canonical Conventional Commit types. Single source for guard and docs.
# Why: the guard regex and the skill doc must never drift apart.
CONVENTIONAL_TYPES=(feat fix chore docs style refactor perf test)

conventional_type_regex() {
    local IFS='|'
    printf '^(%s)(\\([a-zA-Z0-9._-]+\\))?!?: .+$' "${CONVENTIONAL_TYPES[*]}"
}
