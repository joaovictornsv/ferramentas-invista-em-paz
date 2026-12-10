// Bipa statement ("extrato") CSV → normalized BTC transactions.
//
// Columns: Ativo, E/S, Tipo_Transacao, Valor da operacao, Valor liquido da operacao,
// Qtd de ativo, Taxa (%), Taxa (Ativo), Taxa (Qtd de ativo), Cotacao (Reais), Origem, Destino, Data.
// Dates are "dd/mm/aaaa hh:mm:ss" in Brasília time.
//
// Unlike Binance, Bipa writes the BRL value of each buy and sale, so those rows carry
// `fiat: { BRL: Big }` and the portfolio uses it instead of the market price.
//
// Observed rows:
//   COMPRA         Entrada  CONTA_BANCARIA → CONTA_BITCOIN   BRL fee, already inside "Valor da operacao"
//   ENVIO_ONCHAIN  Saida    CONTA_BITCOIN → WALLET_EXTERNA   BTC fee, inside "Qtd de ativo"
//   SAQUE          Saida    CONTA_BITCOIN → WALLET_EXTERNA   BTC fee, inside "Qtd de ativo"
// Other types are classified by direction and by where the BTC came from or went to.

import { parseCsv } from "./csv.js";
import { Big } from "./decimal.js";
import { ImportError } from "./errors.js";

export const BIPA_UTC_OFFSET = -3;
const HOUR = 3_600_000;

/** "Valor da operação" → "valor da operacao": header names without accents, case or extra spaces. */
const norm = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s_]+/g, " ")
    .trim();

const COLUMNS = {
  asset: "ativo",
  dir: "e/s",
  type: "tipo transacao",
  gross: "valor da operacao",
  net: "valor liquido da operacao",
  qty: "qtd de ativo",
  feeAsset: "taxa (ativo)",
  feeQty: "taxa (qtd de ativo)",
  from: "origem",
  to: "destino",
  date: "data",
};
const REQUIRED = ["asset", "dir", "type", "qty", "date"];

function detectColumns(header) {
  const clean = header.map(norm);
  const idx = {};
  for (const [key, name] of Object.entries(COLUMNS)) idx[key] = clean.indexOf(name);
  return REQUIRED.every((k) => idx[k] >= 0) ? idx : null;
}

/** True when the header row looks like a Bipa statement. */
export function isBipaHeader(header) {
  return detectColumns(header) != null;
}

/** "1000.00", "1.000,00" or "1000,00" → Big. */
function parseAmount(text) {
  let t = String(text ?? "").trim().replace(/\s/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  return new Big(t);
}

/** "15/11/2026 13:45:19" → { ts, localTime: "2026-11-15 13:45:19" }, or null. */
export function parseBipaTime(text, offsetHours) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(text).trim());
  if (!m) return null;
  const [, d, mo, y, h, mi, s] = m;
  const ts = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s || 0)) - offsetHours * HOUR;
  const p = (v) => String(v || 0).padStart(2, "0");
  return { ts, localTime: `${y}-${p(mo)}-${p(d)} ${p(h)}:${p(mi)}:${p(s)}` };
}

const OUT_TYPES = /ENVIO|SAQUE|TRANSFER|PAGAMENTO/;
const IN_TYPES = /DEPOSITO|RECEB|TRANSFER/;
const EXTERNAL = /EXTERN|WALLET|CARTEIRA|LIGHTNING|ONCHAIN/;

function classify(dir, type, from, to) {
  if (type.includes("COMPRA")) return dir === "in" ? "buy" : "unknown";
  if (type.includes("VENDA")) return dir === "out" ? "sell" : "unknown";
  if (dir === "out" && (OUT_TYPES.test(type) || EXTERNAL.test(to))) return "withdraw";
  if (dir === "in" && (IN_TYPES.test(type) || EXTERNAL.test(from))) return "deposit";
  return "unknown";
}

/**
 * Parse one Bipa statement.
 * @param {string} text file contents
 * @param {{ name?: string, utcOffset?: number }} opts
 * @returns {{ rows: object[], utcOffset: number, offsetSource: "default"|"override" }}
 */
export function parseBipaFile(text, { name = "", utcOffset } = {}) {
  const rows = parseCsv(text);
  if (!rows.length) throw new ImportError(name ? `O arquivo "${name}" está vazio.` : "O arquivo está vazio.");
  const idx = detectColumns(rows[0]);
  if (!idx) {
    throw new ImportError(
      `${name ? `"${name}" n` : "N"}ão parece ser o extrato da Bipa. ` +
        "Esperávamos as colunas Ativo, E/S, Tipo_Transacao, Qtd de ativo e Data.",
    );
  }
  const offset = utcOffset ?? BIPA_UTC_OFFSET;
  const offsetSource = utcOffset == null ? "default" : "override";
  const cell = (r, key) => (idx[key] >= 0 ? (r[idx[key]] || "").trim() : "");

  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (cell(r, "asset").toUpperCase() !== "BTC") continue;
    const rawTime = cell(r, "date");
    const time = parseBipaTime(rawTime, offset);
    if (!time) throw new ImportError(`Data inválida na linha ${i + 1}: "${rawTime}".`);
    const amount = (key) => {
      const v = cell(r, key);
      if (!v) return null;
      try {
        return parseAmount(v);
      } catch {
        throw new ImportError(`Valor inválido na linha ${i + 1}: "${v}".`);
      }
    };
    const qty = amount("qty")?.abs();
    if (!qty) throw new ImportError(`Quantidade inválida na linha ${i + 1}.`);
    if (qty.eq(0)) continue;

    const dir = norm(cell(r, "dir")).startsWith("s") ? "out" : "in";
    const rawOp = cell(r, "type");
    const type = rawOp.toUpperCase();
    const from = cell(r, "from").toUpperCase();
    const to = cell(r, "to").toUpperCase();
    const kind = classify(dir, type, from, to);
    const base = { ts: time.ts, localTime: time.localTime, utcOffset: offset, rawOp, account: "", source: "bipa" };

    // What you paid on a buy (fee included) and what you received on a sale (fee taken out).
    let fiat;
    const brl = kind === "buy" ? amount("gross") : kind === "sell" ? (amount("net") ?? amount("gross")) : null;
    if (brl && brl.gt(0)) fiat = { BRL: brl };

    // On a transfer out, the BTC network fee is part of "Qtd de ativo": it leaves the
    // account but never reaches your wallet.
    const feeBtc = cell(r, "feeAsset").toUpperCase() === "BTC" ? amount("feeQty")?.abs() : null;
    if (kind === "withdraw" && feeBtc && feeBtc.gt(0) && feeBtc.lt(qty)) {
      out.push({ ...base, kind, btc: qty.minus(feeBtc).neg() });
      out.push({ ...base, kind: "fee", btc: feeBtc.neg(), rawOp: `${rawOp} (taxa)` });
      continue;
    }
    out.push({ ...base, kind, btc: dir === "out" ? qty.neg() : qty, ...(fiat ? { fiat } : {}) });
  }
  return { rows: out, utcOffset: offset, offsetSource };
}
