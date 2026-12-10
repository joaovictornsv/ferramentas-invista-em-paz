// Decimal helpers on top of big.js. Money and BTC amounts never go through JS floats.
import Big from "../vendor/big.mjs";

// 28 decimal places on division is plenty for average-cost math before rounding.
Big.DP = 28;
Big.RM = Big.roundHalfEven;

export { Big };

export const ZERO = new Big(0);
export const SATS_PER_BTC = new Big(100_000_000);

export function dec(value) {
  return value instanceof Big ? value : new Big(value);
}

export function sum(values) {
  return values.reduce((acc, v) => acc.plus(v), ZERO);
}

function groupThousands(intPart, sep) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/** Fixed decimals with half-even rounding and the given separators. "-0,00" becomes "0,00". */
export function formatNumber(value, decimals, { thousands = ".", decimal = ",", sign = false } = {}) {
  const fixed = dec(value).round(decimals, Big.roundHalfEven).toFixed(decimals);
  const negative = fixed.startsWith("-");
  const [intPart, fracPart] = fixed.replace("-", "").split(".");
  const body = groupThousands(intPart, thousands) + (fracPart ? decimal + fracPart : "");
  const isZero = /^[0.,]*$/.test(body);
  if (negative && !isZero) return "−" + body;
  if (sign && !isZero) return "+" + body;
  return body;
}

export const CURRENCIES = {
  BRL: { symbol: "R$", thousands: ".", decimal: "," },
  USD: { symbol: "US$", thousands: ".", decimal: "," },
};

/** "R$ 1.234,56" / "US$ 1.234,56". The page is pt-BR, so USD also uses pt-BR separators. */
export function fmtMoney(value, currency, { decimals = 2, sign = false } = {}) {
  const { symbol, thousands, decimal } = CURRENCIES[currency];
  const n = formatNumber(value, decimals, { thousands, decimal, sign });
  const neg = n.startsWith("−") || n.startsWith("+");
  return neg ? `${n[0]}${symbol} ${n.slice(1)}` : `${symbol} ${n}`;
}

/** "0,01234567" */
export function fmtBtc(value, { sign = false } = {}) {
  return formatNumber(value, 8, { sign });
}

/** "1.234.567 sats" */
export function fmtSats(value) {
  return `${formatNumber(dec(value).times(SATS_PER_BTC), 0)} sats`;
}

/** Ratio → "+12,3%". */
export function fmtPct(ratio, { decimals = 1 } = {}) {
  if (ratio == null) return "—";
  return `${formatNumber(dec(ratio).times(100), decimals, { sign: true })}%`;
}

/** a / b − 1, or null when b is zero. */
export function change(a, b) {
  const B = dec(b);
  if (B.eq(0)) return null;
  return dec(a).div(B).minus(1);
}
