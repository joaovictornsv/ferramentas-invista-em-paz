// Static price files (web/data/*.json, built by scripts/update-prices.mjs) → price lookups.
//
// Each transaction is priced at the volume-weighted average price (VWAP) of its UTC hour on
// Binance. Hours with no trades fall back to that UTC day's VWAP. Transactions newer than the
// file use the latest price in it.

import { Big } from "./decimal.js";

const HOUR = 3_600_000;
const DAY = 86_400_000;

/** Delta-encoded integer series → { start, step, scale, values: (number|null)[] } with absolute integers. */
export function decodeSeries({ start, step, decimals, values }) {
  let acc = 0;
  const abs = values.map((d) => {
    if (d == null) return null;
    acc += d;
    return acc;
  });
  return { start, step, decimals, values: abs };
}

function valueAt(series, ts) {
  const i = Math.floor((ts - series.start) / series.step);
  if (i < 0 || i >= series.values.length) return undefined; // outside the file
  return series.values[i]; // null when nothing traded
}

const toBig = (int, decimals) => new Big(int).div(10 ** decimals);

/**
 * @param {object} hourlyJson contents of btc-hourly.json
 * @param {object} dailyJson contents of btc-daily.json
 */
export function createPriceBook(hourlyJson, dailyJson) {
  const hourly = {};
  const dailyVwap = {};
  const dailyClose = {};
  const last = {};
  for (const cur of Object.keys(hourlyJson.series)) {
    hourly[cur] = decodeSeries(hourlyJson.series[cur]);
    dailyVwap[cur] = decodeSeries(dailyJson.series[cur].vwap);
    dailyClose[cur] = decodeSeries(dailyJson.series[cur].close);
    last[cur] = { price: new Big(dailyJson.last[cur].price), ts: dailyJson.last[cur].ts };
  }

  /** First moment with any price for the currency (start of its first daily candle). */
  const firstTs = (cur) => dailyVwap[cur].start;

  /**
   * Price of 1 BTC at a moment.
   * @returns {{ price: Big, source: "hour"|"day"|"last" } | null} null when the date is before the series
   */
  function priceAt(ts, cur) {
    const h = hourly[cur];
    if (!h) return null;
    const hv = valueAt(h, ts);
    if (hv != null) return { price: toBig(hv, h.decimals), source: "hour" };
    const d = dailyVwap[cur];
    const dv = valueAt(d, ts);
    if (dv != null) return { price: toBig(dv, d.decimals), source: "day" };
    if (ts < d.start) return null; // before Binance listed the pair
    if (ts >= h.start + h.values.length * HOUR) return { price: last[cur].price, source: "last" };
    // Inside the series, but neither the hour nor the day traded: closest earlier hour.
    for (let i = Math.floor((ts - h.start) / HOUR); i >= 0; i--) {
      if (h.values[i] != null) return { price: toBig(h.values[i], h.decimals), source: "day" };
    }
    return null;
  }

  /** Daily closes as [ts, number] pairs, for charts only. */
  function closes(cur, fromTs = -Infinity) {
    const s = dailyClose[cur];
    const scale = 10 ** s.decimals;
    const out = [];
    s.values.forEach((v, i) => {
      const t = s.start + i * DAY;
      if (v != null && t + DAY > fromTs) out.push([t, v / scale]);
    });
    return out;
  }

  return {
    currencies: Object.keys(hourly),
    priceAt,
    closes,
    firstTs,
    last: (cur) => last[cur],
    generatedAt: hourlyJson.generatedAt,
  };
}

/**
 * Pick the currency for the whole page. BRL only works when every transaction that needs a
 * price has a BRL price; otherwise everything is shown in USD, never a mix.
 */
export function currencyCoverage(transactions, book) {
  const needsPrice = transactions.filter((t) => t.kind !== "withdraw" && t.kind !== "fee");
  const firstTs = transactions.length ? transactions[0].ts : null;
  const brlMissing = needsPrice.filter((t) => !t.fiat?.BRL && !book.priceAt(t.ts, "BRL"));
  const unpriced = needsPrice.filter((t) => !t.fiat?.USD && !book.priceAt(t.ts, "USD"));
  return {
    brlAvailable: brlMissing.length === 0,
    brlStart: book.firstTs("BRL"),
    usdStart: book.firstTs("USD"),
    firstTs,
    // Before Binance listed BTCUSDT: these only count toward the BTC amount.
    unpriced,
  };
}
