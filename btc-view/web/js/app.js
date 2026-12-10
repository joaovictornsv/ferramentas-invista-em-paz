// btc-view app: files → panel. Everything stays in memory; nothing is stored or sent.
import { ImportError } from "./core/errors.js";
import { EXCHANGES, exchangeName, parseFiles } from "./core/import.js";
import { renderPriceChart, renderValueChart } from "./core/charts.js";
import { change, fmtBtc, fmtMoney, fmtPct, fmtSats } from "./core/decimal.js";
import { EXPLAIN, METHOD, explain } from "./core/explain.js";
import { computePortfolio, dailyValueSeries } from "./core/portfolio.js";
import { createPriceBook, currencyCoverage } from "./core/prices.js";

const $ = (id) => document.getElementById(id);

const state = {
  book: null,
  bookPromise: null,
  files: [], // [{ name, text }] — only in memory
  utcOffset: undefined, // undefined → from file name / default
  exchanges: {}, // file name → exchange chosen by the user; missing → detected from the file
  flash: "", // one-off message shown above the summary
  parsed: null,
  coverage: null,
  currency: "BRL",
  view: "all",
  returnedDeposits: new Set(),
  onlyBuys: false,
  sort: { key: "time", dir: -1 },
  portfolio: null,
};

// ---------------------------------------------------------------- small DOM helpers

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) e.append(c);
  return e;
}

const num = (text, cls = "") => el("span", { class: `num ${cls}`.trim() }, text);
const signClass = (v) => (v == null ? "" : v.gt(0) ? "pos" : v.lt(0) ? "neg" : "");
const money = (v, opts) => fmtMoney(v, state.currency, opts);

const pad = (n) => String(n).padStart(2, "0");
/** Date in the file's timezone, "dd/mm/aaaa". */
function fmtDate(ts, offset = currentOffset()) {
  const d = new Date(ts + offset * 3_600_000);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}
function fmtTime(ts, offset = currentOffset()) {
  const d = new Date(ts + offset * 3_600_000);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
function currentOffset() {
  return state.parsed?.files[0]?.utcOffset ?? -3;
}
/** "2026-03-10 22:06:31" → "10/03/2026 22:06" */
function fmtLocal(localTime) {
  const [d, t] = localTime.split(" ");
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y} ${t.slice(0, 5)}`;
}

// ---------------------------------------------------------------- info popovers

let popSeq = 0;

/**
 * A small "i" button that opens a popover with the explanation from explain.js.
 * Open popovers render in the top layer, so table overflow never clips them.
 */
function info(key, vars, { tag } = {}) {
  const entry = EXPLAIN[key];
  const id = `pop-${++popSeq}`;
  const btn = el(
    "button",
    { type: "button", class: tag ? "info tag" : "info", popovertarget: id, "aria-label": `Sobre: ${entry.title}` },
    tag ?? "i",
  );
  const more = el("a", { href: `#m-${entry.more}` }, "Saiba mais");
  const pop = el("div", { popover: "auto", id, class: "pop", role: "note" }, el("strong", {}, entry.title), el("p", {}, explain(key, vars)), more);
  more.addEventListener("click", () => pop.hidePopover?.());
  pop.addEventListener("toggle", (ev) => {
    if (ev.newState !== "open") return;
    const r = btn.getBoundingClientRect();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    const below = r.bottom + 8;
    const top = below + h > window.innerHeight - 8 ? Math.max(8, r.top - h - 8) : below;
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  });
  return el("span", { class: "info-wrap" }, btn, pop);
}

// Popovers are fixed-position; close them on scroll so they never float away from their button.
addEventListener("scroll", () => document.querySelectorAll(".pop:popover-open").forEach((p) => p.hidePopover()), { passive: true });

// ---------------------------------------------------------------- prices

function loadPrices() {
  if (!state.bookPromise) {
    state.bookPromise = Promise.all(
      ["data/btc-hourly.json", "data/btc-daily.json"].map((u) =>
        fetch(u).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        }),
      ),
    ).then(([hourly, daily]) => {
      state.book = createPriceBook(hourly, daily);
      const last = state.book.last("BRL");
      $("price-footer").textContent = `Preços da Binance (BTC/BRL e BTC/USDT), atualizados uma vez por dia. Último: ${fmtDate(last.ts, -3)} às ${fmtTime(last.ts, -3)} (horário de Brasília).`;
      return state.book;
    });
  }
  return state.bookPromise;
}

// ---------------------------------------------------------------- loading files

function setStatus(text) {
  $("status").textContent = text;
}

function showUploadError(message) {
  $("upload-error").replaceChildren(message ? el("div", { class: "alert error", role: "alert" }, el("strong", {}, "Não foi possível ler o arquivo"), message) : "");
}

async function loadFiles(files) {
  showUploadError("");
  if (!files.length) return;
  setStatus("Lendo os arquivos…");
  try {
    const texts = await Promise.all(files.map(async (f) => ({ name: f.name, text: await f.text() })));
    state.files = texts;
    state.utcOffset = undefined;
    state.exchanges = {};
    state.returnedDeposits = new Set();
    await analyze();
  } catch (err) {
    setStatus("");
    showUploadError(err instanceof ImportError ? err.message : `Erro inesperado: ${err.message}`);
    if (!(err instanceof ImportError)) console.error(err);
  }
}

async function analyze() {
  setStatus("Carregando preços…");
  const book = await loadPrices();
  state.parsed = parseFiles(state.files, { utcOffset: state.utcOffset, exchanges: state.exchanges });
  state.coverage = currencyCoverage(state.parsed.transactions, book);
  if (!state.coverage.brlAvailable) state.currency = "USD";
  if (!state.parsed.transactions.some((t) => t.kind === "sell")) state.view = "all";
  setStatus("");
  $("upload").hidden = true;
  $("panel").hidden = false;
  render();
  $("main").scrollIntoView({ block: "start" });
}

function clearAll() {
  state.files = [];
  state.parsed = null;
  state.portfolio = null;
  state.coverage = null;
  state.returnedDeposits = new Set();
  state.currency = "BRL";
  state.view = "all";
  state.utcOffset = undefined;
  state.exchanges = {};
  state.flash = "";
  for (const id of ["exchange-slot", "alerts", "notes", "lede", "cards", "cycle-table", "cycles-table", "chart-price", "chart-value", "price-takeaway", "value-takeaway", "tx-table", "method", "files-summary", "tz-slot", "tz-source"]) {
    $(id).replaceChildren();
  }
  $("settings").open = false;
  if (location.hash === "#exemplo") history.replaceState(null, "", location.pathname);
  $("file").value = "";
  $("panel").hidden = true;
  $("upload").hidden = false;
  setStatus("Tudo apagado da memória da página.");
  $("drop").focus?.();
}

// ---------------------------------------------------------------- render

function render() {
  const { transactions } = state.parsed;
  state.portfolio = computePortfolio(transactions, state.book, state.currency, { returnedDeposits: state.returnedDeposits });
  renderToolbar();
  renderAlerts();
  renderSummary();
  renderCycle();
  renderCycles();
  renderCharts();
  renderTable();
  renderMethod();
}

function renderToolbar() {
  const p = state.portfolio;
  const hasSale = !!p.cycle;
  for (const b of $("view-toggle").querySelectorAll("button")) {
    const disabled = b.dataset.view === "cycle" && !hasSale;
    b.setAttribute("aria-pressed", String(b.dataset.view === state.view));
    b.setAttribute("aria-disabled", String(disabled));
  }
  $("view-info").replaceChildren(info(hasSale ? "cycle" : "noSale"));

  const brlOk = state.coverage.brlAvailable;
  for (const b of $("cur-toggle").querySelectorAll("button")) {
    b.setAttribute("aria-pressed", String(b.dataset.cur === state.currency));
    b.setAttribute("aria-disabled", String(b.dataset.cur === "BRL" && !brlOk));
  }
  $("cur-info").replaceChildren(brlOk ? "" : info("usdOnly"));

  const { files, duplicates } = state.parsed;
  const offset = files[0].utcOffset;
  const offsetSource = files[0].offsetSource;
  const select = el("select", { id: "tz" });
  for (let h = -12; h <= 14; h++) {
    select.append(el("option", { value: h, selected: h === offset }, `UTC${h < 0 ? "−" : "+"}${Math.abs(h)}`));
  }
  select.addEventListener("change", async () => {
    state.utcOffset = Number(select.value);
    await analyze();
  });
  const sourceText = {
    file: "Lido do nome do arquivo. Só mude se os horários das transações estiverem errados.",
    default:
      files[0].exchange === "bipa"
        ? "A Bipa usa o horário de Brasília (UTC−3). Só mude se os horários das transações estiverem errados."
        : "O nome do arquivo não informa o fuso; usamos o horário de Brasília (UTC−3).",
    override: "Escolhido por você.",
    utc: "O arquivo já vem em UTC, então não há o que ajustar.",
  }[offsetSource];
  const names = [...new Set(files.map((f) => exchangeName(f.exchange)))].join(" e ");
  $("files-summary").replaceChildren(
    `${files.length === 1 ? files[0].name : `${files.length} arquivos`} · ${names} · ${state.parsed.transactions.length} operações${duplicates ? ` (${duplicates} repetidas ignoradas)` : ""}`,
  );
  renderExchangePicker();
  $("tz-slot").replaceChildren(offsetSource === "utc" ? "UTC" : select);
  $("tz-source").textContent = sourceText;
}

/** One select per file: the exchange we detected, which the user can change. */
function renderExchangePicker() {
  const { files } = state.parsed;
  const items = files.map((f, i) => {
    const id = `exchange-${i}`;
    const select = el("select", { id });
    for (const x of Object.values(EXCHANGES)) {
      select.append(el("option", { value: x.id, selected: x.id === f.exchange }, x.name));
    }
    select.addEventListener("change", () => switchExchange(f.name, select.value));
    const chosen = state.exchanges[f.name];
    const how = chosen && chosen !== f.detected ? "Escolhida por você." : "Detectada pelo formato do arquivo. Troque se estiver errada.";
    return el(
      "div",
      { class: "setting" },
      el("label", { for: id }, files.length === 1 ? "Corretora" : `Corretora de ${f.name}`),
      select,
      el("p", { class: "muted" }, how),
    );
  });
  $("exchange-slot").replaceChildren(...items);
}

async function switchExchange(fileName, exchange) {
  const before = state.exchanges[fileName];
  state.exchanges[fileName] = exchange;
  state.returnedDeposits = new Set();
  try {
    await analyze();
  } catch (err) {
    if (!(err instanceof ImportError)) console.error(err);
    if (before) state.exchanges[fileName] = before;
    else delete state.exchanges[fileName];
    state.flash = `Não deu para ler "${fileName}" como ${exchangeName(exchange)}. ${err.message} Mantivemos a corretora anterior.`;
    await analyze();
  }
}

function renderAlerts() {
  const { unknown } = state.parsed;
  const p = state.portfolio;
  const box = []; // problems that change the numbers: above the summary
  const notes = []; // neutral facts: below the cards
  if (state.flash) {
    const close = el("button", { type: "button", class: "close", "aria-label": "Fechar aviso" }, "×");
    const alert = el("div", { class: "alert error dismissible", role: "alert" }, close, el("strong", {}, "Corretora não alterada"), state.flash);
    close.addEventListener("click", () => alert.remove());
    box.push(alert);
    state.flash = "";
  }
  if (!state.coverage.brlAvailable) {
    notes.push(
      el(
        "div",
        { class: "note" },
        `Seu histórico começa em ${fmtDate(state.coverage.firstTs)}, antes de a Binance negociar BTC em reais (13/10/2020). Os valores estão em dólar.`,
      ),
    );
  }
  if (unknown.length) {
    const byOp = new Map();
    for (const t of unknown) byOp.set(t.rawOp, (byOp.get(t.rawOp) ?? 0) + 1);
    notes.push(
      el(
        "div",
        { class: "note" },
        el("strong", {}, `${unknown.length} ${unknown.length === 1 ? "operação não reconhecida ficou" : "operações não reconhecidas ficaram"} de fora`),
        "Elas não entram no seu saldo nem no custo. Se alguma delas foi uma compra ou venda de BTC de verdade (como uma negociação no mercado spot), os números acima podem estar incompletos.",
        el("details", {}, el("summary", {}, "Ver operações"), el("ul", {}, [...byOp].map(([op, n]) => el("li", {}, `${op}: ${n}`)))),
      ),
    );
  }
  if (state.coverage.unpriced.length) {
    box.push(
      el(
        "div",
        { class: "alert" },
        el("strong", {}, "Transações sem preço"),
        `${state.coverage.unpriced.length} ${state.coverage.unpriced.length === 1 ? "transação é anterior" : "transações são anteriores"} a 17/08/2017, quando a Binance começou a negociar BTC/USDT. Elas entram só na quantidade de BTC, sem custo, o que deixa o preço médio mais baixo do que o real.`,
      ),
    );
  }
  if (p.oversold) {
    box.push(
      el(
        "div",
        { class: "alert" },
        el("strong", {}, "Vendas maiores que o saldo"),
        "Alguma venda tirou mais BTC do que o histórico mostra que você tinha. O arquivo provavelmente não cobre todo o período; envie também os exports mais antigos.",
      ),
    );
  }
  $("alerts").replaceChildren(...box);
  $("notes").replaceChildren(...notes);
}

function card(label, infoKey, big, subs = [], cls = "", infoVars) {
  return el(
    "div",
    { class: "card" },
    el("div", { class: "label" }, label, infoKey ? info(infoKey, infoVars) : null),
    el("div", { class: `big ${cls}`.trim() }, big),
    ...subs.map((s) => el("div", { class: "sub" }, s)),
  );
}

function renderSummary() {
  const p = state.portfolio;
  const cycle = state.view === "cycle" ? p.cycle : null;
  const plVsCost = change(p.valueNow, p.invested);
  const nowVars = { date: fmtDate(p.now.ts, -3), time: fmtTime(p.now.ts, -3) };

  $("lede").replaceChildren(
    ...[
    "Você tem ",
    el("b", {}, `${fmtBtc(p.holding)} BTC`),
    ", que valem ",
    el("b", {}, money(p.valueNow)),
    " hoje. ",
    p.invested.gt(0)
      ? ["Isso é ", el("b", { class: signClass(plVsCost) }, fmtPct(plVsCost)), " sobre o que custaram, a um preço médio de ", el("b", {}, money(p.avgCost, { decimals: 0 })), " por BTC."]
      : null,
    ].flat().filter(Boolean),
  );

  const holdingSubs = [
    [num(fmtSats(p.holding))],
    ...state.parsed.sources.map((s) => [`Na ${exchangeName(s)} `, num(fmtBtc(p.exchanges.get(s)))]),
    ["Na sua carteira ", num(fmtBtc(p.wallet)), info("wallet")],
  ];
  const avgVsNow = change(p.now.price, p.avgCost);
  const cards = [
    card("Seu bitcoin", null, `${fmtBtc(p.holding)} BTC`, holdingSubs),
    card("Preço médio", "avgCost", money(p.avgCost, { decimals: 0 }), [["BTC hoje ", num(money(p.now.price, { decimals: 0 })), " (", num(fmtPct(avgVsNow), signClass(avgVsNow)), ")"]]),
  ];
  // The average price is the one figure drawn in yellow everywhere (summary card, chart bar).
  cards[1].classList.add("key");

  if (cycle) {
    cards.push(
      card("Total investido", "invested", money(p.invested), [["Comprado desde a venda ", num(money(cycle.after.cost))]]),
      card("Valor hoje", "valueNow", money(p.valueNow), [["BTC a ", num(money(p.now.price, { decimals: 0 }))]], "", nowVars),
      card("Lucro/prejuízo do ciclo", "unrealized", money(p.unrealized, { sign: true }), [[num(fmtPct(plVsCost), signClass(plVsCost)), " sobre o investido"], ["Vendas anteriores não entram nesta visão."]], signClass(p.unrealized)),
    );
  } else {
    const total = p.total;
    cards.push(
      card("Total investido", "invested", money(p.invested), [["Total que você já comprou ", num(money(p.contributed))]]),
      card("Valor hoje", "valueNow", money(p.valueNow), [["BTC a ", num(money(p.now.price, { decimals: 0 }))]], "", nowVars),
      card(
        "Lucro/prejuízo",
        null,
        money(total, { sign: true }),
        [
          ["Se vendesse hoje ", num(money(p.unrealized, { sign: true }), signClass(p.unrealized)), ...(p.invested.gt(0) ? [" (", num(fmtPct(plVsCost), signClass(plVsCost)), ")"] : []), info("unrealized")],
          ["Já embolsado em vendas ", num(p.realizedKnown ? money(p.realized, { sign: true }) : "incompleto", signClass(p.realized)), info("realized")],
        ],
        signClass(total),
      ),
    );
  }
  $("cards").replaceChildren(...cards);
}

function renderCycle() {
  const p = state.portfolio;
  const show = state.view === "cycle" && p.cycle;
  $("cycle-block").hidden = !show;
  if (!show) return;
  const { sale, left, after, total } = p.cycle;
  const saleDate = fmtDate(sale.tx.ts);
  $("cycle-desc").replaceChildren(`Da última venda, em ${saleDate}, até hoje. As linhas somam todo o seu bitcoin hoje.`);

  const head = el("thead", {}, el("tr", {}, el("th", {}, ""), ...["BTC", "Preço médio", "Investido", "Valor hoje", "Lucro/prejuízo"].map((h) => el("th", { class: "n" }, h))));
  const line = (label, l, cls = "") =>
    el(
      "tr",
      { class: cls },
      el("td", {}, label),
      el("td", { class: "n" }, fmtBtc(l.btc)),
      el("td", { class: "n" }, l.btc.gt(0) ? money(l.avg, { decimals: 0 }) : "—"),
      el("td", { class: "n" }, money(l.cost)),
      el("td", { class: "n" }, money(l.value)),
      el("td", { class: `n ${signClass(l.pl)}` }, l.btc.gt(0) ? `${money(l.pl, { sign: true })} (${fmtPct(l.plPct)})` : "—"),
    );
  const rows = [];
  if (left.btc.gt(0)) rows.push(line([`Sobrou da venda de ${saleDate}`, info("cycleLeft")], left));
  rows.push(line("Comprado depois da venda", after));
  rows.push(line(el("strong", {}, "Seu bitcoin hoje"), total, "total"));
  $("cycle-table").replaceChildren(head, el("tbody", {}, rows));
}

function renderCycles() {
  const { sales } = state.portfolio;
  $("cycles-block").hidden = !sales.length;
  if (!sales.length) return;
  $("cycles-count").textContent = `(${sales.length})`;
  const head = el(
    "thead",
    {},
    el("tr", {}, ...["Período", "BTC comprado", "Preço médio de compra", "Custo médio na venda", "BTC vendido", "Preço de venda", "Lucro/prejuízo"].map((h, i) => el("th", { class: i ? "n" : "" }, h))),
  );
  const rows = [...sales].reverse().map((s) =>
    el(
      "tr",
      {},
      el("td", {}, `${fmtDate(s.from)} → ${fmtDate(s.to)}`),
      el("td", { class: "n" }, fmtBtc(s.boughtBtc)),
      el("td", { class: "n" }, s.boughtBtc.gt(0) ? money(s.boughtAvg, { decimals: 0 }) : "—"),
      el("td", { class: "n" }, money(s.avgCost, { decimals: 0 })),
      el("td", { class: "n" }, fmtBtc(s.soldBtc)),
      el("td", { class: "n" }, s.salePrice ? money(s.salePrice, { decimals: 0 }) : "—"),
      el("td", { class: `n ${signClass(s.realized)}` }, s.realized ? money(s.realized, { sign: true }) : "—"),
    ),
  );
  $("cycles-table").replaceChildren(head, el("tbody", {}, rows));
}

function renderCharts() {
  const p = state.portfolio;
  const cur = state.currency;
  const cycle = state.view === "cycle" ? p.cycle : null;
  const fromTs = cycle ? cycle.sale.tx.ts - 3 * 86_400_000 : p.rows[0]?.tx.ts ?? 0;
  const closes = state.book.closes(cur, fromTs - 86_400_000);
  const points = p.rows
    .filter((r) => r.price && r.tx.ts >= fromTs && (r.effect === "buy" || r.effect === "deposit" || r.effect === "sell" || r.effect === "deposit-partial-return"))
    .map((r) => {
      const price = Number(r.price);
      return {
        ts: r.tx.ts,
        price,
        btc: Number(r.tx.btc.abs()),
        sell: r.effect === "sell",
        lines: [
          ["", `${fmtLocal(r.tx.localTime)} · ${opLabel(r)}`],
          ["BTC", fmtBtc(r.tx.btc.abs())],
          ["Preço", money(r.price, { decimals: 0 })],
          ["Valor", money(r.value)],
          ["Hoje", fmtPct(change(p.now.price, r.price))],
        ],
      };
    });
  const since = cycle ? " desde a última venda" : "";
  const nowPrice = Number(p.now.price);
  const buys = points.filter((q) => !q.sell);
  const cheaper = buys.filter((q) => q.price < nowPrice).length;
  $("price-takeaway").textContent = !buys.length
    ? ""
    : cheaper === buys.length
      ? `Todas as suas ${buys.length} compras${since} foram mais baratas que o preço de hoje.`
      : cheaper === 0
        ? `Todas as suas ${buys.length} compras${since} foram mais caras que o preço de hoje.`
        : `Em ${cheaper} das suas ${buys.length} compras${since}, você pagou menos do que o BTC vale hoje.`;

  const saleTs = cycle?.sale.tx.ts;
  const saleLabel = cycle ? `venda ${fmtDate(saleTs)}` : undefined;
  renderPriceChart($("chart-price"), {
    closes,
    points,
    avg: Number(p.avgCost),
    saleTs,
    saleLabel,
    label: `Preço diário do BTC em ${cur} com suas compras e vendas marcadas. Seu preço médio é ${money(p.avgCost, { decimals: 0 })}; hoje o BTC está a ${money(p.now.price, { decimals: 0 })}.`,
  });
  const series = dailyValueSeries(p, closes).filter((q) => q.t + 86_400_000 > fromTs);
  const held = series.filter((q) => q.cost > 0);
  const ahead = held.filter((q) => q.value >= q.cost).length;
  $("value-takeaway").textContent = held.length
    ? `Seu BTC valeu mais do que custou em ${Math.round((ahead / held.length) * 100)}% dos dias${since || " desde a primeira compra"}.`
    : "";
  renderValueChart($("chart-value"), {
    series,
    saleTs,
    saleLabel,
    label: `Investido contra valor de mercado ao longo do tempo. Hoje: investido ${money(p.invested)}, valor ${money(p.valueNow)}.`,
    tipLines: (q) => [
      ["", fmtDate(q.t, 0)],
      ["BTC", `${q.held.toLocaleString("pt-BR", { minimumFractionDigits: 8 })} BTC`],
      ["Investido", fmtMoney(q.cost.toFixed(2), cur)],
      ["Valor", fmtMoney(q.value.toFixed(2), cur)],
      ["Resultado", q.cost > 0 ? fmtPct(q.value / q.cost - 1) : "—"],
    ],
  });
}

const OP_LABELS = {
  buy: "Compra",
  sell: "Venda",
  deposit: "Depósito",
  "deposit-return": "Volta da carteira",
  "deposit-partial-return": "Volta da carteira",
  withdraw: "Saque",
  fee: "Taxa de rede",
};
function opLabel(row) {
  if (row.tx.rawOp === "Binance Convert") return row.tx.btc.gt(0) ? "Conversão (entrada)" : "Conversão (saída)";
  return OP_LABELS[row.effect] ?? row.tx.rawOp;
}

function renderTable() {
  const p = state.portfolio;
  const now = p.now.price;
  const cycle = state.view === "cycle" ? p.cycle : null;
  const cols = [
    { key: "time", label: "Data", get: (r) => r.tx.ts },
    { key: "op", label: "Operação", get: (r) => opLabel(r) },
    { key: "btc", label: "BTC", get: (r) => Number(r.tx.btc), n: true },
    { key: "price", label: "Preço na época", get: (r) => (r.price ? Number(r.price) : -1), n: true, info: "txPrice" },
    { key: "value", label: "Valor na época", get: (r) => (r.value ? Number(r.value) : -1), n: true },
    { key: "valueNow", label: "Valor hoje", get: (r) => Number(r.tx.btc.abs()), n: true },
    { key: "chg", label: "Variação", get: (r) => (r.price ? Number(now) / Number(r.price) : -1), n: true },
  ];
  const { key, dir } = state.sort;
  const head = el(
    "thead",
    {},
    el(
      "tr",
      {},
      cols.map((c) => {
        const active = c.key === key;
        const btn = el(
          "button",
          { type: "button", class: "sort", onclick: () => {
            state.sort = { key: c.key, dir: active ? -dir : c.key === "time" ? -1 : 1 };
            renderTable();
          } },
          c.label,
          el("span", { class: `arrow${active ? (dir > 0 ? " up" : " down") : ""}`, "aria-hidden": "true" }),
        );
        return el("th", { class: c.n ? "n" : "", "aria-sort": active ? (dir > 0 ? "ascending" : "descending") : "none", scope: "col" }, btn, c.info ? info(c.info) : null);
      }),
    ),
  );

  const get = cols.find((c) => c.key === key).get;
  const rows = p.rows
    .filter((r) => !state.onlyBuys || r.effect === "buy" || (r.tx.kind === "deposit" && r.effect === "deposit"))
    .filter((r) => !cycle || r.tx.ts >= cycle.sale.tx.ts)
    .slice()
    .sort((a, b) => {
      const A = get(a);
      const B = get(b);
      return (A < B ? -1 : A > B ? 1 : a.tx.ts - b.tx.ts) * dir;
    });

  const body = el(
    "tbody",
    {},
    rows.map((r) => {
      const chg = r.price ? change(now, r.price) : null;
      const neutral = r.tx.kind === "withdraw" || r.tx.kind === "fee" || r.effect === "deposit-return";
      const opCell = el("td", {}, el("span", { class: `op ${r.effect === "deposit-partial-return" ? "deposit-return" : r.effect}` }, opLabel(r)));
      if (r.tx.kind === "deposit") {
        const checked = state.returnedDeposits.has(r.tx.id);
        const box = el("input", { type: "checkbox", checked });
        box.addEventListener("change", () => {
          if (box.checked) state.returnedDeposits.add(r.tx.id);
          else state.returnedDeposits.delete(r.tx.id);
          const y = scrollY;
          render();
          scrollTo({ top: y });
        });
        opCell.append(el("br"), el("label", { class: "returned" }, box, "voltou da minha carteira"), info("deposit"));
      }
      const priceCell = el("td", { class: "n" }, r.price ? money(r.price, { decimals: 0 }) : "sem preço");
      if (r.priceSource === "day") priceCell.prepend(info("dayPrice", null, { tag: "dia" }), " ");
      if (r.priceSource === "last") priceCell.prepend(info("lastPrice", null, { tag: "recente" }), " ");
      if (r.priceSource === "file") priceCell.prepend(info("filePrice", { exchange: exchangeName(r.tx.source) }, { tag: "extrato" }), " ");
      return el(
        "tr",
        {},
        el("td", { class: "mono" }, fmtLocal(r.tx.localTime)),
        opCell,
        el("td", { class: `n ${r.tx.btc.lt(0) ? "neg" : ""}` }, fmtBtc(r.tx.btc, { sign: true })),
        priceCell,
        el("td", { class: "n" }, r.value ? money(r.value) : "—"),
        el("td", { class: "n" }, money(r.tx.btc.abs().times(now))),
        el("td", { class: `n ${neutral ? "" : signClass(chg)}` }, fmtPct(chg)),
      );
    }),
  );
  $("tx-table").replaceChildren(head, body);
  $("tx-count").textContent = `${rows.length} ${rows.length === 1 ? "operação" : "operações"}${cycle ? " desde a última venda" : ""}`;
}

function renderMethod() {
  $("method").replaceChildren(
    ...METHOD.map((m) => el("article", { id: `m-${m.id}` }, el("h3", {}, m.title), ...m.paragraphs.map((t) => el("p", {}, t)))),
  );
}

async function loadExample() {
  showUploadError("");
  setStatus("Carregando o exemplo…");
  try {
    const res = await fetch("exemplo/binance-exemplo.csv");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    state.files = [{ name: "binance-exemplo (UTC-3).csv", text }];
    state.utcOffset = undefined;
    state.exchanges = {};
    state.returnedDeposits = new Set();
    await analyze();
  } catch (err) {
    setStatus("");
    showUploadError(err instanceof ImportError ? err.message : `Erro inesperado: ${err.message}`);
  }
}

// ---------------------------------------------------------------- wiring

function setup() {
  loadPrices().catch((err) => {
    console.error(err);
    showUploadError("Não conseguimos carregar o arquivo de preços. Recarregue a página para tentar de novo.");
  });

  const input = $("file");
  input.addEventListener("change", () => loadFiles([...input.files]));

  const drop = $("drop");
  drop.addEventListener("dragover", (ev) => {
    ev.preventDefault();
    drop.classList.add("over");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (ev) => {
    ev.preventDefault();
    drop.classList.remove("over");
    loadFiles([...ev.dataTransfer.files]);
  });

  $("example").addEventListener("click", loadExample);
  if (location.hash === "#exemplo") loadExample();

  $("clear").addEventListener("click", clearAll);

  $("view-toggle").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b || b.getAttribute("aria-disabled") === "true" || b.dataset.view === state.view) return;
    state.view = b.dataset.view;
    render();
  });
  $("cur-toggle").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b || b.getAttribute("aria-disabled") === "true" || b.dataset.cur === state.currency) return;
    state.currency = b.dataset.cur;
    render();
  });
  $("only-buys").addEventListener("change", (ev) => {
    state.onlyBuys = ev.target.checked;
    renderTable();
  });

  let resizeTimer;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => state.portfolio && renderCharts(), 150);
  });
}

setup();
