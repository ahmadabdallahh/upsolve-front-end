#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"
AB=agent-browser
fail=0
check() { if [ "$1" = ok ]; then echo "PASS: $2"; else echo "FAIL: $2"; fail=1; fi; }
ev() { "$AB" eval "$1" 2>/dev/null | tr -d '"'; }

"$AB" set viewport 1440 900 >/dev/null
"$AB" open "file://$ROOT/design-system/direction-07.html" >/dev/null
"$AB" wait 1200 >/dev/null
"$AB" eval "localStorage.clear()" >/dev/null
"$AB" reload >/dev/null
"$AB" wait 1200 >/dev/null

# 1. theme toggle
"$AB" eval "document.getElementById('theme-toggle').click()" >/dev/null
t=$(ev "document.documentElement.getAttribute('data-theme')")
[ "$t" = light ] && check ok "theme toggle -> light" || check bad "theme toggle -> light (got $t)"
"$AB" eval "document.getElementById('theme-toggle').click()" >/dev/null
t=$(ev "document.documentElement.getAttribute('data-theme')")
[ "$t" = null ] && check ok "theme toggle -> dark" || check bad "theme toggle -> dark (got $t)"

# 2. auth open + tab switch + escape
"$AB" eval "document.querySelector('[data-auth-open=login]').click()" >/dev/null
"$AB" wait 400 >/dev/null
h=$(ev "document.getElementById('auth').hidden")
[ "$h" = false ] && check ok "login dialog opens" || check bad "login dialog opens"
"$AB" eval "document.querySelector('#tab-signup').click()" >/dev/null
"$AB" wait 300 >/dev/null
s=$(ev "document.getElementById('panel-signup').hidden")
[ "$s" = false ] && check ok "tab -> signup" || check bad "tab -> signup"
"$AB" press Escape >/dev/null
"$AB" wait 400 >/dev/null
h=$(ev "document.getElementById('auth').hidden")
[ "$h" = true ] && check ok "escape closes dialog" || check bad "escape closes dialog"

# 3. signup validation blocks empty submit
"$AB" eval "document.querySelector('[data-auth-open=signup]').click()" >/dev/null
"$AB" wait 400 >/dev/null
"$AB" eval "document.getElementById('signup-form').requestSubmit()" >/dev/null
"$AB" wait 300 >/dev/null
n=$(ev "document.querySelectorAll('#signup-form [aria-invalid=true]').length")
[ "$n" -ge 4 ] && check ok "signup validation ($n invalid fields)" || check bad "signup validation (got $n)"
"$AB" press Escape >/dev/null
"$AB" wait 300 >/dev/null

# 4. signup flow end-to-end
"$AB" eval "document.querySelector('[data-auth-open=signup]').click()" >/dev/null
"$AB" wait 400 >/dev/null
"$AB" fill "#signup-username" "qa_check" >/dev/null
"$AB" fill "#signup-email" "qa-check@example.com" >/dev/null
"$AB" fill "#signup-password" "password1234" >/dev/null
"$AB" fill "#signup-confirm" "password1234" >/dev/null
"$AB" eval "document.getElementById('signup-form').requestSubmit()" >/dev/null
"$AB" wait 800 >/dev/null
nav=$(ev "document.getElementById('nav-signin').textContent")
[ "$nav" = "Sign out" ] && check ok "signup -> nav shows Sign out" || check bad "signup -> nav (got $nav)"
"$AB" eval "document.getElementById('nav-signin').click()" >/dev/null
"$AB" wait 300 >/dev/null
nav=$(ev "document.getElementById('nav-signin').textContent")
[ "$nav" = "Sign In" ] && check ok "logout -> nav shows Sign In" || check bad "logout (got $nav)"

# 5. mobile menu
"$AB" set viewport 390 844 >/dev/null
"$AB" reload >/dev/null
"$AB" wait 1000 >/dev/null
"$AB" eval "document.getElementById('menu-btn').click()" >/dev/null
"$AB" wait 400 >/dev/null
m=$(ev "document.getElementById('mobile-menu').classList.contains('is-open')")
[ "$m" = true ] && check ok "mobile menu opens" || check bad "mobile menu opens"
"$AB" eval "document.getElementById('menu-btn').click()" >/dev/null
"$AB" wait 300 >/dev/null
m=$(ev "document.getElementById('mobile-menu').classList.contains('is-open')")
[ "$m" = false ] && check ok "mobile menu closes" || check bad "mobile menu closes"

# 6. no horizontal overflow at 390
o=$(ev "document.documentElement.scrollWidth - document.documentElement.clientWidth")
[ "$o" -le 1 ] && check ok "no h-overflow at 390 ($o)" || check bad "h-overflow at 390: ${o}px"

"$AB" eval "localStorage.clear()" >/dev/null 2>&1 || true
"$AB" close >/dev/null 2>&1 || true
exit $fail
