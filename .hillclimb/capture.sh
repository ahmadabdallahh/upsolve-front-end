#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
ROOT="$PWD"
FILE="file://$ROOT/design-system/direction-07.html"
OUT="$ROOT/.hillclimb/captures"
AB=agent-browser

unpin() {
  # full-page shots include the pin-spacer as blank space; revert pin for capture
  "$AB" eval "window.ScrollTrigger && ScrollTrigger.getAll().filter(function(t){return t.vars.pin}).forEach(function(t){t.kill(true)})" >/dev/null 2>&1 || true
  "$AB" wait 400 >/dev/null
}

shot() {
  if [ "$2" = full ]; then unpin; "$AB" screenshot --full "$OUT/$1.png" >/dev/null
  else "$AB" screenshot "$OUT/$1.png" >/dev/null; fi
  echo "captured $1"
}

# walk the page so every scrollTrigger (count-up, bars, rings) fires
walk() {
  "$AB" eval "window.scrollTo(0,0)" >/dev/null
  for y in 400 900 1500 2200 3000 3800 4600 5400 6200 7000; do
    "$AB" eval "window.scrollTo(0,$y)" >/dev/null
    "$AB" wait 120 >/dev/null
  done
  "$AB" eval "window.scrollTo(0,0)" >/dev/null
  "$AB" wait 600 >/dev/null
}

"$AB" set viewport 1440 900 >/dev/null
"$AB" open "$FILE" >/dev/null
"$AB" wait 1500 >/dev/null

"$AB" eval "localStorage.clear()" >/dev/null
"$AB" reload >/dev/null
"$AB" wait 1500 >/dev/null
walk
shot d07-dark-1440 full

"$AB" eval "localStorage.setItem('theme','light')" >/dev/null
"$AB" reload >/dev/null
"$AB" wait 1500 >/dev/null
walk
shot d07-light-1440 full

"$AB" eval "localStorage.setItem('theme','dark')" >/dev/null
"$AB" reload >/dev/null
"$AB" wait 1500 >/dev/null
"$AB" eval "document.querySelector('[data-auth-open=login]').click()" >/dev/null
"$AB" wait 800 >/dev/null
shot d07-login-dark-1440

"$AB" set viewport 390 844 >/dev/null
"$AB" eval "localStorage.setItem('theme','dark')" >/dev/null
"$AB" reload >/dev/null
"$AB" wait 1500 >/dev/null
walk
shot d07-dark-390 full

"$AB" eval "localStorage.setItem('theme','light')" >/dev/null
"$AB" reload >/dev/null
"$AB" wait 1500 >/dev/null
walk
shot d07-light-390 full

"$AB" eval "document.querySelector('[data-auth-open=signup]').click()" >/dev/null
"$AB" wait 800 >/dev/null
shot d07-signup-light-390

"$AB" close >/dev/null 2>&1 || true
