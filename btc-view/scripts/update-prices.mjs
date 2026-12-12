#!/usr/bin/env node
// Downloads BTCBRL and BTCUSDT candles from Binance's public market-data API and
// rewrites the two static price files the site serves:
//
//   web/data/btc-hourly.json  hourly VWAP, used to price each transaction
//   web/data/btc-daily.json   daily VWAP (fallback for hours with no trades) and daily close (charts)
//
// The browser never calls Binance: everyone downloads the same files, so not even
// our server learns which dates a user cares about.
//
// Format (both files): one series per currency, starting at `start` (ms, UTC) with a
// fixed `step`. Values are integers (BRL in reais, USD in cents), delta-encoded: the
// first value is absolute and each next one is the difference from the previous value.
// That keeps the numbers short, so the file compresses well. A missing value
// (an hour or day with no trades) is `null` and does not move the running total.
//
// Usage: node scripts/update-prices.mjs

import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const HOUR = 3_600_000;
const DAY = 86_400_000;
const API_BASES = ["https://api.binance.com", "https://data-api.binance.vision"];
// Currency → Binance pair and how many decimal places the integers keep.
const PAIRS = {
  BRL: { symbol: "BTCBRL", decimals: 0 },
  USD: { symbol: "BTCUSDT", decimals: 2 },
};
const OUT_DIR = new URL("../web/data/", import.meta.url);
const GZIP_BUDGET = 500 * 1024;

async function api(path, params) {
  const query = new URLSearchParams(params).toString();
  let lastErr;
  for (const base of API_BASES) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(`${base}${path}?${query}`, { headers: { "User-Agent": "btc-view-price-script" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
  }
  throw new Error(`Binance API failed for ${path} ${query}: ${lastErr}`);
}

/** All klines for a symbol and interval, from the first one Binance has. */
async function allKlines(symbol, interval, step) {
  const out = [];
  let cursor = 0;
  for (;;) {
    const batch = await api("/api/v3/klines", { symbol, interval, startTime: cursor, limit: 1000 });
    out.push(...batch);
    process.stderr.write(`\r  ${symbol} ${interval}: ${out.length} candles`);
    if (batch.length < 1000) break;
    cursor = batch[batch.length - 1][0] + step;
  }
  process.stderr.write("\n");
  return out;
}

// kline: [openTime, open, high, low, close, baseVolume, closeTime, quoteVolume, ...]
const vwapOf = (k) => (Number(k[5]) > 0 ? Number(k[7]) / Number(k[5]) : null);

/** Turn klines into a dense, delta-encoded integer series with nulls for gaps. */
function encode(klines, step, decimals, pick) {
  const scale = 10 ** decimals;
  const start = klines[0][0];
  const end = klines[klines.length - 1][0];
  const values = new Array(Math.round((end - start) / step) + 1).fill(null);
  for (const k of klines) {
    const v = pick(k);
    if (v != null) values[Math.round((k[0] - start) / step)] = Math.round(v * scale);
  }
  let prev = 0;
  const deltas = values.map((v) => {
    if (v == null) return null;
    const d = v - prev;
    prev = v;
    return d;
  });
  return { start, step, decimals, values: deltas };
}

const json = (obj) => JSON.stringify(obj).replace(/],"/g, '],\n"');

async function main() {
  const hourly = { generatedAt: new Date().toISOString(), series: {} };
  const daily = { generatedAt: hourly.generatedAt, series: {}, last: {} };

  for (const [cur, { symbol, decimals }] of Object.entries(PAIRS)) {
    const h = await allKlines(symbol, "1h", HOUR);
    const d = await allKlines(symbol, "1d", DAY);
    hourly.series[cur] = encode(h, HOUR, decimals, vwapOf);
    daily.series[cur] = {
      vwap: encode(d, DAY, decimals, vwapOf),
      close: encode(d, DAY, decimals, (k) => Number(k[4])),
    };
    // "Today's" price: close of the latest hourly candle, timestamped at its close
    // (or now, if the candle is still open).
    const lastK = h[h.length - 1];
    daily.last[cur] = { price: lastK[4], ts: Math.min(lastK[6] + 1, Date.now()) };
  }

  const files = { "btc-hourly.json": json(hourly), "btc-daily.json": json(daily) };
  for (const [name, body] of Object.entries(files)) {
    writeFileSync(new URL(name, OUT_DIR), body + "\n");
    const gz = gzipSync(body, { level: 9 }).length;
    console.log(`${name}: ${(body.length / 1024).toFixed(0)} KB, ${(gz / 1024).toFixed(0)} KB gzip`);
    if (name === "btc-hourly.json" && gz > GZIP_BUDGET) {
      console.error(`btc-hourly.json is over the ${GZIP_BUDGET / 1024} KB gzip budget. Switch to daily VWAP or shrink the format.`);
      process.exitCode = 1;
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
