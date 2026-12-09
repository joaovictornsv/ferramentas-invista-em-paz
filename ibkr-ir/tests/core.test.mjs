// Run with: node --test tests/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { parseCsv } from "../web/js/core/csv.js";
import { Big, fmtBrl, fmtUsd } from "../web/js/core/decimal.js";
import { filterByYear, parseStatement, StatementError } from "../web/js/core/parser.js";
import {
  buildYearJson,
  computeIrpf,
  parsePriorYearJson,
  PriorYearError,
  priorFromStatement,
  ptaxDatesFor,
} from "../web/js/core/calculator.js";
import { fetchPtaxLookup, makePtaxLookup, PtaxError } from "../web/js/core/ptax.js";
import { generateReportHtml } from "../web/js/core/report.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const EXAMPLE = read("../web/exemplo/extrato-exemplo.csv");
const RICH = read("./fixtures/rich_statement.csv");
const PRIOR_2024 = read("./fixtures/prior_statement_2024.csv");

const flat = () => new Big("5.50");
// Deterministic synthetic PTAX (same function used to compare against the old Python implementation).
const synthetic = (iso) => {
  const [, m, d] = iso.split("-").map(Number);
  return new Big(5).plus(new Big(m).div(100)).plus(new Big(d).div(10000).times(7));
};

test("csv: quotes, escaped quotes, CRLF, BOM and blank lines", () => {
  const rows = parseCsv('﻿a,"b, c","say ""hi"""\r\n\r\nx,,\n');
  assert.deepEqual(rows, [["a", "b, c", 'say "hi"'], ["x", "", ""]]);
});

test("decimal: banker's rounding and pt-BR formatting", () => {
  assert.equal(fmtBrl(new Big("1234.565")), "R$ 1.234,56");
  assert.equal(fmtBrl(new Big("1234.575")), "R$ 1.234,58");
  assert.equal(fmtBrl(new Big("-0.004")), "R$ 0,00");
  assert.equal(fmtUsd(new Big("1234567.891")), "USD 1,234,567.89");
});

test("parser: example statement", () => {
  const st = parseStatement(EXAMPLE);
  assert.equal(st.meta.periodStart, "2025-01-01");
  assert.equal(st.meta.periodEnd, "2025-12-31");
  assert.equal(st.positions.length, 1);
  assert.equal(st.positions[0].symbol, "AAPL");
  assert.equal(st.positions[0].isin, "US0378331005");
  assert.equal(st.cashBalances[0].endingCash.toFixed(2), "1400.12");
  assert.equal(st.trades.length, 2);
  assert.equal(st.dividends.length, 1);
  assert.ok(st.nav.priorTotal.eq(0));
});

test("parser: rejects files that are not an Activity Statement", () => {
  assert.throws(() => parseStatement("Date,Description,Amount\n2025-01-01,foo,1\n"), StatementError);
});

test("parser: foreign-currency positions converted to USD, forex cash, filters", () => {
  const st = parseStatement(RICH);
  const asml = st.positions.find((p) => p.symbol === "ASML");
  assert.equal(asml.value.toFixed(2), "7700.00"); // EUR 7000 × (7700 / 7000)
  assert.deepEqual(st.positions.map((p) => p.symbol), ["ASML", "AAPL", "MSFT"]);
  assert.deepEqual(st.cashBalances.map((b) => [b.currency, b.endingCash.toFixed(2)]), [["USD", "2400.55"], ["EUR", "100.00"]]);
  assert.equal(st.trades.length, 8); // Forex and SubTotal rows skipped
  assert.equal(filterByYear(st, 2025).trades.length, 7);
  assert.equal(filterByYear(st, 2025).dividends.length, 3);
});

test("calculator: example statement, first year", () => {
  const report = computeIrpf(parseStatement(EXAMPLE), 2025, flat);
  assert.equal(report.priorYearSource, "nav_zero");
  assert.equal(report.bensDireitos[0].valueBrl.toFixed(2), "4125.00");
  assert.equal(
    report.bensDireitos[0].description,
    "Interactive Brokers LLC - NASDAQ - AAPL - 5 ações (ISIN US0378331005)",
  );
  assert.equal(report.cashBrl.toFixed(2), "7700.66");
  assert.equal(report.totalDividendsBrl.toFixed(2), "13.75");
  // Buy 10 for 1401 USD, sell 5 → cost 700.50 × 5.50 = 3852.75; proceeds 800 × 5.50 = 4400
  assert.equal(report.capitalGains[0].costBrl.toFixed(2), "3852.75");
  assert.equal(report.capitalGains[0].gainBrl.toFixed(2), "547.25");
  assert.deepEqual(report.monthlySales.map((m) => [m.yearMonth, m.needsDarf]), [["2025-06", false]]);
  assert.equal(report.cbe.cbeRequired, false);
  assert.deepEqual(report.validationNotes, []);
});

// Expected values produced by the previous Python implementation with the same synthetic PTAX.
test("calculator: matches the Python implementation on the rich fixture", () => {
  const report = computeIrpf(parseStatement(RICH), 2025, synthetic);
  assert.deepEqual(
    report.bensDireitos.map((b) => [b.symbol, b.valueBrl.toFixed(2)]),
    [["ASML", "39591.09"], ["AAPL", "123991.17"], ["MSFT", "391094.52"]],
  );
  assert.equal(report.cashBrl.toFixed(2), "12857.08");
  assert.equal(report.totalDividendsBrl.toFixed(2), "1389.24");
  assert.equal(report.totalCapitalGainBrl.toFixed(2), "3112.16");
  assert.deepEqual(
    report.monthlySales.map((m) => [m.yearMonth, m.proceedsBrl.toFixed(2), m.needsDarf]),
    [["2025-05", "17752.11", false], ["2025-09", "33722.71", false]],
  );
  assert.equal(report.cbe.reason, "NAV USD 110,390.98 ≥ USD 100.000; remessas USD 105,000.00 ≥ USD 100.000");
  assert.equal(report.priorYearSource, "missing");
  assert.equal(report.validationNotes.length, 1);
  // Quantities keep trailing zeros (the Python version printed "19 ações" for 190).
  assert.match(report.bensDireitos[2].description, / - MSFT - 190 ações /);
});

test("calculator: no unsupported-content warnings on plain USD stock statements", () => {
  const report = computeIrpf(parseStatement(RICH), 2025, synthetic);
  assert.deepEqual(report.unsupportedNotes, []);
});

test("calculator: warns about other currencies, options, corporate actions and missing cost", () => {
  const extra = [
    'Trades,Data,Order,Stocks,EUR,ASML,"2025-06-02, 10:00:00",-,-2,700,700,1400,-1,-1200,200,0,C',
    'Trades,Data,Order,Equity and Index Options,USD,AAPL 250620C00200000,"2025-04-02, 10:00:00",-,1,2,2,-200,-1,201,0,0,O',
    'Trades,Data,Order,Stocks,USD,NVDA,"2025-07-01, 10:00:00",-,-3,120,120,360,-1,-300,60,0,C',
    "Dividends,Data,EUR,2025-05-02,ASML(NL0010273215) Cash Dividend EUR 1.52 per Share (Ordinary Dividend),15.20",
    "Corporate Actions,Header,Asset Category,Currency,Report Date,Date/Time,Description,Quantity,Proceeds,Value,Realized P/L,Code",
    'Corporate Actions,Data,Stocks,USD,2025-06-10,"2025-06-07, 20:25:00",NVDA(US67066G1040) Split 10 for 1 (NVDA.OLD),9,0,0,0,',
  ].join("\n");
  const report = computeIrpf(parseStatement(`${RICH}\n${extra}\n`), 2025, synthetic);
  const notes = report.unsupportedNotes.join("\n");
  assert.match(notes, /outras moedas \(EUR\): ASML/);
  assert.match(notes, /Opções ou warrants no extrato \(AAPL 250620C00200000\)/);
  assert.match(notes, /Eventos corporativos no ano .*: NVDA/);
  assert.match(notes, /compradas antes do período do extrato \(ASML, NVDA\)/);
  const html = generateReportHtml(report);
  assert.match(html, /parte deste extrato não é calculada corretamente/);
});

test("calculator: prior-year values from the prior statement", () => {
  const prior = priorFromStatement(parseStatement(PRIOR_2024), 2025, synthetic);
  assert.equal(prior.get("MSFT").toFixed(2), "43345.05");
  const report = computeIrpf(parseStatement(RICH), 2025, synthetic, { positions: prior, source: "prior_statement" });
  assert.equal(report.priorYearSource, "prior_statement");
  assert.equal(report.bensDireitos.find((b) => b.symbol === "MSFT").priorBrl.toFixed(2), "43345.05");
});

test("year JSON round-trip feeds next year's report", () => {
  const report2024 = computeIrpf(parseStatement(PRIOR_2024), 2024, synthetic);
  const json = JSON.stringify(buildYearJson(report2024));
  const positions = parsePriorYearJson(json, 2025);
  assert.equal(positions.get("MSFT").toFixed(2), "43345.05");
  const report = computeIrpf(parseStatement(RICH), 2025, synthetic, { positions, source: "json" });
  assert.equal(report.priorYearSource, "json");
  assert.throws(() => parsePriorYearJson(json, 2026), PriorYearError);
  assert.throws(() => parsePriorYearJson("not json", 2025), PriorYearError);
});

test("year JSON stays compatible with files from the old CLI", () => {
  const legacy = '{"year": 2024, "valuation_date": "2024-12-31", "positions": {"MSFT": "43345.05"}, "cash_brl": "7786.33"}';
  assert.equal(parsePriorYearJson(legacy, 2025).get("MSFT").toFixed(2), "43345.05");
});

test("ptax: lookup falls back to the previous business day", () => {
  const lookup = makePtaxLookup([{ date: "2025-12-30", rate: 5.5024 }]);
  assert.equal(lookup("2025-12-31").toString(), "5.5024");
  assert.throws(() => lookup("2026-02-01"), PtaxError);
});

test("ptax: fetches a single range covering every date", async () => {
  const calls = [];
  const fakeFetch = async (url) => {
    calls.push(url);
    return {
      ok: true,
      json: async () => ({
        value: [
          { cotacaoVenda: 5.1, dataHoraCotacao: "2025-03-07 13:00:00.000" },
          { cotacaoVenda: 5.2, dataHoraCotacao: "2025-12-31 10:00:00.000" },
        ],
      }),
    };
  };
  const lookup = await fetchPtaxLookup(new Set(["2025-12-31", "2025-03-09"]), fakeFetch);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /dataInicial='02-27-2025'/);
  assert.match(calls[0], /dataFinalCotacao='12-31-2025'/);
  assert.equal(lookup("2025-03-09").toString(), "5.1");
});

test("ptax: network failure becomes a friendly error", async () => {
  const failing = async () => {
    throw new Error("offline");
  };
  await assert.rejects(fetchPtaxLookup(["2025-12-31"], failing), PtaxError);
});

test("ptaxDatesFor covers valuation, trades and dividends of the year", () => {
  const dates = ptaxDatesFor(parseStatement(EXAMPLE), 2025);
  assert.deepEqual([...dates].sort(), ["2025-03-10", "2025-05-15", "2025-06-16", "2025-12-31"]);
});

test("report: escapes statement text and includes copy buttons", () => {
  const st = parseStatement(EXAMPLE);
  st.dividends[0].description = "<script>alert(1)</script>";
  st.positions[0].symbol = 'A"<b>';
  const html = generateReportHtml(computeIrpf(st, 2025, flat), { generatedAt: new Date("2026-01-10T12:00:00Z") });
  assert.ok(!html.includes("<b>"));
  assert.ok(html.includes("A&quot;&lt;b&gt;"));
  assert.ok(html.includes('class="copy"'));
  assert.ok(html.includes("irpf-2025.json"));
});
