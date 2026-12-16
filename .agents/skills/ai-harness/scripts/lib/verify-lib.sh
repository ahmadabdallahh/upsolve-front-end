#!/usr/bin/env bash
# AI Harness: reusable verification helpers for changed frontend files.
# Why: one library keeps security, accessibility, and hygiene checks fast and consistent.

# Detect common hardcoded secrets or tokens in a changed file.
check_secrets_file() {
    local file=$1 status=0
    if [[ ! -f "$file" ]]; then
        return 0
    fi

    if grep -niE '(api[_-]?key|secret|token|password|private[_-]?key)[[:space:]]*[:=][[:space:]]*["'\''][A-Za-z0-9_\-\/+=]{12,}["'\'']' "$file" >/dev/null 2>&1; then
        echo "⚠️ Potential hardcoded secret in $file"
        status=1
    fi
    return $status
}

# Detect risky frontend sinks (XSS / dynamic code execution).
check_frontend_security_file() {
    local file=$1 status=0
    if [[ ! -f "$file" ]]; then
        return 0
    fi

    # Why: split literals so this source file does not flag itself during verification.
    if grep -nE '(dangerouslySetInner''HTML|innerHTML[[:space:]]*=|document\.write[[:space:]]*\(|eval[[:space:]]*\(|new Function[[:space:]]*\()' "$file" >/dev/null 2>&1; then
        echo "⚠️ Potential XSS or dynamic execution sink in $file"
        status=1
    fi
    return $status
}

# Detect leftover debug code outside test files.
check_leftover_debug_file() {
    local file=$1 status=0
    if [[ ! -f "$file" ]]; then
        return 0
    fi

    case "$file" in
        *.test.*|*.spec.*|*/test/*|*/tests/*) return 0 ;;
    esac

    if grep -nE '\b(console\.log[[:space:]]*\(|debugger([[:space:]]*;|$))' "$file" >/dev/null 2>&1; then
        echo "⚠️ Leftover debug code in $file"
        status=1
    fi
    return $status
}

# Detect markers that silence linters or type checks.
# Why: a suppressed error is a hidden defect, not a clean build.
check_suppression_file() {
    local file=$1 status=0
    if [[ ! -f "$file" ]]; then
        return 0
    fi

    if grep -nE '@ts-(ignore|expect-error|nocheck)|eslint''-disable' "$file" >/dev/null 2>&1; then
        echo "⚠️ Check suppression marker in $file"
        status=1
    fi
    return $status
}

# Detect basic accessibility gaps in frontend markup.
# Heuristic: one element per line; multi-line JSX can report a false positive.
check_a11y_file() {
    local file=$1 line status=0
    if [[ ! -f "$file" ]]; then
        return 0
    fi

    while IFS= read -r line || [ -n "$line" ]; do
        if [[ $line == *"<img"* && $line != *"alt="* ]]; then
            echo "⚠️ Image without alt in $file"
            status=1
        fi
        if [[ $line == *"_blank"* && $line != *"rel="* ]]; then
            echo "⚠️ External link without rel=noopener in $file"
            status=1
        fi
    done < "$file"
    return $status
}

# Detect insecure http:// URLs in src or href attributes.
check_insecure_url_file() {
    local file=$1 status=0
    if [[ ! -f "$file" ]]; then
        return 0
    fi

    if grep -nE '(src|href)[[:space:]]*=[[:space:]]*["'\'']http://' "$file" >/dev/null 2>&1; then
        echo "⚠️ Insecure http:// URL in $file"
        status=1
    fi
    return $status
}

# Run all file-level checks on a single changed file.
verify_changed_file() {
    local file=$1 status=0
    # Test fixtures and docs contain intentionally bad example strings.
    case "$file" in
        *.md|*.txt|*.rst|*.test.*|*.spec.*|test/*|tests/*|*/test/*|*/tests/*) return 0 ;;
    esac
    case "$file" in
        *.tsx|*.jsx|*.html) check_a11y_file "$file" || status=1 ;;
    esac
    check_secrets_file "$file" || status=1
    check_frontend_security_file "$file" || status=1
    check_leftover_debug_file "$file" || status=1
    check_suppression_file "$file" || status=1
    check_insecure_url_file "$file" || status=1
    return $status
}
