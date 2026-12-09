// Parse an IBKR Activity Statement CSV into plain objects.
// Dates are ISO strings ("2025-03-15"); amounts are Big decimals.
import { parseCsv } from "./csv.js";
import { Big, ZERO, parseDecimal } from "./decimal.js";

const STOCK_CATEGORIES = new Set(["Stocks", "Equity and Index Options", "Warrants", "REITs"]);
const FX_TOTAL_CURRENCIES = new Set(["EUR", "GBP", "SEK", "CHF", "CAD", "AUD", "JPY"]);

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

export class StatementError extends Error {}

function clean(value) {
  return String(value ?? "").trim().replace(/^"+|"+$/g, "");
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function isoDate(year, month, day) {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Parse IBKR date/time strings like "2025-03-15, 10:30:00" or "2025-03-15". Returns ISO or null. */
export function parseIbkrDate(value) {
  const datePart = clean(value).split(",")[0].trim();
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(datePart);
  if (!m) return null;
  return isoDate(Number(m[1]), Number(m[2]), Number(m[3]));
}

function parseLongDate(text) {
  const m = /^([A-Za-z]+) (\d{1,2}), (\d{4})$/.exec(text.trim());
  if (!m) return null;
  const name = m[1].toLowerCase();
  let month = MONTHS.indexOf(name) + 1;
  if (!month) month = MONTHS.findIndex((full) => full.slice(0, 3) === name) + 1;
  if (!month) return null;
  return isoDate(Number(m[3]), month, Number(m[2]));
}

function parsePeriod(text) {
  const m = /([A-Za-z]+ \d{1,2}, \d{4})\s*-\s*([A-Za-z]+ \d{1,2}, \d{4})/.exec(text);
  if (!m) return [null, null];
  return [parseLongDate(m[1]), parseLongDate(m[2])];
}

function splitSections(rows) {
  const sections = new Map();
  for (const row of rows) {
    const name = clean(row[0]);
    if (!sections.has(name)) sections.set(name, []);
    sections.get(name).push(row);
  }
  return sections;
}

function headerMap(sectionRows) {
  for (const row of sectionRows) {
    if (row.length >= 2 && row[1] === "Header") {
      const map = new Map();
      row.forEach((col, i) => map.set(col.trim(), i));
      return map;
    }
  }
  return new Map();
}

function get(row, header, col, fallback = "") {
  const idx = header.get(col);
  if (idx === undefined || idx >= row.length) return fallback;
  return clean(row[idx]);
}

function dataRows(sectionRows) {
  return sectionRows.filter((row) => row.length >= 2 && row[1] === "Data");
}

function parseMeta(sectionRows) {
  const meta = { periodStart: null, periodEnd: null, baseCurrency: "USD", accountId: null };
  for (const row of sectionRows) {
    if (row.length < 4 || row[1] !== "Data") continue;
    const field = row[2].trim();
    const value = clean(row[3]);
    if (field === "Period") {
      [meta.periodStart, meta.periodEnd] = parsePeriod(value);
    } else if (field === "Base Currency") {
      meta.baseCurrency = value || meta.baseCurrency;
    } else if (["Account", "Account ID", "ClientAccountID"].includes(field)) {
      meta.accountId = value;
    }
  }
  return meta;
}

function parseOpenPositions(sectionRows) {
  const header = headerMap(sectionRows);
  const positions = [];
  for (const row of dataRows(sectionRows)) {
    const discriminator = get(row, header, "DataDiscriminator");
    const assetCategory = get(row, header, "Asset Category");
    if (discriminator !== "" && discriminator !== "Summary") continue;
    if (!STOCK_CATEGORIES.has(assetCategory)) continue;
    const symbol = get(row, header, "Symbol");
    if (!symbol || symbol === "Total") continue;
    const quantity = parseDecimal(get(row, header, "Quantity"));
    if (quantity.eq(0)) continue;
    positions.push({
      symbol,
      quantity,
      closePrice: parseDecimal(get(row, header, "Close Price")),
      value: parseDecimal(get(row, header, "Value")),
      currency: get(row, header, "Currency", "USD"),
      assetCategory,
      costBasis: parseDecimal(get(row, header, "Cost Basis")),
      country: "",
      isin: "",
    });
  }
  return positions;
}

function parseForexBalances(sectionRows) {
  const header = headerMap(sectionRows);
  const balances = [];
  for (const row of dataRows(sectionRows)) {
    const assetCategory = get(row, header, "Asset Category");
    if (assetCategory === "Total" || assetCategory === "") continue;
    const description = get(row, header, "Description");
    const quantity = parseDecimal(get(row, header, "Quantity"));
    const valueUsd = parseDecimal(get(row, header, "Value in USD"));
    if (description.toUpperCase() === "USD") {
      balances.push({ currency: "USD", endingCash: quantity, description: "" });
    } else if (!valueUsd.eq(0)) {
      balances.push({ currency: description, endingCash: valueUsd, description: `Forex ${description}` });
    }
  }
  return balances;
}

/** FX rates to USD from Forex Balances close prices and Open Positions currency totals. */
function parseFxRates(forexRows, positionRows) {
  const rates = new Map([["USD", new Big(1)]]);
  const header = headerMap(forexRows);
  for (const row of dataRows(forexRows)) {
    const description = get(row, header, "Description");
    const close = get(row, header, "Close Price");
    if (description && close && description.toUpperCase() !== "USD") {
      rates.set(description, parseDecimal(close));
    }
  }

  const posHeader = headerMap(positionRows);
  let pendingCcy = null;
  let pendingValue = null;
  for (const row of positionRows) {
    if (row.length < 2 || row[1] !== "Total") continue;
    if (get(row, posHeader, "Asset Category") !== "Stocks") continue;
    const currency = get(row, posHeader, "Currency");
    const value = parseDecimal(get(row, posHeader, "Value"));
    if (FX_TOTAL_CURRENCIES.has(currency)) {
      pendingCcy = currency;
      pendingValue = value;
    } else if (currency === "USD" && pendingCcy && pendingValue && !pendingValue.eq(0)) {
      rates.set(pendingCcy, value.div(pendingValue));
      pendingCcy = null;
      pendingValue = null;
    }
  }
  return rates;
}

function convertPositionsToUsd(positions, fxRates) {
  for (const position of positions) {
    if (position.currency === "USD") continue;
    const rate = fxRates.get(position.currency);
    if (rate && !rate.eq(0)) {
      position.value = position.value.times(rate).round(6, Big.roundHalfEven);
    }
  }
}

function parseCashReport(sectionRows) {
  const balances = [];
  for (const row of sectionRows) {
    if (row.length < 5 || row[1] !== "Data") continue;
    if (row[2].trim() !== "Ending Cash") continue;
    const currency = row[3].trim();
    if (!currency || currency === "Base Currency Summary") continue;
    balances.push({ currency, endingCash: parseDecimal(row[4]), description: "" });
  }
  return balances;
}

function parseTrades(sectionRows) {
  const header = headerMap(sectionRows);
  const trades = [];
  for (const row of dataRows(sectionRows)) {
    if (get(row, header, "DataDiscriminator") !== "Order") continue;
    const assetCategory = get(row, header, "Asset Category");
    if (!STOCK_CATEGORIES.has(assetCategory)) continue;
    const symbol = get(row, header, "Symbol");
    const dtStr = get(row, header, "Date/Time");
    if (!symbol || !dtStr) continue;
    const date = parseIbkrDate(dtStr);
    if (!date) continue;
    trades.push({
      symbol,
      date,
      quantity: parseDecimal(get(row, header, "Quantity")),
      price: parseDecimal(get(row, header, "T. Price")),
      proceeds: parseDecimal(get(row, header, "Proceeds")),
      commission: parseDecimal(get(row, header, "Comm/Fee")),
      basis: parseDecimal(get(row, header, "Basis")),
      realizedPl: parseDecimal(get(row, header, "Realized P/L")),
      currency: get(row, header, "Currency", "USD"),
      assetCategory,
      code: get(row, header, "Code"),
    });
  }
  return trades;
}

function extractSymbol(description) {
  if (!description) return "";
  const token = description.split("(")[0].trim();
  return token ? token.split(/\s+/)[0] : "";
}

function parseCashEvents(sectionRows) {
  const header = headerMap(sectionRows);
  const items = [];
  for (const row of dataRows(sectionRows)) {
    const dtStr = get(row, header, "Date");
    const amountStr = get(row, header, "Amount");
    if (!dtStr || !amountStr) continue;
    const date = parseIbkrDate(dtStr);
    if (!date) continue;
    const description = get(row, header, "Description");
    items.push({
      symbol: extractSymbol(description),
      date,
      amount: parseDecimal(amountStr),
      currency: get(row, header, "Currency", "USD"),
      description,
    });
  }
  return items;
}

function parseDeposits(sectionRows) {
  const header = headerMap(sectionRows);
  const items = [];
  for (const row of dataRows(sectionRows)) {
    const dtStr = get(row, header, "Date", get(row, header, "Settle Date"));
    const amountStr = get(row, header, "Amount");
    if (!dtStr || !amountStr) continue;
    const date = parseIbkrDate(dtStr);
    if (!date) continue;
    items.push({
      date,
      amount: parseDecimal(amountStr),
      currency: get(row, header, "Currency", "USD"),
      description: get(row, header, "Description"),
    });
  }
  return items;
}

function parseInstruments(sectionRows) {
  const header = headerMap(sectionRows);
  const instruments = new Map();
  for (const row of dataRows(sectionRows)) {
    const symbol = get(row, header, "Symbol");
    if (!symbol) continue;
    instruments.set(symbol, {
      symbol,
      description: get(row, header, "Description"),
      isin: get(row, header, "Security ID", get(row, header, "ISIN")),
      assetCategory: get(row, header, "Asset Category"),
      country: get(row, header, "Country", get(row, header, "Listing Exchange")),
    });
  }
  return instruments;
}

function parseCorporateActions(sectionRows) {
  const header = headerMap(sectionRows);
  const items = [];
  for (const row of dataRows(sectionRows)) {
    const description = get(row, header, "Description");
    const dtStr = get(row, header, "Date/Time", get(row, header, "Report Date"));
    const date = dtStr ? parseIbkrDate(dtStr) : null;
    if (!description || !date) continue;
    items.push({ symbol: extractSymbol(description), date, description });
  }
  return items;
}

function parseNav(sectionRows) {
  const header = headerMap(sectionRows);
  const nav = { priorTotal: ZERO, currentTotal: ZERO, change: ZERO, cash: ZERO, stock: ZERO, dividendAccruals: ZERO };
  for (const row of dataRows(sectionRows)) {
    const assetClass = get(row, header, "Asset Class").toLowerCase();
    const current = parseDecimal(get(row, header, "Current Total"));
    if (assetClass === "total") {
      nav.priorTotal = parseDecimal(get(row, header, "Prior Total"));
      nav.currentTotal = current;
      nav.change = parseDecimal(get(row, header, "Change"));
    } else if (assetClass === "cash") {
      nav.cash = current;
    } else if (assetClass === "stock") {
      nav.stock = current;
    } else if (assetClass === "dividend accruals") {
      nav.dividendAccruals = current;
    }
  }
  return nav;
}

function parseChangeInNav(sectionRows) {
  const header = headerMap(sectionRows);
  const change = { startingValue: ZERO, endingValue: ZERO, change: ZERO };
  for (const row of dataRows(sectionRows)) {
    const fieldName = get(row, header, "Field Name", get(row, header, "Header"));
    const fieldValue = () => parseDecimal(get(row, header, "Field Value", row[row.length - 1]));
    if (fieldName === "" || fieldName === "Header") {
      // Some statements use a single summary row
      const starting = parseDecimal(get(row, header, "Starting Value"));
      const ending = parseDecimal(get(row, header, "Ending Value"));
      if (!starting.eq(0) || !ending.eq(0)) {
        change.startingValue = starting;
        change.endingValue = ending;
        change.change = parseDecimal(get(row, header, "Change"));
      }
      continue;
    }
    if (fieldName === "Starting Value") change.startingValue = fieldValue();
    else if (fieldName === "Ending Value") change.endingValue = fieldValue();
    else if (fieldName === "Change") change.change = fieldValue();
  }
  return change;
}

function looksLikeActivityStatement(sections) {
  return ["Statement", "Open Positions", "Net Asset Value", "Trades"].some((name) => sections.has(name));
}

/** Parse the text of an IBKR Activity Statement CSV. */
export function parseStatement(text) {
  const rows = parseCsv(text);
  const sections = splitSections(rows);

  if (!looksLikeActivityStatement(sections)) {
    throw new StatementError(
      "Este arquivo não parece ser um Activity Statement da IBKR em CSV. " +
        "Confira se você exportou o extrato de atividades (Activity), não o \"Transactions\" nem o PDF.",
    );
  }

  const statement = {
    meta: sections.has("Statement")
      ? parseMeta(sections.get("Statement"))
      : { periodStart: null, periodEnd: null, baseCurrency: "USD", accountId: null },
    positions: [],
    cashBalances: [],
    trades: [],
    dividends: [],
    withholdingTaxes: [],
    depositsWithdrawals: [],
    corporateActions: [],
    instruments: new Map(),
    nav: parseNav(sections.get("Net Asset Value") ?? []),
    changeInNav: parseChangeInNav(sections.get("Change in NAV") ?? []),
  };

  if (sections.has("Open Positions")) {
    statement.positions = parseOpenPositions(sections.get("Open Positions"));
    const fxRates = parseFxRates(sections.get("Forex Balances") ?? [], sections.get("Open Positions"));
    convertPositionsToUsd(statement.positions, fxRates);
  }

  const forex = parseForexBalances(sections.get("Forex Balances") ?? []);
  const cashReport = parseCashReport(sections.get("Cash Report") ?? []);
  statement.cashBalances = forex.length ? forex : cashReport;

  if (sections.has("Trades")) statement.trades = parseTrades(sections.get("Trades"));
  if (sections.has("Dividends")) statement.dividends = parseCashEvents(sections.get("Dividends"));
  if (sections.has("Withholding Tax")) statement.withholdingTaxes = parseCashEvents(sections.get("Withholding Tax"));
  if (sections.has("Deposits & Withdrawals")) {
    statement.depositsWithdrawals = parseDeposits(sections.get("Deposits & Withdrawals"));
  }
  if (sections.has("Corporate Actions")) {
    statement.corporateActions = parseCorporateActions(sections.get("Corporate Actions"));
  }
  if (sections.has("Financial Instrument Information")) {
    statement.instruments = parseInstruments(sections.get("Financial Instrument Information"));
  }

  for (const position of statement.positions) {
    const info = statement.instruments.get(position.symbol);
    if (!info) continue;
    position.isin = info.isin || position.isin;
    position.country = info.country || position.country;
  }
  return statement;
}

export function yearOf(isoDate) {
  return Number(isoDate.slice(0, 4));
}

/** Copy with trades/dividends/taxes/deposits limited to one calendar year. */
export function filterByYear(statement, year) {
  const inYear = (item) => yearOf(item.date) === year;
  return {
    ...statement,
    trades: statement.trades.filter(inYear),
    dividends: statement.dividends.filter(inYear),
    withholdingTaxes: statement.withholdingTaxes.filter(inYear),
    depositsWithdrawals: statement.depositsWithdrawals.filter(inYear),
    corporateActions: (statement.corporateActions ?? []).filter(inYear),
  };
}
