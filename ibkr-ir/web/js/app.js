// Generator page: read files in the browser, fetch PTAX, build the report and the next-year JSON.
import { parseStatement, yearOf } from "./core/parser.js";
import {
  buildYearJson,
  computeIrpf,
  parsePriorYearJson,
  priorFromStatement,
  priorLotsFromStatement,
  priorTradeDates,
  ptaxDatesFor,
  statementEndDate,
} from "./core/calculator.js";
import { fetchPtaxLookup } from "./core/ptax.js";
import { brDate, escapeHtml, generateReportHtml } from "./core/report.js";

const $ = (id) => document.getElementById(id);

const form = $("generator");
const yearSelect = $("year");
const statementInput = $("statement");
const priorJsonInput = $("prior-json");
const priorStatementInput = $("prior-statement");
const errorBox = $("form-error");
const progressEl = $("progress");
const submitBtn = $("submit");
const resultEl = $("result");

const state = {
  statementText: null,
  statementName: null,
  output: null, // { year, html, json, htmlUrl }
  downloaded: { html: false, json: false },
};

// ---------- Year select ----------
function defaultYear() {
  const now = new Date();
  // Until the IRPF deadline (end of May) people are usually declaring last year.
  return now.getMonth() <= 5 ? now.getFullYear() - 1 : now.getFullYear();
}

function fillYears() {
  const current = new Date().getFullYear();
  for (let y = current; y >= current - 8; y -= 1) {
    const opt = document.createElement("option");
    opt.value = String(y);
    opt.textContent = String(y);
    yearSelect.append(opt);
  }
  yearSelect.value = String(defaultYear());
  updatePrevYearLabels();
}

function selectedYear() {
  return Number(yearSelect.value);
}

function updatePrevYearLabels() {
  document.querySelectorAll(".prev-year").forEach((el) => {
    el.textContent = String(selectedYear() - 1);
  });
  const jsonZone = $("prior-json-zone").querySelector(".dz-title");
  if (!priorJsonInput.files.length) {
    jsonZone.textContent = `Escolher o arquivo irpf-${selectedYear() - 1}.json do ano passado`;
  }
}

function checkYearMismatch() {
  const warning = $("year-warning");
  warning.hidden = true;
  if (!state.statementText) return;
  try {
    const statement = parseStatement(state.statementText);
    const end = statement.meta.periodEnd;
    if (end && yearOf(end) !== selectedYear()) {
      warning.hidden = false;
      warning.textContent =
        `O extrato vai até ${brDate(end)}, mas você escolheu o ano ${selectedYear()}. ` +
        `Confira se escolheu o ano certo ou se exportou o período certo na IBKR.`;
    }
  } catch {
    // reported on submit
  }
}

yearSelect.addEventListener("change", () => {
  updatePrevYearLabels();
  checkYearMismatch();
});

// ---------- File inputs ----------
function readText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Não foi possível ler o arquivo ${file.name}.`));
    reader.readAsText(file, "utf-8");
  });
}

function markZone(zone, fileName) {
  const title = zone.querySelector(".dz-title");
  if (fileName) {
    zone.classList.add("has-file");
    title.textContent = `✓ ${fileName}`;
  } else {
    zone.classList.remove("has-file");
    title.textContent = title.dataset.default;
  }
}

function wireDropzone(zone, input, onFile) {
  input.addEventListener("change", () => {
    const file = input.files[0];
    markZone(zone, file?.name);
    onFile(file);
  });
  zone.addEventListener("dragover", (e) => {
    e.preventDefault();
    zone.classList.add("dragover");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("dragover");
    if (!e.dataTransfer.files.length) return;
    input.files = e.dataTransfer.files;
    input.dispatchEvent(new Event("change"));
  });
}

async function setStatement(text, name) {
  state.statementText = text;
  state.statementName = name;
  hideError();
  try {
    const statement = parseStatement(text);
    if (statement.meta.periodEnd) {
      const y = yearOf(statement.meta.periodEnd);
      if ([...yearSelect.options].some((o) => o.value === String(y))) {
        yearSelect.value = String(y);
        updatePrevYearLabels();
      }
    }
    if (statement.nav.priorTotal.eq(0) && !document.querySelector('input[name="prior"]:checked')) {
      document.querySelector('input[name="prior"][value="first"]').checked = true;
      updatePriorBoxes();
    }
  } catch (err) {
    showError(err.message);
  }
  checkYearMismatch();
}

wireDropzone($("statement-zone"), statementInput, async (file) => {
  if (!file) {
    state.statementText = null;
    return;
  }
  await setStatement(await readText(file), file.name);
});
wireDropzone($("prior-json-zone"), priorJsonInput, () => {});
wireDropzone($("prior-statement-zone"), priorStatementInput, () => {});

async function useExample() {
  try {
    const response = await fetch("exemplo/extrato-exemplo.csv");
    const text = await response.text();
    statementInput.value = "";
    markZone($("statement-zone"), "extrato-exemplo.csv (dados fictícios)");
    await setStatement(text, "extrato-exemplo.csv");
  } catch {
    showError("Não foi possível carregar o extrato de exemplo.");
  }
}
$("use-example").addEventListener("click", useExample);

// ---------- Prior-year choice ----------
function priorChoice() {
  return document.querySelector('input[name="prior"]:checked')?.value ?? null;
}

function updatePriorBoxes() {
  const choice = priorChoice();
  $("prior-json-box").hidden = choice !== "json";
  $("prior-statement-box").hidden = choice !== "statement";
}
document.querySelectorAll('input[name="prior"]').forEach((el) => el.addEventListener("change", updatePriorBoxes));

// ---------- Errors / status ----------
function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.add("visible");
  errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
}
function hideError() {
  errorBox.textContent = "";
  errorBox.classList.remove("visible");
}

// ---------- Progress ----------
function setProgress(step) {
  progressEl.hidden = !step;
  let reached = false;
  for (const li of progressEl.children) {
    const current = li.dataset.step === step;
    li.classList.toggle("active", current);
    li.classList.toggle("done", Boolean(step) && !current && !reached);
    if (current) reached = true;
  }
}

// ---------- Generate ----------
async function generate() {
  const year = selectedYear();
  if (!state.statementText) throw new Error("Escolha o arquivo CSV do extrato da IBKR (passo 1).");
  const choice = priorChoice();
  if (!choice) throw new Error("Escolha uma opção sobre os valores do ano anterior (passo 3).");

  setProgress("read");
  const statement = parseStatement(state.statementText);

  let priorJson = null;
  if (choice === "json") {
    const file = priorJsonInput.files[0];
    if (!file) throw new Error(`Escolha o arquivo irpf-${year - 1}.json do ano passado (passo 3).`);
    priorJson = parsePriorYearJson(await readText(file), year);
  }

  let priorStatement = null;
  if (choice === "statement" && priorStatementInput.files[0]) {
    priorStatement = parseStatement(await readText(priorStatementInput.files[0]));
  }

  setProgress("ptax");
  const dates = ptaxDatesFor(statement, year);
  if (priorStatement) {
    dates.add(statementEndDate(priorStatement, year - 1));
    for (const d of priorTradeDates(priorStatement)) dates.add(d);
  }
  const ptax = await fetchPtaxLookup(dates);

  setProgress("calc");
  let prior = { positions: null, source: "missing" };
  if (priorJson) prior = { positions: priorJson.positions, lots: priorJson.lots, source: "json" };
  else if (priorStatement) {
    prior = {
      positions: priorFromStatement(priorStatement, year, ptax),
      lots: priorLotsFromStatement(priorStatement, ptax),
      source: "prior_statement",
    };
  }

  const report = computeIrpf(statement, year, ptax, prior);
  if (choice === "first" && !report.isFirstIbkrYear) {
    report.validationNotes.unshift(
      `Você indicou que abriu a conta em ${year}, mas o extrato mostra saldo anterior (Prior Total) diferente de zero. ` +
        "Confira os valores do ano anterior.",
    );
  }
  return { report, html: generateReportHtml(report), json: JSON.stringify(buildYearJson(report), null, 2) };
}

function download(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function showResult({ report, html, json }) {
  if (state.output?.htmlUrl) URL.revokeObjectURL(state.output.htmlUrl);
  state.output = {
    year: report.year,
    html,
    json,
    htmlUrl: URL.createObjectURL(new Blob([html], { type: "text/html" })),
  };
  state.downloaded = { html: false, json: false };
  $("dl-html-item").classList.remove("done");
  $("dl-json-item").classList.remove("done");
  $("html-name").textContent = `irpf-${report.year}.html`;
  $("json-name").textContent = `irpf-${report.year}.json`;

  const notes = [...report.unsupportedNotes];
  if (report.valuationDate !== `${report.year}-12-31`) {
    notes.push(`Período parcial: o extrato vai só até ${brDate(report.valuationDate)}. Os valores são provisórios.`);
  }
  if (report.priorYearSource === "missing") {
    notes.push("Os valores do ano anterior ficaram zerados — veja as opções no início do relatório.");
  }
  notes.push(...report.validationNotes);
  $("result-notes").innerHTML = notes.length
    ? `<div class="callout callout-warn"><strong>Confira:</strong><ul class="notes-list">${notes
        .map((n) => `<li>${escapeHtml(n)}</li>`)
        .join("")}</ul></div>`
    : "";

  $("preview").srcdoc = html;
  resultEl.classList.add("visible");
  form.hidden = true;
  resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();
  submitBtn.disabled = true;
  try {
    showResult(await generate());
    setProgress(null);
  } catch (err) {
    setProgress(null);
    showError(err.message || String(err));
  } finally {
    submitBtn.disabled = false;
  }
});

$("dl-html").addEventListener("click", () => {
  download(state.output.html, `irpf-${state.output.year}.html`, "text/html");
  state.downloaded.html = true;
  $("dl-html-item").classList.add("done");
});
$("dl-json").addEventListener("click", () => {
  download(state.output.json, `irpf-${state.output.year}.json`, "application/json");
  state.downloaded.json = true;
  $("dl-json-item").classList.add("done");
});
$("open-tab").addEventListener("click", () => {
  window.open(state.output.htmlUrl, "_blank", "noopener");
});
$("restart").addEventListener("click", () => {
  if (needsDownloadWarning() && !window.confirm(downloadWarningText())) return;
  resultEl.classList.remove("visible");
  form.hidden = false;
  state.output = null;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function needsDownloadWarning() {
  return state.output && (!state.downloaded.html || !state.downloaded.json);
}
function downloadWarningText() {
  return "Você ainda não baixou o relatório e o arquivo .json. Eles não ficam salvos neste site. Sair mesmo assim?";
}
window.addEventListener("beforeunload", (e) => {
  if (needsDownloadWarning()) {
    e.preventDefault();
    e.returnValue = "";
  }
});

fillYears();
updatePriorBoxes();
if (new URLSearchParams(location.search).has("exemplo")) useExample();
