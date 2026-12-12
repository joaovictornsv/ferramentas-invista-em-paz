// Run with: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { parseCsv } from "../web/js/core/csv.js";
import { Big, fmtBtc, fmtMoney, fmtPct, fmtSats } from "../web/js/core/decimal.js";
import { offsetFromFileName, parseBinanceFile } from "../web/js/core/binance.js";
import { parseBipaTime } from "../web/js/core/bipa.js";
import { ImportError } from "../web/js/core/errors.js";
import { detectExchange, parseBinanceFiles, parseFiles } from "../web/js/core/import.js";
import { createPriceBook, currencyCoverage, decodeSeries } from "../web/js/core/prices.js";
import { computePortfolio, dailyValueSeries } from "../web/js/core/portfolio.js";
import { EXPLAIN, explain } from "../web/js/core/explain.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const HOUR = 3_600_000;
const DAY = 86_400_000;

// ---------------------------------------------------------------- synthetic prices
// BRL from 2020-10-13, USD from 2017-08-17. Every hour costs the same within a UTC day,
// except where a test sets a specific hour. Hours set to null had no trades.
const BRL_START = Date.UTC(2020, 9, 13);
const USD_START = Date.UTC(2017, 7, 17);
const END = Date.UTC(2026, 11, 10);

function encode(start, step, values) {
  let prev = 0;
  return {
    start,
    step,
    decimals: 0,
    values: values.map((v) => {
      if (v == null) return null;
      const d = v - prev;
      prev = v;
      return d;
    }),
  };
}

/** Builds price files where the price is `f(ts)` (an integer) and `gaps` hours have no trades. */
function makeBook({ brl = () => 300_000, usd = () => 60_000, gaps = [] } = {}) {
  const series = (start, f) => {
    const hours = [];
    for (let t = start; t < END; t += HOUR) hours.push(gaps.includes(t) ? null : f(t));
    const days = [];
    for (let t = start; t < END; t += DAY) days.push(f(t + 12 * HOUR));
    return { hours: encode(start, HOUR, hours), days: encode(start, DAY, days) };
  };
  const b = series(BRL_START, brl);
  const u = series(USD_START, usd);
  const hourly = { generatedAt: "test", series: { BRL: b.hours, USD: u.hours } };
  const daily = {
    generatedAt: "test",
    series: { BRL: { vwap: b.days, close: b.days }, USD: { vwap: u.days, close: u.days } },
    last: { BRL: { price: "400000", ts: END }, USD: { price: "80000", ts: END } },
  };
  return createPriceBook(hourly, daily);
}

const HEADER = "ID do Usuário,Tempo,Conta,Operação,Moeda,Alterar,Observação";
const csv = (...lines) => [HEADER, ...lines].join("\n");
const row = (time, op, amount, coin = "BTC") => `123456,${time},Spot,${op},${coin},${amount},`;
const parse = (text, opts) => parseBinanceFiles([{ name: "historico (UTC-3).csv", text }], opts);

// ---------------------------------------------------------------- csv / decimal

test("csv: quotes, escaped quotes, CRLF, BOM and blank lines", () => {
  const rows = parseCsv('﻿a,"b, c","say ""hi"""\r\n\r\nx,,\n');
  assert.deepEqual(rows, [["a", "b, c", 'say "hi"'], ["x", "", ""]]);
});

test("decimal: pt-BR formatting for BRL, USD, BTC, sats and percent", () => {
  assert.equal(fmtMoney(new Big("1234.565"), "BRL"), "R$ 1.234,56");
  assert.equal(fmtMoney(new Big("-1234.5"), "USD"), "−US$ 1.234,50");
  assert.equal(fmtMoney(new Big("-0.004"), "BRL"), "R$ 0,00");
  assert.equal(fmtMoney(new Big("10"), "BRL", { sign: true }), "+R$ 10,00");
  assert.equal(fmtBtc(new Big("0.012345678")), "0,01234568");
  assert.equal(fmtSats(new Big("0.0123")), "1.230.000 sats");
  assert.equal(fmtPct(new Big("0.1234")), "+12,3%");
  assert.equal(fmtPct(new Big("-0.05")), "−5,0%");
});

// ---------------------------------------------------------------- binance parser

test("binance: timezone from the file name", () => {
  assert.equal(offsetFromFileName("Binance-Transaction History-202611 (UTC-3).csv"), -3);
  assert.equal(offsetFromFileName("x (UTC+5:30).csv"), 5.5);
  assert.equal(offsetFromFileName("historico.csv"), null);
});

test("binance: drops user id and remark, keeps only BTC, classifies operations", () => {
  const { transactions, unknown } = parse(
    csv(
      row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.01"),
      row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "-500", "BRL"),
      row("2026-03-02 10:00:00", "Binance Convert", "0.002"),
      row("2026-03-03 10:00:00", "Binance Convert", "-0.001"),
      row("2026-03-04 10:00:00", "Sell Crypto to Fiat", "-0.001"),
      row("2026-03-05 10:00:00", "Deposit", "0.003"),
      row("2026-03-06 10:00:00", "Withdraw", "-0.004"),
      row("2026-03-07 10:00:00", "Simple Earn Flexible Subscription", "-0.001"),
    ),
  );
  assert.deepEqual(
    transactions.map((t) => t.kind),
    ["buy", "buy", "sell", "sell", "deposit", "withdraw"],
  );
  assert.equal(unknown.length, 1);
  assert.equal(unknown[0].rawOp, "Simple Earn Flexible Subscription");
  const json = JSON.stringify(transactions);
  assert.ok(!json.includes("123456"), "user id must not be kept");
  assert.ok(!("remark" in transactions[0]));
});

test("binance: times are converted from the file's timezone (day boundary)", () => {
  const { transactions } = parse(csv(row("2026-03-10 22:30:00", "Buy Crypto With Fiat", "0.01")));
  assert.equal(transactions[0].ts, Date.UTC(2026, 2, 11, 1, 30)); // next day in UTC
  assert.equal(transactions[0].localTime, "2026-03-10 22:30:00");
  const utc = parseBinanceFiles([{ name: "x.csv", text: csv(row("2026-03-10 22:30:00", "Deposit", "1")) }], { utcOffset: 0 });
  assert.equal(utc.transactions[0].ts, Date.UTC(2026, 2, 10, 22, 30));
  const noName = parseBinanceFile(csv(row("2026-03-10 22:30:00", "Deposit", "1")), { name: "x.csv" });
  assert.equal(noName.offsetSource, "default");
  assert.equal(noName.utcOffset, -3);
});

test("binance: overlapping files count a row once; repeats inside one file count", () => {
  const a = csv(
    row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.01"),
    row("2026-03-02 10:00:00", "Buy Crypto With Fiat", "0.02"),
    row("2026-03-02 10:00:00", "Buy Crypto With Fiat", "0.02"),
  );
  const b = csv(
    row("2026-03-02 10:00:00", "Buy Crypto With Fiat", "0.02"),
    row("2026-03-03 10:00:00", "Buy Crypto With Fiat", "0.03"),
  );
  const r = parseBinanceFiles([
    { name: "a (UTC-3).csv", text: a },
    { name: "b (UTC-3).csv", text: b },
  ]);
  assert.deepEqual(
    r.transactions.map((t) => t.btc.toFixed()),
    ["0.01", "0.02", "0.02", "0.03"],
  );
  assert.equal(r.duplicates, 1);
});

test("binance: friendly errors for other files and exports with no BTC", () => {
  assert.throws(() => parse("Date,Description,Amount\n2025-01-01,foo,1\n"), ImportError);
  assert.throws(() => parse(csv(row("2026-03-01 10:00:00", "Deposit", "100", "USDT"))), /Nenhuma operação com BTC/);
  assert.throws(() => parse(""), ImportError);
});

test("binance: English export (UTC times) is accepted", () => {
  const text = "User_ID,UTC_Time,Account,Operation,Coin,Change,Remark\n1,2026-03-01 10:00:00,Spot,Deposit,BTC,0.5,\n";
  const { transactions } = parseBinanceFiles([{ name: "en.csv", text }]);
  assert.equal(transactions[0].ts, Date.UTC(2026, 2, 1, 10));
});

// ---------------------------------------------------------------- bipa

const BIPA_HEADER =
  "Ativo,E/S,Tipo_Transacao,Valor da operacao,Valor liquido da operacao,Qtd de ativo,Taxa (%),Taxa (Ativo),Taxa (Qtd de ativo),Cotacao (Reais),Origem,Destino,Data";
const bipaCsv = (...lines) => [BIPA_HEADER, ...lines].join("\n");
// Synthetic rows with the shapes of a real statement: a buy without fee, a buy with a BRL fee,
// two withdrawals with a BTC fee.
const BIPA_SAMPLE = bipaCsv(
  "BTC,Entrada,COMPRA,500.00,500.00,0.00200000,0.00,BRL,0.00,250000.00,CONTA_BANCARIA,CONTA_BITCOIN,10/11/2026 09:15:00",
  "BTC,Saida,ENVIO_ONCHAIN,480.00,468.00,0.00200000,2.50,BTC,0.00005000,240000.00,CONTA_BITCOIN,WALLET_EXTERNA,10/11/2026 18:00:00",
  "BTC,Entrada,COMPRA,800.00,788.00,0.00350000,1.50,BRL,12.00,225142.86,CONTA_BANCARIA,CONTA_BITCOIN,02/12/2026 14:20:00",
  "BTC,Saida,SAQUE,770.00,759.00,0.00350000,1.43,BTC,0.00005000,220000.00,CONTA_BITCOIN,WALLET_EXTERNA,02/12/2026 15:00:00",
);

test("import: detects the exchange from the header", () => {
  assert.equal(detectExchange(BIPA_SAMPLE), "bipa");
  assert.equal(detectExchange(csv(row("2026-03-01 10:00:00", "Deposit", "1"))), "binance");
  assert.equal(detectExchange("\uFEFFAtivo,E/S,Tipo_Transacao,Qtd de ativo,Data\n"), "bipa");
  assert.equal(detectExchange("Date,Description,Amount\n"), null);
  assert.throws(() => parseFiles([{ name: "x.csv", text: "Date,Description,Amount\n1,2,3\n" }]), /Binance e da Bipa/);
});

test("import: a file read as the wrong exchange fails with a clear message", () => {
  assert.throws(() => parseFiles([{ name: "x.csv", text: BIPA_SAMPLE }], { exchanges: { "x.csv": "binance" } }), /Binance/);
  assert.throws(
    () => parseFiles([{ name: "x.csv", text: csv(row("2026-03-01 10:00:00", "Deposit", "1")) }], { exchanges: { "x.csv": "bipa" } }),
    /extrato da Bipa/,
  );
});

test("bipa: Brasília time, buys with the BRL paid, withdrawals split from the network fee", () => {
  assert.deepEqual(parseBipaTime("02/12/2026 15:00:00", -3), { ts: Date.UTC(2026, 11, 2, 18), localTime: "2026-12-02 15:00:00" });
  const r = parseFiles([{ name: "extrato.csv", text: BIPA_SAMPLE }]);
  assert.equal(r.files[0].exchange, "bipa");
  assert.equal(r.files[0].offsetSource, "default");
  assert.deepEqual(r.sources, ["bipa"]);
  assert.deepEqual(
    r.transactions.map((t) => [t.kind, t.btc.toFixed()]),
    [
      ["buy", "0.002"],
      ["withdraw", "-0.00195"],
      ["fee", "-0.00005"],
      ["buy", "0.0035"],
      ["withdraw", "-0.00345"],
      ["fee", "-0.00005"],
    ],
  );
  assert.equal(r.transactions[3].fiat.BRL.toFixed(2), "800.00"); // what left the bank, fee included
  assert.equal(r.unknown.length, 0);
});

test("bipa: other types by direction and destination; other assets ignored; sales use the net BRL", () => {
  const r = parseFiles([
    {
      name: "extrato.csv",
      text: bipaCsv(
        "BTC,Entrada,COMPRA,500.00,500.00,0.002,0.00,BRL,0.00,250000.00,CONTA_BANCARIA,CONTA_BITCOIN,01/12/2026 10:00:00",
        "BTC,Saida,VENDA,300.00,297.00,0.001,1.00,BRL,3.00,300000.00,CONTA_BITCOIN,CONTA_BANCARIA,02/12/2026 10:00:00",
        "BTC,Entrada,DEPOSITO_LIGHTNING,100.00,100.00,0.0004,0.00,BTC,0.00,250000.00,WALLET_EXTERNA,CONTA_BITCOIN,03/12/2026 10:00:00",
        "BTC,Saida,ALGO_NOVO,1.00,1.00,0.00001,0.00,BTC,0.00,250000.00,CONTA_BITCOIN,OUTRA_CONTA,04/12/2026 10:00:00",
        "USDT,Entrada,COMPRA,500.00,500.00,100,0.00,BRL,0.00,5.00,CONTA_BANCARIA,CONTA_USDT,04/12/2026 11:00:00",
      ),
    },
  ]);
  assert.deepEqual(r.transactions.map((t) => t.kind), ["buy", "sell", "deposit"]);
  assert.equal(r.transactions[1].fiat.BRL.toFixed(2), "297.00");
  assert.deepEqual(r.unknown.map((t) => t.rawOp), ["ALGO_NOVO"]);
});

test("portfolio: Bipa uses the BRL from the file and network fees raise the average cost", () => {
  const book = bookByDay({});
  const { transactions } = parseFiles([{ name: "extrato.csv", text: BIPA_SAMPLE }]);
  const p = computePortfolio(transactions, book, "BRL");
  assert.equal(p.rows[0].priceSource, "file");
  assert.equal(p.rows[0].value.toFixed(2), "500.00");
  assert.equal(p.contributed.toFixed(2), "1300.00");
  assert.equal(p.invested.toFixed(2), "1300.00"); // fees stay in the cost
  assert.equal(p.holding.toFixed(), "0.0054"); // 0.0055 bought − 2 × 0.00005 in fees
  assert.equal(p.wallet.toFixed(), "0.0054");
  assert.equal(p.exchanges.get("bipa").toFixed(), "0");
  assert.equal(p.holding.toFixed(), p.wallet.plus(p.exchange).toFixed());
  // In USD there is no value in the file, so the market price is used.
  const usd = computePortfolio(transactions, book, "USD");
  assert.notEqual(usd.rows[0].priceSource, "file");
});

test("import: Binance and Bipa files together, each kept on its own exchange", () => {
  const r = parseFiles([
    { name: "binance (UTC-3).csv", text: csv(row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.01")) },
    { name: "extrato.csv", text: BIPA_SAMPLE },
  ]);
  assert.deepEqual(r.files.map((f) => f.exchange), ["binance", "bipa"]);
  assert.deepEqual(r.sources.sort(), ["binance", "bipa"]);
  const p = computePortfolio(r.transactions, bookByDay({}), "BRL");
  assert.equal(p.exchanges.get("binance").toFixed(), "0.01");
  assert.equal(p.exchanges.get("bipa").toFixed(), "0");
});

// ---------------------------------------------------------------- prices

test("prices: delta decoding", () => {
  assert.deepEqual(decodeSeries({ start: 0, step: 1, decimals: 0, values: [100, 5, null, -10] }).values, [100, 105, null, 95]);
});

test("prices: hourly VWAP, daily fallback for hours with no trades, coverage limits", () => {
  const t = Date.UTC(2026, 2, 11, 1, 30);
  const hour = Date.UTC(2026, 2, 11, 1);
  const book = makeBook({ brl: (ts) => (ts === hour ? 333_333 : 300_000), gaps: [Date.UTC(2026, 2, 12, 4)] });
  assert.deepEqual(book.priceAt(t, "BRL"), { price: new Big(333333), source: "hour" });
  assert.equal(book.priceAt(Date.UTC(2026, 2, 12, 4, 10), "BRL").source, "day");
  assert.equal(book.priceAt(Date.UTC(2019, 0, 1), "BRL"), null);
  assert.equal(book.priceAt(Date.UTC(2019, 0, 1), "USD").source, "hour");
  assert.equal(book.priceAt(Date.UTC(2016, 0, 1), "USD"), null);
  assert.equal(book.priceAt(END + DAY, "BRL").source, "last");
});

test("prices: a history starting before 13/10/2020 is shown in USD", () => {
  const book = makeBook();
  const { transactions } = parse(
    csv(row("2020-05-01 10:00:00", "Buy Crypto With Fiat", "0.1"), row("2021-05-01 10:00:00", "Buy Crypto With Fiat", "0.1")),
  );
  const cov = currencyCoverage(transactions, book);
  assert.equal(cov.brlAvailable, false);
  assert.equal(cov.unpriced.length, 0);
  const recent = parse(csv(row("2021-05-01 10:00:00", "Buy Crypto With Fiat", "0.1")));
  assert.equal(currencyCoverage(recent.transactions, book).brlAvailable, true);
  const ancient = parse(csv(row("2016-05-01 10:00:00", "Deposit", "1")));
  assert.equal(currencyCoverage(ancient.transactions, book).unpriced.length, 1);
});

// ---------------------------------------------------------------- portfolio

/** Price is set per UTC day: map of "YYYY-MM-DD" → price; other days 100_000. */
function bookByDay(map) {
  const f = (ts) => map[new Date(ts).toISOString().slice(0, 10)] ?? 100_000;
  return makeBook({ brl: f, usd: f });
}

test("portfolio: simple buys", () => {
  const book = bookByDay({ "2026-03-01": 100_000, "2026-03-02": 200_000 });
  const { transactions } = parse(
    csv(row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.01"), row("2026-03-02 10:00:00", "Buy Crypto With Fiat", "0.01")),
  );
  const p = computePortfolio(transactions, book, "BRL");
  assert.equal(p.holding.toFixed(), "0.02");
  assert.equal(p.invested.toFixed(2), "3000.00");
  assert.equal(p.avgCost.toFixed(2), "150000.00");
  assert.equal(p.contributed.toFixed(2), "3000.00");
  assert.equal(p.valueNow.toFixed(2), "8000.00"); // 0.02 × 400k
  assert.equal(p.unrealized.toFixed(2), "5000.00");
  assert.equal(p.realized.toFixed(2), "0.00");
  assert.equal(p.cycle, null);
});

test("portfolio: partial sale keeps the average cost and realizes the difference", () => {
  const book = bookByDay({ "2026-03-01": 100_000, "2026-03-02": 200_000, "2026-03-03": 300_000 });
  const { transactions } = parse(
    csv(
      row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.01"),
      row("2026-03-02 10:00:00", "Buy Crypto With Fiat", "0.01"),
      row("2026-03-03 10:00:00", "Sell Crypto to Fiat", "-0.005"),
    ),
  );
  const p = computePortfolio(transactions, book, "BRL");
  assert.equal(p.holding.toFixed(), "0.015");
  assert.equal(p.avgCost.toFixed(2), "150000.00");
  assert.equal(p.invested.toFixed(2), "2250.00");
  assert.equal(p.contributed.toFixed(2), "3000.00");
  assert.equal(p.realized.toFixed(2), "750.00"); // 0.005 × (300k − 150k)
  // Current cycle: what was left at the sale, and nothing bought after.
  assert.equal(p.cycle.left.btc.toFixed(), "0.015");
  assert.equal(p.cycle.left.avg.toFixed(2), "150000.00");
  assert.equal(p.cycle.after.btc.toFixed(), "0");
  assert.equal(p.cycle.total.cost.toFixed(2), p.invested.toFixed(2));
});

test("portfolio: full sale and rebuy starts a fresh cycle", () => {
  const book = bookByDay({ "2026-03-01": 100_000, "2026-03-02": 300_000, "2026-03-04": 200_000, "2026-03-05": 250_000 });
  const { transactions } = parse(
    csv(
      row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.02"),
      row("2026-03-02 10:00:00", "Sell Crypto to Fiat", "-0.02"),
      row("2026-03-04 10:00:00", "Buy Crypto With Fiat", "0.01"),
      row("2026-03-05 10:00:00", "Binance Convert", "0.01"),
    ),
  );
  const p = computePortfolio(transactions, book, "BRL");
  assert.equal(p.realized.toFixed(2), "4000.00");
  assert.equal(p.avgCost.toFixed(2), "225000.00");
  assert.equal(p.cycle.left.btc.toFixed(), "0");
  assert.equal(p.cycle.after.btc.toFixed(), "0.02");
  assert.equal(p.cycle.after.avg.toFixed(2), "225000.00");
  assert.equal(p.sales.length, 1);
  assert.equal(p.sales[0].boughtBtc.toFixed(), "0.02");
  assert.equal(p.sales[0].boughtAvg.toFixed(2), "100000.00");
  assert.equal(p.sales[0].salePrice.toFixed(2), "300000.00");
});

test("portfolio: current cycle = what was left at the sale + bought after, adding up to the total", () => {
  const book = bookByDay({ "2026-03-01": 380_000, "2026-03-02": 500_000, "2026-03-03": 410_000 });
  const { transactions } = parse(
    csv(
      row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.02"),
      row("2026-03-02 10:00:00", "Binance Convert", "-0.01"),
      row("2026-03-03 10:00:00", "Buy Crypto With Fiat", "0.025"),
    ),
  );
  const p = computePortfolio(transactions, book, "BRL");
  const { left, after, total } = p.cycle;
  assert.equal(left.btc.toFixed(), "0.01");
  assert.equal(left.cost.toFixed(2), "3800.00");
  assert.equal(after.btc.toFixed(), "0.025");
  assert.equal(after.cost.toFixed(2), "10250.00");
  assert.equal(total.btc.toFixed(), "0.035");
  assert.equal(total.cost.toFixed(2), "14050.00");
  assert.equal(total.avg.toFixed(0), "401429");
  assert.equal(left.value.plus(after.value).toFixed(2), total.value.toFixed(2));
});

test("portfolio: withdrawals move BTC to the wallet without changing holding or cost", () => {
  const book = bookByDay({});
  const { transactions } = parse(
    csv(row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.02"), row("2026-03-02 10:00:00", "Withdraw", "-0.015")),
  );
  const p = computePortfolio(transactions, book, "BRL");
  assert.equal(p.holding.toFixed(), "0.02");
  assert.equal(p.wallet.toFixed(), "0.015");
  assert.equal(p.exchange.toFixed(), "0.005");
  assert.equal(p.invested.toFixed(2), "2000.00");
  assert.equal(p.cycle, null);
});

test("portfolio: deposits are buys by default, or a move back from the wallet when marked", () => {
  const book = bookByDay({ "2026-03-03": 200_000 });
  const { transactions } = parse(
    csv(
      row("2026-03-01 10:00:00", "Buy Crypto With Fiat", "0.02"),
      row("2026-03-02 10:00:00", "Withdraw", "-0.01"),
      row("2026-03-03 10:00:00", "Deposit", "0.012"),
    ),
  );
  const asBuy = computePortfolio(transactions, book, "BRL");
  assert.equal(asBuy.holding.toFixed(), "0.032");
  assert.equal(asBuy.invested.toFixed(2), "4400.00");

  const dep = transactions.find((t) => t.kind === "deposit");
  const returned = computePortfolio(transactions, book, "BRL", { returnedDeposits: new Set([dep.id]) });
  // 0.01 comes back from the wallet; the extra 0.002 was never there, so it is a buy.
  assert.equal(returned.wallet.toFixed(), "0");
  assert.equal(returned.holding.toFixed(), "0.022");
  assert.equal(returned.invested.toFixed(2), "2400.00");
  assert.equal(returned.holding.toFixed(), returned.wallet.plus(returned.exchange).toFixed());
});

test("portfolio: transactions before BTCUSDT have no price and only add BTC", () => {
  const book = makeBook();
  const { transactions } = parse(
    csv(row("2016-05-01 10:00:00", "Deposit", "1"), row("2021-05-01 10:00:00", "Buy Crypto With Fiat", "1")),
  );
  const p = computePortfolio(transactions, book, "USD");
  assert.equal(p.holding.toFixed(), "2");
  assert.equal(p.invested.toFixed(2), "60000.00");
  assert.equal(p.rows[0].price, null);
});

test("portfolio: daily value series ends at today's price", () => {
  const book = bookByDay({});
  const { transactions } = parse(csv(row("2026-12-01 10:00:00", "Buy Crypto With Fiat", "0.01")));
  const p = computePortfolio(transactions, book, "BRL");
  const series = dailyValueSeries(p, book.closes("BRL", transactions[0].ts));
  assert.equal(series.at(-1).value, 4000);
  assert.equal(series[0].cost, 1000);
});

// ---------------------------------------------------------------- example file and explanations

test("example CSV parses and produces a sale cycle", () => {
  const text = read("../web/exemplo/binance-exemplo.csv");
  const book = makeBook();
  const { transactions, unknown } = parseBinanceFiles([{ name: "binance-exemplo (UTC-3).csv", text }]);
  assert.ok(transactions.length > 10);
  assert.equal(unknown.length, 1);
  const p = computePortfolio(transactions, book, "BRL");
  assert.ok(p.cycle);
  assert.ok(p.holding.gt(0));
  assert.equal(p.holding.toFixed(), p.wallet.plus(p.exchange).toFixed());
});

test("explanations: every key has text, and placeholders are filled in", () => {
  for (const [key, entry] of Object.entries(EXPLAIN)) {
    assert.ok(entry.title && entry.text, key);
  }
  assert.match(explain("valueNow", { date: "09/12/2026", time: "21:00" }), /09\/12\/2026 às 21:00/);
});
