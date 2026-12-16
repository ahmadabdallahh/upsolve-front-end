#!/usr/bin/env bash
# Self-tests for scripts/lib/verify-lib.sh. Run by scripts/verify.sh.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd -P)"
source "$REPO_ROOT/scripts/lib/verify-lib.sh"

fail=0

expect_ok() {
    if "$@"; then
        :
    else
        echo "❌ FAIL: expected success: $*"
        fail=1
    fi
}

expect_bad() {
    if "$@"; then
        echo "❌ FAIL: expected failure: $*"
        fail=1
    else
        :
    fi
}

tmpdir=$(mktemp -d "${TMPDIR:-/tmp}/harness-verify-lib.XXXXXX")
trap 'rm -rf "$tmpdir"' EXIT

# 1. Hardcoded secret detection.
cat > "$tmpdir/secret.ts" <<'EOF'
const apiKey = "sk_live_9876543210abcdef";
EOF
expect_bad check_secrets_file "$tmpdir/secret.ts"

cat > "$tmpdir/clean.ts" <<'EOF'
export function sum(a: number, b: number) { return a + b; }
EOF
expect_ok check_secrets_file "$tmpdir/clean.ts"

# 2. Frontend XSS / dynamic execution sink detection.
cat > "$tmpdir/sink.tsx" <<'EOF'
export function Bad({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
EOF
expect_bad check_frontend_security_file "$tmpdir/sink.tsx"
expect_ok check_frontend_security_file "$tmpdir/clean.ts"

# 3. Leftover console.log outside tests vs allowed inside test files.
cat > "$tmpdir/app.ts" <<'EOF'
console.log("debug value");
EOF
expect_bad check_leftover_debug_file "$tmpdir/app.ts"

cat > "$tmpdir/sample.test.ts" <<'EOF'
console.log("test output");
EOF
expect_ok check_leftover_debug_file "$tmpdir/sample.test.ts"

# 4. Combined verify_changed_file gate.
expect_ok verify_changed_file "$tmpdir/clean.ts"
expect_bad verify_changed_file "$tmpdir/secret.ts"
expect_bad verify_changed_file "$tmpdir/sink.tsx"
expect_bad verify_changed_file "$tmpdir/app.ts"

# 5. Suppression markers, a11y basics, and insecure URLs.
cat > "$tmpdir/suppress.ts" <<'EOF'
// @ts-ignore
const value: string = 42;
EOF
expect_bad check_suppression_file "$tmpdir/suppress.ts"
expect_ok check_suppression_file "$tmpdir/clean.ts"

cat > "$tmpdir/a11y.tsx" <<'EOF'
export function Image() {
  return <img src="/logo.png" />;
}
export function Link() {
  return <a href="https://example.com" target="_blank">Open</a>;
}
EOF
expect_bad check_a11y_file "$tmpdir/a11y.tsx"
expect_ok check_a11y_file "$tmpdir/clean.ts"

cat > "$tmpdir/insecure.html" <<'EOF'
<img src="http://example.com/logo.png" alt="logo">
EOF
expect_bad check_insecure_url_file "$tmpdir/insecure.html"
expect_ok check_insecure_url_file "$tmpdir/clean.ts"

expect_bad verify_changed_file "$tmpdir/suppress.ts"
expect_bad verify_changed_file "$tmpdir/a11y.tsx"
expect_bad verify_changed_file "$tmpdir/insecure.html"

if [ "$fail" -ne 0 ]; then
    echo "❌ verify-lib self-tests failed."
    exit 1
fi

echo "✅ All verify-lib self-tests passed."
