# btc-view: technical notes

Static site, no build step and no npm dependencies. The browser loads the ES modules in `web/js/` directly, and the tests import the same files in Node.

## Run

```bash
npm start      # serves web/ on http://localhost:8080
npm test       # node --test tests/*.test.mjs
npm run prices # downloads Binance candles and rewrites web/data/*.json
```

Docker (same nginx config and CSP as production):

```bash
docker build -t btc-view . && docker run --rm -p 8080:8080 btc-view
```

## Layout

```
web/
  index.html, ver.html     landing page and the app
  css/site.css             all styles (light and dark)
  fonts/                   self-hosted Archivo, variable width and weight (OFL)
  data/btc-hourly.json     hourly VWAP, BRL and USD (generated)
  data/btc-daily.json      daily VWAP and close, plus the latest price (generated)
  exemplo/                 synthetic CSV for "Testar com um exemplo"
  js/app.js                UI
  js/core/csv.js           RFC 4180 reader
  js/core/decimal.js       big.js setup and pt-BR formatting
  js/core/import.js        exchange detection, per-file override, merge and dedup
  js/core/binance.js       Binance CSV → normalized transactions
  js/core/bipa.js          Bipa statement CSV → normalized transactions
  js/core/errors.js        ImportError (messages shown to the user)
  js/core/prices.js        price files → priceAt(ts, currency), coverage rules
  js/core/portfolio.js     average cost, realized/unrealized P/L, cycles (pure)
  js/core/charts.js        hand-made SVG charts
  js/core/explain.js       every explanation text (popovers and the method section)
scripts/update-prices.mjs  price file generator
tests/core.test.mjs        unit tests
```

## Prices

`scripts/update-prices.mjs` downloads every 1h and 1d kline of `BTCBRL` and `BTCUSDT` from `api.binance.com` (falling back to `data-api.binance.vision`). For each candle, VWAP = quote volume / base volume.

File format: per currency, a series with `start` (ms UTC), `step` (ms), `decimals` (BRL 0, USD 2) and `values`, an array of integers delta-encoded (first value absolute, then differences; `null` = no trades, which doesn't move the running total). Delta encoding keeps the hourly file at about 300 KB gzip; the budget is 500 KB and the script fails above it.

Lookup order in `priceAt`: the hour's VWAP → the UTC day's VWAP → the latest price if the transaction is newer than the file → `null` before the pair existed (BRL 13/10/2020, USD 17/08/2017).

Compared with 1-minute candle closes, the hourly VWAP differs by about 0.2% on average.

## Data model

```js
{ id, ts, localTime, utcOffset, kind: "buy" | "sell" | "deposit" | "withdraw" | "fee" | "unknown", btc: Big, rawOp, account, source: "binance" | "bipa", fiat?: { BRL: Big } }
```

`detectExchange` picks the parser from the header row; `parseFiles(files, { exchanges })` takes a file name → exchange map for user overrides, and files from different exchanges can be mixed. Rows from overlapping files are deduplicated by exchange + time + operation + amount + account, keeping the highest count seen in any single file (so two identical buys in one file both count).

Binance: `ID do Usuário` and `Observação` are never read.

Bipa: dates are `dd/mm/aaaa hh:mm:ss` in Brasília time (UTC−3, can be changed in the panel). `COMPRA` → buy with `fiat.BRL` = "Valor da operacao" (BRL fee included); `VENDA` → sell with `fiat.BRL` = "Valor liquido da operacao". Other types are classified by direction and origin/destination (`ENVIO`/`SAQUE` or an external destination → withdraw; `DEPOSITO`/`RECEB` or an external origin → deposit); anything else is listed as unrecognized. When a withdrawal's fee is in BTC, "Qtd de ativo" includes it, so the row is split into a `withdraw` of the net amount and a `fee`. A `fee` removes BTC from the holding without touching the cost. The format was inferred from a real export; there is no public spec.

When a transaction has `fiat[currency]`, the portfolio uses it as the value (price = value / BTC, `priceSource: "file"`); otherwise BTC × the hourly VWAP.

`computePortfolio(transactions, book, currency, { returnedDeposits })` returns holding, wallet, exchange, exchanges (Map source → BTC), avgCost, invested, contributed, realized, unrealized, total, valueNow, per-row prices, steps, sales (previous cycles) and the current cycle (`left` + `after` = `total`). All money and BTC math uses big.js with half-even rounding.

## Privacy and security

- No request carries user data. CSP: `default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'`, no inline scripts or styles.
- Text from the file is inserted with `textContent` only.
- No storage: deposit markings and everything else live in memory.
- `.gitignore` excludes `*.csv` except the synthetic ones.

## Deploy

`.github/workflows/site.yml` runs the tests on every push and deploys `main` to Quave ONE (repository variable `QUAVEONE_ENV` with the environment name, secret `QUAVEONE_ENV_TOKEN`). `.github/workflows/prices.yml` runs daily: regenerates the price files, runs the tests, commits and deploys.
