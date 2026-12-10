// Exchange files → one sorted list of normalized BTC transactions.
//
// Each file's exchange is detected from its header row; the user can override it per file.
// Files from different exchanges can be sent together.

import { isBinanceHeader, parseBinanceFile } from "./binance.js";
import { isBipaHeader, parseBipaFile } from "./bipa.js";
import { parseCsv } from "./csv.js";
import { ImportError } from "./errors.js";

export const EXCHANGES = {
  binance: { id: "binance", name: "Binance", detect: isBinanceHeader, parse: parseBinanceFile },
  bipa: { id: "bipa", name: "Bipa", detect: isBipaHeader, parse: parseBipaFile },
};

export const exchangeName = (id) => EXCHANGES[id]?.name ?? id;

/** The exchange whose format matches the file's header row, or null. */
export function detectExchange(text) {
  const firstLine = parseCsv(String(text).split(/\r?\n/, 1)[0] ?? "")[0];
  if (!firstLine) return null;
  return Object.values(EXCHANGES).find((x) => x.detect(firstLine))?.id ?? null;
}

const SUPPORTED = Object.values(EXCHANGES)
  .map((x) => x.name)
  .join(" e da ");

/**
 * Parse and merge exports. Overlapping exports repeat rows, so a row that appears in more
 * than one file counts once. Inside a single file every row counts: two identical buys in
 * the same second are possible.
 *
 * @param {{ name: string, text: string }[]} files
 * @param {{ utcOffset?: number, exchanges?: Record<string, string>, exchange?: string }} opts
 *   exchanges: file name → exchange id chosen by the user; exchange: force one for every file.
 */
export function parseFiles(files, { utcOffset, exchanges = {}, exchange } = {}) {
  if (!files.length) throw new ImportError("Nenhum arquivo selecionado.");
  const counts = new Map(); // key → list of identical rows, from the file that had the most
  const perFile = [];
  for (const f of files) {
    const detected = detectExchange(f.text);
    const chosen = exchange ?? exchanges[f.name] ?? detected;
    if (!chosen) {
      if (!f.text.trim()) throw new ImportError(`O arquivo "${f.name}" está vazio.`);
      throw new ImportError(
        `Não reconhecemos o formato de "${f.name}". ` +
          `Aceitamos o histórico de transações da ${SUPPORTED}, em CSV, sem alterações.`,
      );
    }
    const parsed = EXCHANGES[chosen].parse(f.text, { name: f.name, utcOffset });
    perFile.push({
      name: f.name,
      exchange: chosen,
      detected,
      utcOffset: parsed.utcOffset,
      offsetSource: parsed.offsetSource,
      rows: parsed.rows.length,
    });
    const local = new Map();
    for (const tx of parsed.rows) {
      const key = `${tx.source}|${tx.ts}|${tx.rawOp}|${tx.btc.toFixed()}|${tx.account}`;
      const list = local.get(key) ?? [];
      list.push(tx);
      local.set(key, list);
    }
    for (const [key, list] of local) {
      const prev = counts.get(key);
      if (!prev || list.length > prev.length) counts.set(key, list);
    }
  }

  const all = [...counts.values()].flat();
  const totalRows = perFile.reduce((a, f) => a + f.rows, 0);
  if (!all.length) {
    throw new ImportError(
      "Nenhuma operação com BTC encontrada. Confira se o período do export inclui suas compras de bitcoin.",
    );
  }
  all.sort((a, b) => a.ts - b.ts || order(a) - order(b));
  all.forEach((tx, i) => (tx.id = `t${i}`));

  return {
    transactions: all.filter((t) => t.kind !== "unknown"),
    unknown: all.filter((t) => t.kind === "unknown"),
    files: perFile,
    sources: [...new Set(all.filter((t) => t.kind !== "unknown").map((t) => t.source))],
    duplicates: totalRows - all.length,
  };
}

/** Binance files only (kept for callers that know the format). */
export const parseBinanceFiles = (files, opts = {}) => parseFiles(files, { ...opts, exchange: "binance" });

// Within the same second, apply BTC coming in before BTC going out.
const order = (tx) => (tx.btc.gt(0) ? 0 : 1);
