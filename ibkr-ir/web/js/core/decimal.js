// Decimal helpers on top of big.js. Money must never go through JS floats.
import Big from "../vendor/big.mjs";

// Python's decimal module keeps 28 significant digits; 28 decimal places on
// division is more than enough for average-cost math before rounding to cents.
Big.DP = 28;
// Python's Decimal.quantize defaults to banker's rounding (ROUND_HALF_EVEN).
Big.RM = Big.roundHalfEven;

export { Big };

export const ZERO = new Big(0);

export function dec(value) {
  return value instanceof Big ? value : new Big(value);
}

/** Parse an IBKR numeric cell ("1,234.50", "-", "") into a Big. */
export function parseDecimal(value) {
  const cleaned = String(value ?? "").trim().replace(/^"+|"+$/g, "");
  if (!cleaned || cleaned === "-") return ZERO;
  try {
    return new Big(cleaned.replace(/,/g, ""));
  } catch {
    throw new Error(`Valor numérico inválido no extrato: "${value}"`);
  }
}

/** Round to cents with half-even, like Decimal.quantize(Decimal("0.01")). */
export function cents(value) {
  return dec(value).round(2, Big.roundHalfEven);
}

export function sum(values) {
  return values.reduce((acc, v) => acc.plus(v), ZERO);
}

export function maxBig(a, b) {
  return a.gt(b) ? a : b;
}

/** Python Decimal str() equivalent for display (no exponent, trailing zeros trimmed). */
export function plain(value) {
  return dec(value).toFixed();
}

function groupThousands(intPart, sep) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

function formatFixed2(value, thousandsSep, decimalSep) {
  const fixed = dec(value).round(2, Big.roundHalfEven).toFixed(2);
  const negative = fixed.startsWith("-");
  const [intPart, fracPart] = fixed.replace("-", "").split(".");
  const body = `${groupThousands(intPart, thousandsSep)}${decimalSep}${fracPart}`;
  return negative && body !== `0${decimalSep}00` ? `-${body}` : body;
}

/** "R$ 1.234,56" */
export function fmtBrl(value) {
  return `R$ ${formatFixed2(value, ".", ",")}`;
}

/** "USD 1,234.56" */
export function fmtUsd(value) {
  return `USD ${formatFixed2(value, ",", ".")}`;
}

/** "1,234.56" (US grouping, used in the CBE reason text). */
export function fmtUsNumber(value) {
  return formatFixed2(value, ",", ".");
}
