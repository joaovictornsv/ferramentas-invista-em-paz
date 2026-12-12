// Average-cost portfolio math. Pure: transactions + prices in, numbers out.
//
// - buy / deposit (default): add BTC and cost (BTC × price at that hour).
// - deposit marked "returned from my wallet": moves BTC from the wallet back to Binance;
//   no change to holding or cost. Any part larger than what the wallet holds is treated as a buy.
// - sell: removes BTC at the average cost; the difference to the sale value is realized P/L.
//   The average cost per BTC does not change.
// - withdraw: moves BTC to the user's wallet; no change to holding or cost.
// - fee: BTC paid as a network fee on a withdrawal. It leaves the holding but the cost stays,
//   so the average cost of what is left goes up a little.
//
// Value of each transaction: the BRL the exchange wrote in the file (`tx.fiat`, Bipa) when it
// has one for the chosen currency, otherwise BTC × the market price at that hour.

import { Big, ZERO } from "./decimal.js";

const minBig = (a, b) => (a.lt(b) ? a : b);
const safeDiv = (a, b) => (b.eq(0) ? ZERO : a.div(b));

/**
 * @param {object[]} transactions normalized, sorted by time (see binance.js)
 * @param {{ priceAt: Function, last: Function }} book price book (see prices.js)
 * @param {"BRL"|"USD"} currency
 * @param {{ returnedDeposits?: Set<string> }} opts ids of deposits that came back from the user's wallet
 */
export function computePortfolio(transactions, book, currency, { returnedDeposits = new Set() } = {}) {
  let held = ZERO; // BTC owned, on Binance + in the wallet
  let cost = ZERO; // cost basis of `held`
  let wallet = ZERO;
  let exchange = ZERO;
  const exchanges = new Map(); // source → BTC still on that exchange
  let contributed = ZERO; // every buy, including BTC sold later
  let realized = ZERO;
  let realizedKnown = true;
  let oversold = false;

  const rows = [];
  const steps = [];
  const sales = [];
  let sinceSale = { btc: ZERO, cost: ZERO, from: transactions[0]?.ts ?? null };

  const addBuy = (btc, value) => {
    held = held.plus(btc);
    cost = cost.plus(value ?? ZERO);
    contributed = contributed.plus(value ?? ZERO);
    sinceSale.btc = sinceSale.btc.plus(btc);
    sinceSale.cost = sinceSale.cost.plus(value ?? ZERO);
  };

  for (const tx of transactions) {
    const amount = tx.btc.abs();
    const fiat = tx.fiat?.[currency];
    const p = fiat ? { price: fiat.div(amount), source: "file" } : book.priceAt(tx.ts, currency);
    const price = p?.price ?? null;
    const value = fiat ?? (price ? amount.times(price) : null);
    const row = { tx, price, priceSource: p?.source ?? null, value, effect: tx.kind };
    exchange = exchange.plus(tx.btc);
    exchanges.set(tx.source, (exchanges.get(tx.source) ?? ZERO).plus(tx.btc));

    if (tx.kind === "buy") {
      addBuy(amount, value);
    } else if (tx.kind === "deposit") {
      if (returnedDeposits.has(tx.id)) {
        const moved = minBig(amount, wallet);
        wallet = wallet.minus(moved);
        const extra = amount.minus(moved);
        row.effect = extra.gt(0) ? "deposit-partial-return" : "deposit-return";
        if (extra.gt(0)) addBuy(extra, price ? extra.times(price) : null);
      } else {
        addBuy(amount, value);
      }
    } else if (tx.kind === "withdraw") {
      wallet = wallet.plus(amount);
    } else if (tx.kind === "fee") {
      const paid = minBig(amount, held);
      held = held.minus(paid);
      if (held.eq(0)) cost = ZERO;
    } else if (tx.kind === "sell") {
      const avgBefore = safeDiv(cost, held);
      const sold = minBig(amount, held);
      if (amount.gt(held)) oversold = true;
      const costOut = sold.times(avgBefore);
      const heldBefore = held;
      held = held.minus(sold);
      cost = held.eq(0) ? ZERO : cost.minus(costOut);
      let pl = null;
      if (value) {
        pl = value.minus(costOut);
        realized = realized.plus(pl);
      } else {
        realizedKnown = false;
      }
      row.realized = pl;
      row.costOut = costOut;
      sales.push({
        tx,
        from: sinceSale.from,
        to: tx.ts,
        boughtBtc: sinceSale.btc,
        boughtCost: sinceSale.cost,
        boughtAvg: safeDiv(sinceSale.cost, sinceSale.btc),
        heldBefore,
        avgCost: avgBefore,
        soldBtc: sold,
        salePrice: price,
        saleValue: value,
        realized: pl,
        // What was left right after this sale, at the average cost of that moment.
        leftBtc: held,
        leftCost: cost,
      });
      sinceSale = { btc: ZERO, cost: ZERO, from: tx.ts };
    }

    rows.push(row);
    steps.push({ ts: tx.ts, held, cost });
  }

  const now = book.last(currency);
  const valueNow = held.times(now.price);
  const unrealized = valueNow.minus(cost);
  const avgCost = safeDiv(cost, held);

  const lastSale = sales.at(-1) ?? null;
  const cycle = lastSale
    ? {
        sale: lastSale,
        left: line(lastSale.leftBtc, lastSale.leftCost, now.price),
        after: line(sinceSale.btc, sinceSale.cost, now.price),
        total: line(held, cost, now.price),
      }
    : null;

  return {
    currency,
    holding: held,
    wallet,
    exchange,
    exchanges,
    avgCost,
    invested: cost,
    contributed,
    realized,
    realizedKnown,
    unrealized,
    total: realized.plus(unrealized),
    valueNow,
    now,
    rows,
    steps,
    sales,
    cycle,
    oversold,
  };
}

/** One row of the current-cycle table. */
function line(btc, cost, price) {
  const value = btc.times(price);
  return { btc, cost, avg: safeDiv(cost, btc), value, pl: value.minus(cost), plPct: cost.eq(0) ? null : value.div(cost).minus(1) };
}

/** Holding and cost at the end of each day, for the "invested vs value" chart. Numbers, not Big. */
export function dailyValueSeries(portfolio, closes) {
  const { steps, now } = portfolio;
  const out = [];
  let j = -1;
  for (const [t, close] of closes) {
    while (j + 1 < steps.length && steps[j + 1].ts < t + 86_400_000) j++;
    if (j < 0) continue;
    const held = Number(steps[j].held);
    out.push({ t, held, cost: Number(steps[j].cost), value: held * close, price: close });
  }
  if (out.length) {
    const last = out[out.length - 1];
    last.price = Number(now.price);
    last.value = Number(portfolio.holding) * last.price;
  }
  return out;
}

export { Big };
