// Hand-made SVG charts. Numbers here are plain floats: charts only draw, they never feed the math.

const NS = "http://www.w3.org/2000/svg";
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const DAY = 86_400_000;

export function svgEl(tag, attrs = {}) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

const linear = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);

function niceTicks(min, max, n = 4) {
  const raw = (max - min) / n || max || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const start = Math.floor(min / step) * step;
  const ticks = [];
  for (let v = start; v < max + step - 1e-9; v += step) ticks.push(v);
  return ticks;
}

/** 1.234.567 → "1,2 mi"; 45.000 → "45 mil" */
export function shortNumber(v) {
  const abs = Math.abs(v);
  const f = (x, d) => x.toLocaleString("pt-BR", { maximumFractionDigits: d });
  if (abs >= 1e6) return f(v / 1e6, abs >= 1e7 ? 0 : 1) + " mi";
  if (abs >= 1e3) return f(v / 1e3, abs >= 1e4 ? 0 : 1) + " mil";
  return f(v, 0);
}

function timeTicks(t0, t1, width) {
  const span = t1 - t0;
  const maxTicks = Math.max(2, Math.floor(width / 70));
  const monthsStep = [1, 2, 3, 6, 12, 24].find((m) => span / (m * 30.4 * DAY) <= maxTicks) ?? 48;
  const d = new Date(t0);
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  const out = [];
  while (d.getTime() <= t1) {
    const y = d.getUTCFullYear();
    const mo = d.getUTCMonth();
    if (d.getTime() >= t0 && (y * 12 + mo) % monthsStep === 0) {
      let label = MONTHS[mo];
      if (monthsStep >= 12) label = String(y);
      else if (mo === 0 || out.length === 0) label = `${MONTHS[mo]} ${String(y).slice(2)}`;
      out.push({ t: d.getTime(), label });
    }
    d.setUTCMonth(mo + 1);
  }
  return out;
}

function frame(host, height, yMin, yMax, t0, t1, label) {
  host.querySelector("svg")?.remove();
  const W = Math.max(280, host.clientWidth - 16);
  const narrow = W < 480;
  const m = { t: 12, r: narrow ? 8 : 16, b: 26, l: narrow ? 44 : 56 };
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${height}`, height, role: "img", "aria-label": label });
  const ticks = niceTicks(yMin, yMax, narrow ? 3 : 4);
  const y = linear(ticks[0], ticks[ticks.length - 1], height - m.b, m.t);
  const x = linear(t0, t1, m.l, W - m.r);
  for (const t of ticks) {
    svg.append(svgEl("line", { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), stroke: "var(--grid)" }));
    const tx = svgEl("text", { x: m.l - 8, y: y(t) + 4, "text-anchor": "end" });
    tx.textContent = shortNumber(t);
    svg.append(tx);
  }
  for (const { t, label: l } of timeTicks(t0, t1, W - m.l - m.r)) {
    const tx = svgEl("text", { x: x(t), y: height - 6, "text-anchor": "middle" });
    tx.textContent = l;
    svg.append(tx);
  }
  host.append(svg);
  return { svg, W, H: height, m, x, y };
}

const linePath = (pts, x, y) => pts.map((p, i) => `${i ? "L" : "M"}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join("");
const stepPath = (pts, x, y) =>
  pts.map((p, i) => (i ? `H${x(p[0]).toFixed(1)}V${y(p[1]).toFixed(1)}` : `M${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`)).join("");

function showTip(host, lines, px, py) {
  let tip = host.querySelector(".tip");
  if (!tip) {
    tip = document.createElement("div");
    tip.className = "tip";
    host.append(tip);
  }
  tip.replaceChildren(
    ...lines.map(([k, v]) => {
      const d = document.createElement("div");
      if (k) {
        const ks = document.createElement("span");
        ks.className = "k";
        ks.textContent = k;
        d.append(ks);
      }
      const vs = document.createElement("span");
      vs.className = k ? "v" : "";
      vs.textContent = v;
      d.append(vs);
      return d;
    }),
  );
  tip.hidden = false;
  tip.style.left = `${Math.max(0, Math.min(host.clientWidth - tip.offsetWidth, px + 14))}px`;
  tip.style.top = `${Math.max(0, py - tip.offsetHeight - 12)}px`;
}

function hideTip(host) {
  const tip = host.querySelector(".tip");
  if (tip) tip.hidden = true;
}

function saleMarker(f, ts, label) {
  if (ts == null) return;
  const g = svgEl("g");
  g.append(svgEl("line", { x1: f.x(ts), x2: f.x(ts), y1: f.m.t, y2: f.H - f.m.b, stroke: "var(--muted)", "stroke-dasharray": "3 3" }));
  const t = svgEl("text", { x: f.x(ts) + 5, y: f.m.t + 10 });
  t.textContent = label;
  g.append(t);
  f.svg.append(g);
}

/**
 * @param {HTMLElement} host
 * @param {{ closes: [number, number][], points: {ts:number, price:number, btc:number, sell:boolean, lines:[string,string][]}[],
 *   avg: number, saleTs?: number, saleLabel?: string, label: string }} data
 */
export function renderPriceChart(host, { closes, points, avg, saleTs, saleLabel, label }) {
  if (!closes.length) return host.replaceChildren();
  const t0 = Math.min(closes[0][0], ...points.map((p) => p.ts));
  const t1 = Math.max(closes.at(-1)[0], ...points.map((p) => p.ts));
  const values = [...closes.map((c) => c[1]), ...points.map((p) => p.price), avg].filter((v) => v > 0);
  const f = frame(host, 300, Math.min(...values) * 0.9, Math.max(...values), t0, t1, label);
  saleMarker(f, saleTs, saleLabel);
  if (avg > 0) {
    // Average price: a yellow band with an ink dash through it, readable on white.
    f.svg.append(svgEl("line", { x1: f.m.l, x2: f.W - f.m.r, y1: f.y(avg), y2: f.y(avg), stroke: "var(--chart-avg)", "stroke-width": 6 }));
    f.svg.append(svgEl("line", { x1: f.m.l, x2: f.W - f.m.r, y1: f.y(avg), y2: f.y(avg), stroke: "var(--ink)", "stroke-width": 1.5, "stroke-dasharray": "6 4" }));
  }
  f.svg.append(svgEl("path", { d: linePath(closes, f.x, f.y), fill: "none", stroke: "var(--chart-price)", "stroke-width": 1.75, "stroke-linejoin": "round" }));
  const maxBtc = Math.max(...points.map((p) => p.btc), 1e-12);
  for (const p of points) {
    const r = 3 + 6 * Math.sqrt(p.btc / maxBtc);
    const color = p.sell ? "var(--chart-sell)" : "var(--chart-buy)";
    const shape = p.sell
      ? svgEl("rect", { x: f.x(p.ts) - r, y: f.y(p.price) - r, width: 2 * r, height: 2 * r })
      : svgEl("circle", { cx: f.x(p.ts), cy: f.y(p.price), r });
    shape.setAttribute("fill", color);
    shape.setAttribute("stroke", "var(--surface)");
    shape.setAttribute("stroke-width", "1");
    shape.addEventListener("pointerenter", (ev) => {
      const b = host.getBoundingClientRect();
      showTip(host, p.lines, ev.clientX - b.left, ev.clientY - b.top);
    });
    shape.addEventListener("pointerleave", () => hideTip(host));
    f.svg.append(shape);
  }
}

/**
 * @param {HTMLElement} host
 * @param {{ series: {t:number, cost:number, value:number}[], tipLines: (point) => [string,string][],
 *   saleTs?: number, saleLabel?: string, label: string }} data
 */
export function renderValueChart(host, { series, tipLines, saleTs, saleLabel, label }) {
  if (series.length < 2) return host.replaceChildren();
  const t0 = series[0].t;
  const t1 = series.at(-1).t;
  const yMax = Math.max(...series.map((q) => Math.max(q.cost, q.value)));
  const f = frame(host, 260, 0, yMax, t0, t1, label);
  saleMarker(f, saleTs, saleLabel);
  const vp = series.map((q) => [q.t, q.value]);
  f.svg.append(
    svgEl("path", {
      d: `${linePath(vp, f.x, f.y)}L${f.x(t1)},${f.y(0)}L${f.x(t0)},${f.y(0)}Z`,
      fill: "var(--chart-price)",
      "fill-opacity": 0.1,
    }),
  );
  f.svg.append(svgEl("path", { d: stepPath(series.map((q) => [q.t, q.cost]), f.x, f.y), fill: "none", stroke: "var(--chart-cost)", "stroke-width": 1.5 }));
  f.svg.append(svgEl("path", { d: linePath(vp, f.x, f.y), fill: "none", stroke: "var(--chart-price)", "stroke-width": 1.75 }));
  const guide = svgEl("line", { y1: f.m.t, y2: f.H - f.m.b, stroke: "var(--muted)", "stroke-dasharray": "2 3", opacity: 0 });
  f.svg.append(guide);
  const hit = svgEl("rect", { x: f.m.l, y: 0, width: f.W - f.m.l - f.m.r, height: f.H, fill: "transparent" });
  hit.addEventListener("pointermove", (ev) => {
    const b = f.svg.getBoundingClientRect();
    const sx = (ev.clientX - b.left) * (f.W / b.width);
    const t = t0 + ((sx - f.m.l) / (f.W - f.m.l - f.m.r)) * (t1 - t0);
    let q = series[0];
    for (const s of series) if (Math.abs(s.t - t) < Math.abs(q.t - t)) q = s;
    guide.setAttribute("x1", f.x(q.t));
    guide.setAttribute("x2", f.x(q.t));
    guide.setAttribute("opacity", 1);
    const hb = host.getBoundingClientRect();
    showTip(host, tipLines(q), ev.clientX - hb.left, ev.clientY - hb.top);
  });
  hit.addEventListener("pointerleave", () => {
    guide.setAttribute("opacity", 0);
    hideTip(host);
  });
  f.svg.append(hit);
}
