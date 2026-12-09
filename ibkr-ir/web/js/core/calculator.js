// IRPF calculations: Bens e Direitos, dividends, capital gains (average cost in BRL), DARF/CBE checks.
import { Big, ZERO, cents, dec, fmtUsd, fmtUsNumber, maxBig, sum } from "./decimal.js";
import { filterByYear } from "./parser.js";

export const DARF_THRESHOLD_BRL = new Big(35000);
export const CBE_THRESHOLD_USD = new Big(100000);

/** Valuation date: end of the statement period, or 31/12 of the year. */
export function statementEndDate(statement, year) {
  return statement.meta.periodEnd || `${year}-12-31`;
}

export function totalPortfolioUsd(statement) {
  const positions = sum(statement.positions.map((p) => p.value));
  const cash = sum(statement.cashBalances.map((b) => b.endingCash));
  return positions.plus(cash).plus(statement.nav.dividendAccruals);
}

function countryLabel(positionCountry, symbol) {
  if (positionCountry) return positionCountry;
  if (symbol.endsWith(".L")) return "Reino Unido";
  if (symbol.endsWith(".PA")) return "França";
  return "EUA";
}

function discrimination({ country, symbol, quantity, isin }) {
  const base = `Interactive Brokers LLC - ${country} - ${symbol} - ${quantity.toFixed()} ações`;
  return isin ? `${base} (ISIN ${isin})` : base;
}

/**
 * Dates whose PTAX is needed for a statement/year. Fetch these before calling computeIrpf.
 */
export function ptaxDatesFor(statement, year) {
  const dates = new Set([statementEndDate(statement, year)]);
  const filtered = filterByYear(statement, year);
  for (const t of filtered.trades) dates.add(t.date);
  for (const d of filtered.dividends) dates.add(d.date);
  return dates;
}

function computeAverageCostGains(trades, ptax) {
  const lots = new Map(); // symbol -> { qty, cost } (cost in BRL)
  const sales = [];
  const ordered = [...trades].sort((a, b) =>
    a.date === b.date ? (a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0) : a.date < b.date ? -1 : 1,
  );

  for (const trade of ordered) {
    if (trade.quantity.eq(0)) continue;
    const rate = ptax(trade.date);
    const lot = lots.get(trade.symbol) ?? { qty: ZERO, cost: ZERO };

    if (trade.quantity.gt(0)) {
      const costBrl = trade.proceeds.plus(trade.commission).abs().times(rate);
      lots.set(trade.symbol, { qty: lot.qty.plus(trade.quantity), cost: lot.cost.plus(costBrl) });
      continue;
    }

    const sellQty = trade.quantity.abs();
    const missingCost = lot.qty.lt(sellQty);
    const avgCost = lot.qty.lte(0) ? ZERO : lot.cost.div(lot.qty);
    const costBrl = cents(avgCost.times(sellQty));
    const proceedsBrl = cents(trade.proceeds.times(rate));
    const gainBrl = cents(proceedsBrl.minus(costBrl));

    lots.set(trade.symbol, {
      qty: maxBig(lot.qty.minus(sellQty), ZERO),
      cost: maxBig(lot.cost.minus(costBrl), ZERO),
    });

    sales.push({
      symbol: trade.symbol,
      date: trade.date,
      quantity: sellQty,
      proceedsUsd: trade.proceeds,
      proceedsBrl,
      costBrl,
      gainBrl,
      ptax: rate,
      missingCost,
    });
  }
  return sales;
}

/**
 * @param statement parsed statement
 * @param year tax year
 * @param ptax sync (isoDate) => Big lookup
 * @param prior { positions: Map<symbol, Big> | null, source: "json"|"prior_statement"|"nav_zero"|"missing" }
 */
export function computeIrpf(statement, year, ptax, prior = { positions: null, source: "missing" }) {
  const filtered = filterByYear(statement, year);
  const valuationDate = statementEndDate(statement, year);
  const endPtax = ptax(valuationDate);
  const isFirstYear = statement.nav.priorTotal.eq(0);
  const priorPositions = prior.positions && prior.positions.size ? prior.positions : null;

  const report = {
    year,
    valuationDate,
    endPtax,
    isFirstIbkrYear: isFirstYear,
    priorYearSource: priorPositions ? prior.source : isFirstYear ? "nav_zero" : "missing",
    bensDireitos: [],
    cashBrl: ZERO,
    cashUsd: ZERO,
    dividends: [],
    capitalGains: [],
    monthlySales: [],
    totalDividendsBrl: ZERO,
    totalCapitalGainBrl: ZERO,
    cbe: null,
    validationNotes: [],
    unsupportedNotes: [],
  };

  for (const position of statement.positions) {
    const priorBrl = priorPositions?.get(position.symbol) ?? ZERO;
    const country = countryLabel(position.country, position.symbol);
    report.bensDireitos.push({
      symbol: position.symbol,
      country,
      quantity: position.quantity,
      valueUsd: position.value,
      valueBrl: cents(position.value.times(endPtax)),
      priorBrl,
      isin: position.isin,
      description: discrimination({ country, symbol: position.symbol, quantity: position.quantity, isin: position.isin }),
    });
  }

  report.cashUsd = sum(statement.cashBalances.map((b) => b.endingCash));
  report.cashBrl = sum(statement.cashBalances.map((b) => cents(b.endingCash.times(endPtax))));

  for (const dividend of filtered.dividends) {
    const rate = ptax(dividend.date);
    const amountBrl = cents(dividend.amount.times(rate));
    report.dividends.push({
      symbol: dividend.symbol,
      date: dividend.date,
      amountUsd: dividend.amount,
      ptax: rate,
      amountBrl,
      description: dividend.description,
    });
    report.totalDividendsBrl = report.totalDividendsBrl.plus(amountBrl);
  }

  report.capitalGains = computeAverageCostGains(filtered.trades, ptax);
  report.totalCapitalGainBrl = sum(report.capitalGains.map((s) => s.gainBrl));

  const monthly = new Map();
  for (const sale of report.capitalGains) {
    const key = sale.date.slice(0, 7);
    monthly.set(key, (monthly.get(key) ?? ZERO).plus(sale.proceedsBrl));
  }
  for (const yearMonth of [...monthly.keys()].sort()) {
    const proceeds = monthly.get(yearMonth);
    report.monthlySales.push({ yearMonth, proceedsBrl: proceeds, needsDarf: proceeds.gt(DARF_THRESHOLD_BRL) });
  }

  const navUsd = totalPortfolioUsd(statement);
  const depositsUsd = sum(filtered.depositsWithdrawals.filter((d) => d.amount.gt(0)).map((d) => d.amount));
  const reasons = [];
  if (navUsd.gte(CBE_THRESHOLD_USD)) reasons.push(`NAV USD ${fmtUsNumber(navUsd)} ≥ USD 100.000`);
  if (depositsUsd.gte(CBE_THRESHOLD_USD)) reasons.push(`remessas USD ${fmtUsNumber(depositsUsd)} ≥ USD 100.000`);
  report.cbe = {
    navUsd,
    depositsUsd,
    cbeRequired: reasons.length > 0,
    reason: reasons.length ? reasons.join("; ") : "abaixo dos limites informativos",
  };

  report.unsupportedNotes = unsupportedNotes(statement, filtered, report);
  validate(statement, report, endPtax);
  return report;
}

const OPTION_CATEGORIES = new Set(["Equity and Index Options", "Warrants"]);

function symbolList(items) {
  return [...new Set(items.map((i) => i.symbol).filter(Boolean))].sort().join(", ");
}

/** Warnings for statement contents the calculations do not handle correctly. */
export function unsupportedNotes(statement, filtered, report) {
  const notes = [];
  const foreignTrades = filtered.trades.filter((t) => t.currency !== "USD");
  const foreignDividends = filtered.dividends.filter((d) => d.currency !== "USD");
  if (foreignTrades.length || foreignDividends.length) {
    const currencies = [...new Set([...foreignTrades, ...foreignDividends].map((i) => i.currency))].sort().join(", ");
    notes.push(
      `Operações em outras moedas (${currencies}): ${symbolList([...foreignTrades, ...foreignDividends])}. ` +
        "Esta ferramenta trata esses valores como se fossem em dólar, então compras, vendas, ganho e dividendos " +
        "desses ativos estão errados no relatório. Calcule-os à parte ou com um contador.",
    );
  }
  const options = [...statement.positions, ...filtered.trades].filter((i) => OPTION_CATEGORIES.has(i.assetCategory));
  if (options.length) {
    notes.push(
      `Opções ou warrants no extrato (${symbolList(options)}). A tributação de opções é diferente da de ações e ` +
        "não é tratada por esta ferramenta. Confira esses itens com um contador.",
    );
  }
  if (filtered.corporateActions.length) {
    notes.push(
      `Eventos corporativos no ano (desdobramentos, grupamentos, fusões etc.): ${symbolList(filtered.corporateActions)}. ` +
        "Eles não são considerados no custo médio. Confira a quantidade e o custo desses ativos.",
    );
  }
  const missing = report.capitalGains.filter((s) => s.missingCost);
  if (missing.length) {
    notes.push(
      `Vendas de ações compradas antes do período do extrato (${symbolList(missing)}). O custo dessas compras não ` +
        "está no extrato, então o custo ficou incompleto e o ganho aparece maior do que é. Use o custo de aquisição " +
        "da sua declaração anterior para corrigir.",
    );
  }
  return notes;
}

function validate(statement, report, endPtax) {
  const computedUsd = totalPortfolioUsd(statement);
  const ending = statement.changeInNav.endingValue;
  if (!ending.eq(0) && !computedUsd.eq(0)) {
    const diff = ending.minus(computedUsd).abs();
    if (diff.gt(1)) {
      report.validationNotes.push(
        `Posições + caixa (${fmtUsd(computedUsd)}) diferem do valor final da conta em "Change in NAV" ` +
          `(${fmtUsd(ending)}) em ${fmtUsd(diff)}.`,
      );
    }
  }
  if (!report.bensDireitos.length && report.cashBrl.eq(0)) {
    report.validationNotes.push("Nenhuma posição ou caixa encontrada no extrato.");
  }
  if (endPtax.lte(0)) {
    report.validationNotes.push("PTAX da data de fechamento inválida.");
  }
}

/** Values that next year's run needs as "31/12 do ano anterior". Same shape as the old CLI JSON. */
export function buildYearJson(report) {
  const positions = {};
  for (const item of report.bensDireitos) positions[item.symbol] = item.valueBrl.toFixed(2);
  return {
    ferramenta: "ibkr-ir",
    aviso: "Guarde este arquivo. Ele é necessário para gerar o relatório do próximo ano.",
    year: report.year,
    valuation_date: report.valuationDate,
    positions,
    cash_brl: report.cashBrl.toFixed(2),
  };
}

export class PriorYearError extends Error {}

/** Parse last year's JSON. Throws PriorYearError with a user-facing message when it does not fit. */
export function parsePriorYearJson(text, year) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new PriorYearError("O arquivo do ano anterior não é um JSON válido. Use o arquivo irpf-ANO.json gerado por esta ferramenta.");
  }
  if (!data || typeof data !== "object" || typeof data.positions !== "object" || data.positions === null) {
    throw new PriorYearError("O arquivo do ano anterior não tem o formato esperado (irpf-ANO.json gerado por esta ferramenta).");
  }
  if (data.year !== year - 1) {
    throw new PriorYearError(
      `O arquivo enviado é do ano ${data.year}, mas para o relatório de ${year} você precisa do arquivo de ${year - 1} (irpf-${year - 1}.json).`,
    );
  }
  const positions = new Map();
  for (const [symbol, value] of Object.entries(data.positions)) positions.set(symbol, dec(String(value)));
  return positions;
}

/** Prior-year values from last year's Activity Statement (valued at that statement's end date). */
export function priorFromStatement(priorStatement, year, ptax) {
  const date = statementEndDate(priorStatement, year - 1);
  const rate = ptax(date);
  const positions = new Map();
  for (const p of priorStatement.positions) positions.set(p.symbol, cents(p.value.times(rate)));
  return positions;
}
