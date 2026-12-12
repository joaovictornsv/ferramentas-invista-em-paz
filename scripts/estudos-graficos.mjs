#!/usr/bin/env node
// Builds the static SVG charts of the study pages from estudos/_dados/*.json.
// Run by hand after changing the data: node scripts/estudos-graficos.mjs
// The SVGs are committed; the deploy only copies them. No dependencies.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dados = (f) => JSON.parse(readFileSync(join(root, "estudos/_dados", f), "utf8"));
const out = (f, svg) => {
  writeFileSync(join(root, "estudos/img", f), svg);
  console.log("estudos/img/" + f);
};

// Colours follow site/css/site.css: Brazil in the accent green, the US in the sun yellow.
const C = {
  ink: "#15201c",
  muted: "#55605b",
  line: "#dcd9cf",
  grid: "#ebe8df",
  br: "#1f4d3f",
  brLight: "#8db5a4",
  us: "#d39b1c",
  usLight: "#f2c14e",
  usPale: "#f8e2a8",
  other: "#9aa39e",
  baixo: "#1f4d3f",
  atencao: "#d39b1c",
  alto: "#c4622d",
  incompativel: "#8f2d2d",
};
const FONT = "Archivo, ui-sans-serif, system-ui, sans-serif";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pct = (x, d = 1) => (x * 100).toFixed(d).replace(".", ",") + "%";
const pctN = (x, d = 1) => x.toFixed(d).replace(".", ",") + "%";

function svg(w, h, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" font-family="${FONT}">
<title>${esc(title)}</title>
<rect width="${w}" height="${h}" fill="#ffffff"/>
${body}
</svg>
`;
}

const text = (x, y, s, o = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.size ?? 15}" fill="${o.fill ?? C.ink}"${o.anchor ? ` text-anchor="${o.anchor}"` : ""}${o.weight ? ` font-weight="${o.weight}"` : ""}>${esc(s)}</text>`;
const rect = (x, y, w, h, fill, extra = "") =>
  `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" fill="${fill}"${extra}/>`;
const line = (x1, y1, x2, y2, stroke, extra = "") =>
  `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}"${extra}/>`;

function legend(items, x, y) {
  let s = "";
  let cx = x;
  for (const it of items) {
    if (it.dash) s += line(cx, y - 5, cx + 18, y - 5, it.color, ` stroke-width="2.5" stroke-dasharray="5 4"`);
    else if (it.line) s += line(cx, y - 5, cx + 18, y - 5, it.color, ` stroke-width="3"`);
    else s += rect(cx, y - 12, 14, 14, it.color, it.stroke ? ` stroke="${it.stroke}"` : "");
    s += text(cx + 22, y, it.label, { size: 14, fill: C.muted });
    cx += 30 + it.label.length * 7.6;
  }
  return s;
}

// Vertical grouped bars. groups: [{label, values: [number|null]}], series: [{label, color}]
function groupedBars({ title, groups, series, max, step, w = 640, h = 380, fmt = pctN, refs = [] }) {
  const m = { t: 56, r: 16, b: 44, l: 48 };
  const pw = w - m.l - m.r;
  const ph = h - m.t - m.b;
  const y = (v) => m.t + ph - (v / max) * ph;
  let b = legend(series.map((s) => ({ label: s.label, color: s.color, stroke: s.stroke })).concat(refs.map((r) => ({ label: r.label, color: r.color, dash: true }))), m.l, 24);
  for (let v = 0; v <= max + 1e-9; v += step) {
    b += line(m.l, y(v), w - m.r, y(v), v === 0 ? C.line : C.grid);
    b += text(m.l - 8, y(v) + 5, pctN(v, 0), { size: 13, fill: C.muted, anchor: "end" });
  }
  const gw = pw / groups.length;
  const bw = Math.min(44, (gw - 24) / series.length);
  groups.forEach((g, gi) => {
    const gx = m.l + gi * gw + (gw - bw * series.length) / 2;
    g.values.forEach((v, si) => {
      if (v == null) return;
      const x = gx + si * bw;
      const s = series[si];
      b += rect(x + 2, y(Math.max(v, 0)), bw - 4, Math.abs(y(v) - y(0)), s.color, s.stroke ? ` stroke="${s.stroke}"` : "");
      b += text(x + bw / 2, y(Math.max(v, 0)) - 6, fmt(v), { size: 13, anchor: "middle", weight: 600 });
    });
    b += text(m.l + gi * gw + gw / 2, h - m.b + 24, g.label, { size: 14, anchor: "middle", fill: C.muted });
  });
  for (const r of refs) b += line(m.l, y(r.value), w - m.r, y(r.value), r.color, ` stroke-width="2" stroke-dasharray="6 5"`);
  return svg(w, h, title, b);
}

// Horizontal bars, one row per item. items: [{label, value, color}]
function hBars({ title, items, min, max, step, w = 560, rowH = 26, refs = [], note }) {
  const m = { t: refs.length ? 46 : 16, r: 64, b: note ? 50 : 30, l: 132 };
  const h = m.t + items.length * rowH + m.b;
  const pw = w - m.l - m.r;
  const x = (v) => m.l + ((v - min) / (max - min)) * pw;
  let b = refs.length ? legend(refs.map((r) => ({ label: r.label, color: r.color, dash: true })), m.l, 22) : "";
  for (let v = min; v <= max + 1e-9; v += step) {
    b += line(x(v), m.t - 4, x(v), h - m.b, v === 0 ? C.line : C.grid);
    b += text(x(v), h - m.b + 18, pctN(v, 0), { size: 12, fill: C.muted, anchor: "middle" });
  }
  items.forEach((it, i) => {
    const yy = m.t + i * rowH;
    const x0 = x(Math.min(0, it.value));
    const x1 = x(Math.max(0, it.value));
    b += text(m.l - 8, yy + rowH / 2 + 5, it.label, { size: 14, anchor: "end" });
    b += rect(x0, yy + 4, x1 - x0, rowH - 8, it.color);
    // Negative values: the label goes right of zero, so it never runs into the row name.
    b += text(x1 + 6, yy + rowH / 2 + 5, pctN(it.value), { size: 13, weight: 600 });
  });
  for (const r of refs) b += line(x(r.value), m.t - 4, x(r.value), h - m.b, r.color, ` stroke-width="2" stroke-dasharray="5 4"`);
  if (note) b += text(m.l, h - 4, note, { size: 12, fill: C.muted });
  return svg(w, h, title, b);
}

// Monthly lines. series: [{label, color, values: number[] (same length as months)}]
function lines({ title, months, series, log, yTicks, yFmt, w = 640, h = 340, endLabels = true, dash = [] }) {
  const m = { t: 44, r: endLabels ? 104 : 20, b: 34, l: 72 };
  const pw = w - m.l - m.r;
  const ph = h - m.t - m.b;
  const all = series.flatMap((s) => s.values);
  const lo = log ? Math.log10(yTicks[0]) : yTicks[0];
  const hi = log ? Math.log10(yTicks[yTicks.length - 1]) : yTicks[yTicks.length - 1];
  const yv = (v) => m.t + ph - (((log ? Math.log10(v) : v) - lo) / (hi - lo)) * ph;
  const xi = (i) => m.l + (i / (months.length - 1)) * pw;
  void all;
  let b = legend(series.map((s, i) => ({ label: s.label, color: s.color, line: !dash[i], dash: dash[i] })), m.l, 22);
  for (const t of yTicks) {
    b += line(m.l, yv(t), m.l + pw, yv(t), C.grid);
    b += text(m.l - 8, yv(t) + 5, yFmt(t), { size: 12, fill: C.muted, anchor: "end" });
  }
  months.forEach((mm, i) => {
    const [yr, mo] = mm.split("-").map(Number);
    if (mo === 1 && yr % 4 === 0) {
      b += line(xi(i), m.t + ph, xi(i), m.t + ph + 5, C.muted);
      b += text(xi(i), m.t + ph + 22, String(yr), { size: 12, fill: C.muted, anchor: "middle" });
    }
  });
  series.forEach((s, si) => {
    const d = s.values.map((v, i) => `${i ? "L" : "M"}${xi(i).toFixed(1)},${yv(v).toFixed(1)}`).join("");
    b += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${dash[si] ? 2 : 2.5}"${dash[si] ? ` stroke-dasharray="6 4"` : ""} stroke-linejoin="round"/>`;
    if (endLabels && s.end) b += text(m.l + pw + 8, yv(s.values.at(-1)) + 5, s.end, { size: 13, weight: 600, fill: s.color === C.usLight ? C.us : s.color });
  });
  return svg(w, h, title, b);
}

const mi = (v) => (v >= 1e6 ? "R$ " + (v / 1e6).toFixed(1).replace(".", ",") + " mi" : "R$ " + Math.round(v / 1e3) + " mil");

// ------------------------------------------------------------------ part 1: indices
const ind = dados("indices.json");
const J = ["2000", "2010", "2020"];
const jl = { 2000: "Desde jan/2000", 2010: "Desde jan/2010", 2020: "Desde jan/2020" };

out(
  "indices-tir.svg",
  groupedBars({
    title: "Retorno anual (TIR) de R$ 1.000 por mês: Ibovespa, S&P 500 em reais e S&P 500 em dólar, por janela",
    groups: J.map((k) => ({ label: jl[k], values: [ind.janelas[k].ibov.tir_brl * 100, ind.janelas[k].sp.tir_brl * 100, ind.janelas[k].sp.tir_usd * 100] })),
    series: [
      { label: "Ibovespa (R$)", color: C.br },
      { label: "S&P 500 em R$", color: C.us },
      { label: "S&P 500 em US$", color: C.usPale, stroke: C.us },
    ],
    max: 25,
    step: 5,
  }),
);

const serie = dados("indices-serie-2000.json");
out(
  "indices-patrimonio.svg",
  lines({
    title: "Patrimônio com R$ 1.000 por mês desde jan/2000, em escala logarítmica: S&P 500 em reais, Ibovespa e total aportado",
    months: serie.map((p) => p.m),
    series: [
      { label: "S&P 500 (em R$)", color: C.us, values: serie.map((p) => p.sp), end: mi(serie.at(-1).sp) },
      { label: "Ibovespa", color: C.br, values: serie.map((p) => p.ibov), end: mi(serie.at(-1).ibov) },
      { label: "Total aportado", color: C.muted, values: serie.map((p) => p.investido), end: mi(serie.at(-1).investido) },
    ],
    dash: [false, false, true],
    log: true,
    yTicks: [1e3, 1e4, 1e5, 1e6, 1e7],
    yFmt: (t) => (t >= 1e6 ? `R$ ${t / 1e6} mi` : `R$ ${t / 1e3} mil`),
  }),
);

out(
  "indices-dolar.svg",
  lines({
    title: "Dólar (PTAX de fim de mês, em reais) de jan/2000 a out/2026",
    months: serie.map((p) => p.m),
    series: [{ label: "R$ por US$ (PTAX, fim do mês)", color: C.us, values: serie.map((p) => p.fx), end: "R$ " + serie.at(-1).fx.toFixed(2).replace(".", ",") }],
    log: false,
    yTicks: [0, 2, 4, 6],
    yFmt: (t) => `R$ ${t}`,
    h: 240,
  }),
);

// ------------------------------------------------------------------ part 2: example portfolio
const ac = dados("acoes.json");
out(
  "acoes-carteiras-tir.svg",
  groupedBars({
    title: "Retorno anual (TIR) em reais: carteira de exemplo BR, Ibovespa, carteira de exemplo EUA e S&P 500, por janela",
    groups: J.map((k) => {
      const c = ac.carteiras[k];
      return { label: jl[k], values: [c.BR.tir_brl * 100, c.IBOV.tir_brl * 100, c.EUA.tir_brl * 100, c.SP500.tir_brl * 100] };
    }),
    series: [
      { label: "Carteira BR", color: C.br },
      { label: "Ibovespa", color: C.brLight },
      { label: "Carteira EUA (R$)", color: C.us },
      { label: "S&P 500 (R$)", color: C.usPale, stroke: C.us },
    ],
    max: 35,
    step: 5,
  }),
);

for (const k of J) {
  const items = Object.entries(ac.acoes[k])
    .map(([t, v]) => ({ label: t, value: v.tir_brl * 100, color: v.pais === "BR" ? C.br : C.us }))
    .sort((a, b) => b.value - a.value);
  out(
    `acoes-${k}.svg`,
    hBars({
      title: `Retorno anual (TIR) em reais de cada ação com R$ 1.000 por mês, ${jl[k].toLowerCase()}. Verde: Brasil; amarelo: EUA`,
      items,
      min: -10,
      max: 50,
      step: 10,
      refs: [
        { label: "Ibovespa", value: ind.janelas[k].ibov.tir_brl * 100, color: C.br },
        { label: "S&P 500", value: ind.janelas[k].sp.tir_brl * 100, color: C.us },
      ],
    }),
  );
}

// ------------------------------------------------------------------ part 3: regions
const rg = dados("regioes.json");
const regs = rg.ranking1.filter((r) => !r.indice);
const ibov3 = rg.ranking1.find((r) => r.regiao === "Ibovespa").tir;
const sp3 = rg.ranking1.find((r) => r.regiao === "S&P 500").tir;
const regColor = (r) => (r === "Brasil" ? C.br : r === "EUA" ? C.us : C.other);
out(
  "regioes-tir.svg",
  hBars({
    title: "Retorno anual (TIR) em reais de R$ 1.000 por mês em cada região desde jan/2000, com Ibovespa e S&P 500 como referência",
    items: regs.map((r) => ({ label: r.regiao, value: r.tir, color: regColor(r.regiao) })).sort((a, b) => b.value - a.value),
    min: 0,
    max: 35,
    step: 5,
    rowH: 34,
    refs: [
      { label: `Ibovespa (${pctN(ibov3)})`, value: ibov3, color: C.br },
      { label: `S&P 500 (${pctN(sp3)})`, value: sp3, color: C.us },
    ],
    note: "Brasil com Renner e Drogasil só a partir dos IPOs.",
  }),
);

out(
  "regioes-sem-top3.svg",
  groupedBars({
    title: "Retorno anual por região: com as 10 ações e sem as 3 que mais renderam",
    groups: regs.map((r) => ({ label: r.regiao, values: [r.tir, rg.ranking2.find((x) => x.regiao === r.regiao).tir] })),
    series: [
      { label: "10 ações", color: C.ink },
      { label: "Sem as 3 que mais renderam", color: C.other },
    ],
    refs: [
      { label: "Ibovespa", value: ibov3, color: C.br },
      { label: "S&P 500", value: sp3, color: C.us },
    ],
    max: 30,
    step: 5,
    w: 680,
  }),
);

// ------------------------------------------------------------------ ethics
const FAIXAS = [
  ["baixo", "Baixo risco ético aparente"],
  ["atencao", "Atenção"],
  ["alto", "Alto risco ético"],
  ["incompativel", "Incompatível com critérios rigorosos"],
];
const et = dados("etica.json");
{
  const w = 640;
  const rowH = 44;
  const m = { t: 76, r: 16, b: 12, l: 86 };
  const grupos = et.grupos;
  const h = m.t + grupos.length * rowH + m.b;
  const pw = w - m.l - m.r;
  let b = "";
  // two-line legend
  b += legend(FAIXAS.slice(0, 2).map(([k, l]) => ({ label: l, color: C[k] })), m.l, 22);
  b += legend(FAIXAS.slice(2).map(([k, l]) => ({ label: l, color: C[k] })), m.l, 46);
  grupos.forEach((g, i) => {
    const yy = m.t + i * rowH;
    const n = g.empresas.length;
    b += text(m.l - 10, yy + rowH / 2 + 4, g.nome, { size: 15, anchor: "end", weight: 600 });
    let x = m.l;
    for (const [k] of FAIXAS) {
      const c = g.empresas.filter((e) => e.faixa === k).length;
      if (!c) continue;
      const ww = (c / n) * pw;
      b += rect(x, yy + 6, ww - 2, rowH - 12, C[k]);
      if (ww > 22) b += text(x + ww / 2 - 1, yy + rowH / 2 + 5, String(c), { size: 14, anchor: "middle", weight: 700, fill: k === "atencao" ? C.ink : "#ffffff" });
      x += ww;
    }
  });
  out("etica-faixas.svg", svg(w, h, "Quantas empresas de cada grupo ficaram em cada classificação ética", b));
}

const cz = dados("cruzamento.json");
{
  const w = 640;
  const laneH = 64;
  const m = { t: 20, r: 20, b: 44, l: 150 };
  const h = m.t + FAIXAS.length * laneH + m.b;
  const min = 5;
  const max = 40;
  const pw = w - m.l - m.r;
  const x = (v) => m.l + ((v - min) / (max - min)) * pw;
  let b = "";
  for (let v = min; v <= max; v += 5) {
    b += line(x(v), m.t, x(v), h - m.b, C.grid);
    b += text(x(v), h - m.b + 20, pctN(v, 0), { size: 12, fill: C.muted, anchor: "middle" });
  }
  b += text(m.l + pw / 2, h - 6, "Retorno anual em reais (TIR) com R$ 1.000 por mês", { size: 13, fill: C.muted, anchor: "middle" });
  const short = { baixo: ["Baixo risco"], atencao: ["Atenção"], alto: ["Alto risco"], incompativel: ["Incompatível"] };
  FAIXAS.forEach(([k], i) => {
    const yy = m.t + i * laneH;
    if (i) b += line(m.l, yy, w - m.r, yy, C.line);
    b += text(m.l - 12, yy + laneH / 2 + 5, short[k][0], { size: 15, anchor: "end", weight: 600, fill: C[k] });
    const pts = cz.empresas.filter((e) => e.faixa === k).sort((a, b2) => a.tir - b2.tir);
    // simple vertical jitter so close dots do not hide each other
    const lastX = [];
    for (const p of pts) {
      const px = x(p.tir);
      let row = 0;
      while (lastX[row] != null && px - lastX[row] < 11) row++;
      lastX[row] = px;
      const py = yy + laneH / 2 + (row % 2 ? 1 : -1) * Math.ceil(row / 2) * 11;
      b += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="${C[k]}" fill-opacity="0.85" stroke="#ffffff" stroke-width="1.5"/>`;
    }
  });
  for (const lab of cz.rotulos) {
    const p = cz.empresas.find((e) => e.nome === lab);
    if (!p) continue;
    const i = FAIXAS.findIndex(([k]) => k === p.faixa);
    const yy = m.t + i * laneH;
    b += text(x(p.tir), yy + 14, `${p.nome} ${pctN(p.tir)}`, { size: 12, anchor: p.tir > 30 ? "end" : "middle", fill: C.ink, weight: 600 });
  }
  out("etica-retorno.svg", svg(w, h, "Retorno anual de cada empresa que aparece nos dois estudos, agrupado pela classificação ética", b));
}
