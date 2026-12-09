// PTAX (USD/BRL selling rate) from the Banco Central do Brasil open data API.
// One request per run: the whole date range is fetched and each date maps to the
// latest bulletin on or before it (weekends/holidays fall back up to 10 days, like before).
import { dec } from "./decimal.js";

const PERIOD_URL =
  "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/" +
  "CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)" +
  "?@dataInicial='{start}'&@dataFinalCotacao='{end}'&$format=json&$select=cotacaoVenda,dataHoraCotacao";

const FALLBACK_DAYS = 10;

export class PtaxError extends Error {}

function toBcbDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${m}-${d}-${y}`;
}

function shiftDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Build a sync lookup from a list of { date, rate } bulletins (rate as string/number).
 * Throws PtaxError for dates with no bulletin in the previous FALLBACK_DAYS days.
 */
export function makePtaxLookup(bulletins) {
  const byDate = new Map();
  for (const { date, rate } of bulletins) byDate.set(date, dec(String(rate)));

  return (iso) => {
    let current = iso;
    for (let i = 0; i < FALLBACK_DAYS; i += 1) {
      const rate = byDate.get(current);
      if (rate) return rate;
      current = shiftDays(current, -1);
    }
    throw new PtaxError(`PTAX não encontrada para ${iso} (nem nos ${FALLBACK_DAYS} dias anteriores).`);
  };
}

/**
 * Fetch PTAX bulletins covering every date in `dates` and return a sync lookup.
 * @param {Iterable<string>} dates ISO dates
 * @param {typeof fetch} fetchImpl injectable for tests
 */
export async function fetchPtaxLookup(dates, fetchImpl = globalThis.fetch) {
  const sorted = [...dates].sort();
  if (!sorted.length) return makePtaxLookup([]);
  const start = shiftDays(sorted[0], -FALLBACK_DAYS);
  const end = sorted[sorted.length - 1];
  const url = PERIOD_URL.replace("{start}", toBcbDate(start)).replace("{end}", toBcbDate(end));

  let payload;
  try {
    const response = await fetchImpl(url, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
  } catch (err) {
    throw new PtaxError(
      "Não foi possível buscar as taxas PTAX no site do Banco Central. " +
        `Verifique sua conexão com a internet e tente novamente. (${err.message})`,
    );
  }

  // The period endpoint returns the closing bulletin of each business day.
  const bulletins = (payload.value ?? []).map((row) => ({
    date: String(row.dataHoraCotacao).slice(0, 10),
    rate: row.cotacaoVenda,
  }));
  const lookup = makePtaxLookup(bulletins);
  for (const d of sorted) lookup(d); // fail early, with a clear message
  return lookup;
}
