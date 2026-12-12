#!/usr/bin/env bash
# Builds the image, starts it and checks every path answers with its own tool's CSP.
# Usage: scripts/smoke.sh   (needs Docker)
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=invistaempaz-smoke
PORT=${PORT:-18080}
docker build -q -t "$IMAGE" . >/dev/null
CID=$(docker run -d --rm -p "$PORT:8080" "$IMAGE")
trap 'docker stop "$CID" >/dev/null' EXIT
for _ in $(seq 1 30); do curl -fs "http://localhost:$PORT/healthz" >/dev/null && break; sleep 0.3; done

fail=0
# expect <path> <status> <text the CSP must contain, or "-">
expect() {
  local path=$1 status=$2 csp=$3 headers code
  headers=$(curl -s -o /dev/null -D - "http://localhost:$PORT$path")
  code=$(printf '%s' "$headers" | head -1 | awk '{print $2}')
  if [ "$code" != "$status" ]; then echo "FAIL $path: status $code, expected $status"; fail=1; return; fi
  if [ "$csp" != "-" ] && ! printf '%s' "$headers" | grep -i '^content-security-policy:' | grep -qF -- "$csp"; then
    echo "FAIL $path: CSP does not contain \"$csp\""; fail=1; return
  fi
  echo "ok   $path ($code)"
}

expect /                                   200 "default-src 'none'; style-src 'self'"
expect /favicon.svg                        200 "default-src 'none'; style-src 'self'"
expect /favicon.ico                        200 -
expect /og.png                             200 -
expect /apple-touch-icon.png               200 -
expect /ibkr-ir                            301 -
expect /ibkr-ir/                           200 "https://olinda.bcb.gov.br"
expect /ibkr-ir/gerar.html                 200 "https://olinda.bcb.gov.br"
expect /ibkr-ir/js/app.js                  200 "default-src 'self'"
expect /ibkr-ir/exemplo/extrato-exemplo.csv 200 "https://olinda.bcb.gov.br"
expect /btc-view                           301 -
expect /btc-view/                          200 "connect-src 'self'; object-src 'none'"
expect /btc-view/ver.html                  200 "connect-src 'self'; object-src 'none'"
expect /btc-view/data/btc-daily.json       200 -
expect /btc-view/exemplo/binance-exemplo.csv 200 "connect-src 'self'"
expect /comprar-ou-alugar                  301 -
expect /comprar-ou-alugar/                 200 "https://fonts.googleapis.com"
expect /comprar-ou-alugar/favicon.svg      200 -
expect /estudos                            301 -
expect /estudos/                           301 -
expect /estudos/etica                      301 -
expect /estudos/etica/                     200 "default-src 'none'; style-src 'self'"
expect /estudos/brasil-exterior            301 -
expect /estudos/brasil-exterior/           200 "default-src 'none'; style-src 'self'"
expect /estudos/css/estudos.css            200 -
expect /estudos/img/indices-tir.svg        200 "default-src 'none'"
expect /estudos/_dados/indices.json        404 -
expect /pdfs                               301 -
expect /pdfs/ranking-asia.pdf              200 -
expect /pdfs/img/ranking-asia.jpg          200 -
expect /pdfs/nao-existe.pdf                404 -
expect /nao-existe                         404 -

# The redirect must be relative, so it works behind the proxy.
loc=$(curl -s -o /dev/null -D - "http://localhost:$PORT/btc-view" | grep -i '^location:' | tr -d '\r' | awk '{print $2}')
[ "$loc" = "/btc-view/" ] && echo "ok   /btc-view redirects to $loc" || { echo "FAIL /btc-view redirects to '$loc'"; fail=1; }

loc=$(curl -s -o /dev/null -D - "http://localhost:$PORT/estudos" | grep -i '^location:' | tr -d '\r' | awk '{print $2}')
[ "$loc" = "/#estudos" ] && echo "ok   /estudos redirects to $loc" || { echo "FAIL /estudos redirects to '$loc'"; fail=1; }

exit $fail
