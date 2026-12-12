// Binance "Transaction History" CSV → normalized BTC transactions.
//
// Columns (pt-BR export): ID do Usuário, Tempo, Conta, Operação, Moeda, Alterar, Observação.
// The English export (User_ID, UTC_Time, Account, Operation, Coin, Change, Remark) is also
// accepted; its times are already in UTC.
//
// The user ID and the remark are never read into the result.

import { parseCsv } from "./csv.js";
import { Big } from "./decimal.js";
import { ImportError } from "./errors.js";

export const DEFAULT_UTC_OFFSET = -3;
const HOUR = 3_600_000;

const COLUMNS = {
  pt: { time: "Tempo", account: "Conta", op: "Operação", coin: "Moeda", amount: "Alterar" },
  en: { time: "UTC_Time", account: "Account", op: "Operation", coin: "Coin", amount: "Change" },
};

/**
 * Operations we understand, by sign of the BTC change.
 * buy: adds BTC and cost. sell: removes BTC at average cost, realizes profit.
 * deposit: external BTC in (a buy by default). withdraw: BTC out to the user's own wallet.
 */
const KINDS = {
  "Buy Crypto With Fiat": { "+": "buy" },
  "Binance Convert": { "+": "buy", "-": "sell" },
  "Sell Crypto to Fiat": { "-": "sell" },
  Deposit: { "+": "deposit" },
  Withdraw: { "-": "withdraw" },
};

/** Read the timezone from a file name like "...(UTC-3).csv". Returns hours, or null. */
export function offsetFromFileName(name) {
  const m = /\(UTC\s*([+\-−])\s*(\d{1,2})(?::?(\d{2}))?\)/i.exec(name || "");
  if (!m) return null;
  const hours = Number(m[2]) + (m[3] ? Number(m[3]) / 60 : 0);
  return m[1] === "+" ? hours : -hours;
}

/** "2026-03-10 12:34:31" (or "26-03-10 ...") in the given UTC offset → epoch ms. */
export function parseLocalTime(text, offsetHours) {
  const m = /^(\d{2}|\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(text).trim());
  if (!m) return null;
  const year = m[1].length === 2 ? 2000 + Number(m[1]) : Number(m[1]);
  const utc = Date.UTC(year, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0));
  return utc - offsetHours * HOUR;
}

function normalizeLocal(text) {
  const m = /^(\d{2}|\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(text).trim());
  const p = (v) => String(v || 0).padStart(2, "0");
  const year = m[1].length === 2 ? `20${m[1]}` : m[1];
  return `${year}-${p(m[2])}-${p(m[3])} ${p(m[4])}:${p(m[5])}:${p(m[6])}`;
}

/** True when the header row looks like a Binance Transaction History export. */
export function isBinanceHeader(header) {
  return detectColumns(header) != null;
}

function detectColumns(header) {
  const clean = header.map((h) => h.trim());
  for (const [lang, cols] of Object.entries(COLUMNS)) {
    const idx = {};
    for (const [key, name] of Object.entries(cols)) idx[key] = clean.indexOf(name);
    if (idx.time >= 0 && idx.op >= 0 && idx.coin >= 0 && idx.amount >= 0) return { lang, idx };
  }
  return null;
}

/**
 * Parse one Binance CSV file.
 * @param {string} text file contents
 * @param {{ name?: string, utcOffset?: number }} opts utcOffset overrides the one in the file name
 * @returns {{ rows: object[], utcOffset: number, offsetSource: "file"|"default"|"override"|"utc" }}
 */
export function parseBinanceFile(text, { name = "", utcOffset } = {}) {
  const rows = parseCsv(text);
  if (!rows.length) throw new ImportError(name ? `O arquivo "${name}" está vazio.` : "O arquivo está vazio.");
  const cols = detectColumns(rows[0]);
  if (!cols) {
    throw new ImportError(
      `${name ? `"${name}" n` : "N"}ão parece ser o Histórico de Transações da Binance. ` +
        "Esperávamos as colunas Tempo, Operação, Moeda e Alterar.",
    );
  }

  let offset;
  let offsetSource;
  if (cols.lang === "en") {
    offset = 0;
    offsetSource = "utc";
  } else if (utcOffset != null) {
    offset = utcOffset;
    offsetSource = "override";
  } else {
    const fromName = offsetFromFileName(name);
    offset = fromName ?? DEFAULT_UTC_OFFSET;
    offsetSource = fromName == null ? "default" : "file";
  }

  const { idx } = cols;
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if ((r[idx.coin] || "").trim() !== "BTC") continue;
    const rawTime = (r[idx.time] || "").trim();
    const ts = parseLocalTime(rawTime, offset);
    if (ts == null) throw new ImportError(`Data inválida na linha ${i + 1}: "${rawTime}".`);
    let btc;
    try {
      btc = new Big((r[idx.amount] || "").trim());
    } catch {
      throw new ImportError(`Quantidade inválida na linha ${i + 1}: "${r[idx.amount]}".`);
    }
    if (btc.eq(0)) continue;
    const rawOp = (r[idx.op] || "").trim();
    const kind = KINDS[rawOp]?.[btc.gt(0) ? "+" : "-"] ?? "unknown";
    out.push({
      ts,
      // Shown to the user in the file's own timezone, as Binance wrote it.
      localTime: normalizeLocal(rawTime),
      utcOffset: offset,
      kind,
      btc,
      rawOp,
      account: idx.account >= 0 ? (r[idx.account] || "").trim() : "",
      source: "binance",
    });
  }
  return { rows: out, utcOffset: offset, offsetSource };
}
