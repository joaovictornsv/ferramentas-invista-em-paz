// Build the standalone IRPF report HTML (the file the user downloads and keeps).
import { fmtBrl, fmtUsd, plain } from "./decimal.js";
import { REPORT_FONT_CSS } from "./report-fonts.js";

export const SITE_URL = "https://invistaempaz.joaovictornsv.dev/ibkr-ir";

const REPORT_CSS = `
:root {
  --desk: #e3e7ec; --paper: #fbfcfd; --paper-2: #f2f4f7; --ink: #1b2130; --muted: #485062;
  --rule: #1b2130; --hair: #cfd5de; --violet: #5a2ca0; --violet-soft: #f0eaf8;
  --warn: #8a4b00; --warn-bg: #fbf0dc; --ok: #0f6b4f; --ok-bg: #e3f1eb;
  --cond: "Report Archivo", "Arial Narrow", sans-serif;
  --typed: "Report Courier", "Courier New", monospace;
}
* { box-sizing: border-box; }
::selection { background: var(--violet); color: #fff; }
body { margin: 0; font-family: system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: var(--desk); color: var(--ink); line-height: 1.55; }
main { max-width: 1120px; margin: 0 auto; padding: 1.5rem 1rem 4rem; }
h1, h2, h3 { line-height: 1.15; text-wrap: balance; }
h1, h2 { font-family: var(--cond); font-stretch: 75%; font-weight: 850; text-transform: uppercase; letter-spacing: 0.01em; }
h1 { font-size: clamp(1.8rem, 4.5vw, 2.8rem); line-height: 1; margin: 0.5rem 0 0.35rem; }
h2 { font-size: 1.5rem; margin: 0 0 1rem; padding-bottom: 0.6rem; border-bottom: 1px solid var(--rule); }
h3 { font-size: 1.05rem; margin: 1.75rem 0 0.4rem; }
h2 + h3 { margin-top: 0.5rem; }
a { color: var(--violet); text-underline-offset: 0.2em; }
:focus-visible { outline: 3px solid var(--violet); outline-offset: 2px; }
.subtitle { color: var(--muted); margin: 0 0 1.5rem; font-variant-numeric: tabular-nums; }
section { background: var(--paper); padding: 1.5rem clamp(1rem, 3vw, 2rem); margin-bottom: 1.25rem; border: 1px solid #c4cbd5; box-shadow: 0 18px 30px -26px rgba(27, 33, 48, 0.5); }
.table-wrap { overflow-x: auto; border: 1px solid var(--rule); }
table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
th, td { padding: 0.55rem 0.6rem; border-bottom: 1px solid var(--hair); text-align: left; vertical-align: top; }
tr:last-child td { border-bottom: 0; }
th { color: var(--muted); font-weight: 700; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; background: var(--paper-2); border-bottom: 1px solid var(--rule); }
td.num { white-space: nowrap; font-family: var(--typed); font-weight: 700; font-size: 0.95rem; }
ol, ul { padding-left: 1.25rem; }
.disclaimer { border: 1px solid var(--warn); background: var(--warn-bg); color: var(--ink); padding: 0.85rem 1.1rem; box-shadow: none; }
.disclaimer p { margin: 0; }
.unsupported { background: var(--warn-bg); border: 3px double var(--warn); padding: 0.9rem 1.1rem; margin: 1rem 0; color: var(--ink); }
.unsupported strong:first-child { color: var(--warn); }
.unsupported ul { margin: 0.5rem 0 0; }
.unsupported li { margin-bottom: 0.35rem; }
.guide-note { background: var(--paper); border: 1px solid var(--rule); padding: 0.85rem 1.1rem; margin: 1rem 0; }
.guide-note strong:first-child { color: var(--violet); }
.guide-note a { font-weight: 700; }
.badge { display: inline-block; padding: 0 0.4rem; border: 2px solid currentColor; font-family: var(--cond); font-stretch: 75%; font-weight: 850; text-transform: uppercase; letter-spacing: 0.05em; font-size: 0.85rem; }
.badge.warn { color: var(--warn); }
.badge.ok { color: var(--ok); }
button.copy { background: var(--paper); color: var(--ink); border: 1px solid var(--ink); padding: 0.2rem 0.55rem; cursor: pointer; font: 700 0.75rem/1.2 system-ui, sans-serif; text-transform: uppercase; letter-spacing: 0.04em; white-space: nowrap; margin-left: 0.2rem; }
button.copy:hover { background: var(--ink); color: var(--paper); }
button.copy:active { background: var(--violet); border-color: var(--violet); color: #fff; }
code { background: var(--paper-2); padding: 0 0.3rem; border: 1px solid var(--hair); font-size: 0.9em; }
h4 { margin: 1.25rem 0 0.5rem; font-size: 1rem; }
h4:first-child { margin-top: 0; }
.obligation-card { border-top: 1px solid var(--hair); padding: 1rem 0 0.25rem; }
.obligation-card h4 { margin-top: 0; }
.obligation-card p:last-child { margin-bottom: 0; }
small { color: var(--muted); }
@media print { body { background: #fff; } button.copy { display: none; } section { box-shadow: none; break-inside: avoid; } }
`;

const COPY_SCRIPT = `
document.querySelectorAll('button.copy').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const text = btn.getAttribute('data-copy') || '';
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const area = document.createElement('textarea');
      area.value = text; document.body.appendChild(area); area.select();
      document.execCommand('copy'); area.remove();
    }
    const original = btn.textContent;
    btn.textContent = 'Copiado!';
    setTimeout(() => { btn.textContent = original; }, 1200);
  });
});
`;

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function brDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function copyButton(text) {
  return `<button type="button" class="copy" data-copy="${escapeHtml(text)}">Copiar</button>`;
}

function priorYearNote(report) {
  const prev = report.year - 1;
  if (report.priorYearSource === "json") {
    return `<div class="guide-note"><strong>Valores do ano anterior:</strong> carregados do arquivo
      <code>irpf-${prev}.json</code> que você gerou no ano passado. Você não precisa buscar esses números manualmente.</div>`;
  }
  if (report.priorYearSource === "prior_statement") {
    return `<div class="guide-note"><strong>Valores do ano anterior:</strong> calculados a partir do extrato de ${prev}
      que você enviou (valor de cada ação no fim daquele extrato × PTAX da mesma data). Confira com a sua declaração
      do ano passado — o valor que vale é o que você declarou.</div>`;
  }
  if (report.isFirstIbkrYear) {
    return `<div class="guide-note"><strong>Primeiro ano na IBKR:</strong> como a conta foi aberta neste ano, a coluna
      &ldquo;valor em 31/12/${prev}&rdquo; no IRPF deve ser <strong>R$ 0,00</strong> para todos os ativos. O extrato
      confirma isso: o campo <em>Prior Total</em> do NAV é zero.</div>`;
  }
  return `<div class="guide-note"><strong>Atenção — valores do ano anterior não encontrados.</strong> A coluna
    &ldquo;BRL ano ant.&rdquo; abaixo está zerada, mas você já tinha investimentos na IBKR em 31/12/${prev}.
    Para preenchê-la, faça uma destas opções:
    <ol>
      <li>Gere o relatório de novo enviando o arquivo <code>irpf-${prev}.json</code> (baixado no ano passado); ou</li>
      <li>Gere de novo enviando também o <strong>extrato de ${prev}</strong> (Activity Statement de 1º/jan a 31/dez/${prev}); ou</li>
      <li>Copie os valores da sua declaração de IRPF do ano passado (coluna &ldquo;Situação em 31/12/${prev}&rdquo;).</li>
    </ol>
    <a href="${SITE_URL}/gerar.html">Abrir a página de geração</a></div>`;
}

function situationNotes(report) {
  const notes = [];
  if (report.unsupportedNotes?.length) {
    notes.push(`<div class="unsupported"><strong>Atenção — parte deste extrato não é calculada corretamente:</strong>
      <ul>${report.unsupportedNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ul>
      Os totais que incluem esses itens (ganho total, vendas do mês, dividendos) também podem estar errados.</div>`);
  }
  if (report.valuationDate !== `${report.year}-12-31`) {
    notes.push(`<div class="guide-note"><strong>Período parcial:</strong> este extrato vai só até
      ${brDate(report.valuationDate)}, não o ano completo. Os valores são <strong>provisórios</strong> — para o IRPF
      final, exporte de novo com o período de 1º de janeiro a 31 de dezembro de ${report.year}.</div>`);
  }
  notes.push(priorYearNote(report));
  return notes.join("\n");
}

function obligationsSection(report) {
  const cbe = report.cbe;
  const badgeClass = cbe.cbeRequired ? "warn" : "ok";
  const cbeStatus = cbe.cbeRequired ? "Sim" : "Não";
  return `
    <p>Além do IRPF, quem investe no exterior pode ter <strong>outras obrigações</strong>. Este relatório ajuda a
    identificar se você precisa se preocupar com cada uma, mas <strong>não substitui</strong> o envio oficial.</p>

    <div class="obligation-card">
      <h4>DARF — guia de pagamento de imposto</h4>
      <p><strong>O que é:</strong> a guia para pagar imposto sobre lucro na venda de ações. É um pagamento
      <strong>mensal</strong>, separado do IRPF anual.</p>
      <p><strong>Quando pode ser necessário:</strong> se, no mesmo mês, você vendeu ações com lucro <strong>e</strong>
      o total vendido (em reais) passou de <strong>R$ 35.000</strong>. Veja a seção 3 para a verificação mês a mês.</p>
      <p><strong>O que este relatório não faz:</strong> emitir a DARF, calcular o imposto exato nem pagar. Isso é feito
      no site da Receita Federal ou com um contador.</p>
    </div>

    <div class="obligation-card">
      <h4>GCAP — programa de ganhos de capital</h4>
      <p><strong>O que é:</strong> programa da Receita Federal para declarar e calcular o imposto sobre lucro na venda
      de ações, geralmente junto com a DARF do mesmo mês.</p>
      <p><strong>O que este relatório faz:</strong> lista cada venda com proventos, custo e ganho em reais (seção 1),
      que servem de base para o GCAP. Preencher e transmitir o GCAP é com você.</p>
    </div>

    <div class="obligation-card">
      <h4>CBE — Capitais Brasileiros no Exterior</h4>
      <p><strong>O que é:</strong> declaração anual ao Banco Central (não à Receita) sobre bens no exterior.</p>
      <p><strong>Quando pode ser necessário:</strong> se em 31 de dezembro você tinha mais de <strong>USD 100.000</strong>
      investidos no exterior, ou se enviou mais de <strong>USD 100.000</strong> ao exterior no ano (remessas). Há também
      obrigação trimestral para valores acima de USD 1 milhão.</p>
      <p><strong>Sua situação neste extrato:</strong><br>
      <span class="badge ${badgeClass}">CBE necessária? ${cbeStatus}</span><br>
      <small>${escapeHtml(cbe.reason)}</small><br>
      <small>Patrimônio estimado: ${fmtUsd(cbe.navUsd)} · Remessas no ano: ${fmtUsd(cbe.depositsUsd)}</small></p>
      <p><strong>O que este relatório não faz:</strong> gerar nem enviar a CBE, que é feita no sistema do Banco Central.</p>
    </div>

    <div class="guide-note"><strong>Resumo:</strong> IRPF (anual, Receita Federal) · DARF + GCAP (mensal, quando há
    vendas com lucro acima do limite) · CBE (anual, Banco Central, acima de USD 100 mil). Na dúvida, consulte um contador.</div>`;
}

function nextYearSteps(report) {
  const { year } = report;
  const next = year + 1;
  return `
    <p>Junto com este relatório, a ferramenta gerou o arquivo <code>irpf-${year}.json</code>.
    <strong>Guarde esse arquivo</strong> (junto com este relatório e o extrato CSV) — ele é necessário para a
    declaração do ano que vem.</p>

    <h4>Por que ele é importante?</h4>
    <p>Na ficha <strong>Bens e Direitos</strong>, cada ativo tem duas colunas: a situação no fim do ano declarado e a
    do fim do ano anterior. Esse arquivo guarda os valores em reais de ${brDate(report.valuationDate)}, que viram a
    coluna &ldquo;31/12/${year}&rdquo; quando você declarar ${next}.</p>

    <h4>Como usar no ano que vem</h4>
    <ol>
      <li>Exporte da IBKR o Activity Statement de ${next} (1º de janeiro a 31 de dezembro de ${next}).</li>
      <li>Abra <a href="${SITE_URL}/gerar.html">${SITE_URL.replace("https://", "")}/gerar.html</a>.</li>
      <li>Escolha o ano ${next}, envie o extrato <strong>e</strong> este arquivo <code>irpf-${year}.json</code>.</li>
      <li>Baixe o relatório e o novo arquivo <code>irpf-${next}.json</code> — e guarde-o para o ano seguinte.</li>
    </ol>

    <div class="disclaimer"><strong>Privacidade:</strong> o arquivo JSON, este relatório e o extrato têm dados da sua
    conta. Guarde-os num lugar seguro (por exemplo, uma pasta &ldquo;IRPF&rdquo; no computador ou no seu armazenamento
    em nuvem) e não compartilhe publicamente.</div>`;
}

function table(headers, rows, emptyText, footer = "") {
  const body = rows.length ? rows.join("") : `<tr><td colspan="${headers.length}">${emptyText}</td></tr>`;
  return `<div class="table-wrap"><table>
    <thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
    <tbody>${body}${footer}</tbody>
  </table></div>`;
}

export function generateReportHtml(report, { generatedAt = new Date() } = {}) {
  const prev = report.year - 1;
  const bensRows = report.bensDireitos.map(
    (item) => `<tr>
      <td>${escapeHtml(item.symbol)}</td>
      <td>${escapeHtml(item.country)}</td>
      <td class="num">${plain(item.quantity)}</td>
      <td class="num">${fmtUsd(item.valueUsd)}</td>
      <td class="num">${fmtBrl(item.valueBrl)} ${copyButton(fmtBrl(item.valueBrl))}</td>
      <td class="num">${fmtBrl(item.priorBrl)}</td>
      <td>${escapeHtml(item.description)} ${copyButton(item.description)}</td>
    </tr>`,
  );
  const cashDescription = "Interactive Brokers LLC - EUA - Saldo em conta USD";
  const cashRow = `<tr>
      <td colspan="3"><strong>Caixa USD</strong></td>
      <td class="num">${fmtUsd(report.cashUsd)}</td>
      <td class="num">${fmtBrl(report.cashBrl)} ${copyButton(fmtBrl(report.cashBrl))}</td>
      <td class="num">${report.priorYearSource === "nav_zero" ? fmtBrl("0") : "—"}</td>
      <td>${cashDescription} ${copyButton(cashDescription)}</td>
    </tr>`;

  const divRows = report.dividends.map(
    (item) => `<tr>
      <td>${escapeHtml(item.symbol)}</td>
      <td class="num">${brDate(item.date)}</td>
      <td class="num">${fmtUsd(item.amountUsd)}</td>
      <td class="num">${item.ptax.toFixed(4)}</td>
      <td class="num">${fmtBrl(item.amountBrl)}</td>
    </tr>`,
  );
  const divFooter = `<tr><td colspan="4"><strong>Total</strong></td>
    <td class="num"><strong>${fmtBrl(report.totalDividendsBrl)}</strong> ${copyButton(fmtBrl(report.totalDividendsBrl))}</td></tr>`;

  const gainRows = report.capitalGains.map(
    (sale) => `<tr>
      <td>${escapeHtml(sale.symbol)}</td>
      <td class="num">${brDate(sale.date)}</td>
      <td class="num">${plain(sale.quantity)}</td>
      <td class="num">${fmtUsd(sale.proceedsUsd)}</td>
      <td class="num">${sale.ptax.toFixed(4)}</td>
      <td class="num">${fmtBrl(sale.proceedsBrl)}</td>
      <td class="num">${fmtBrl(sale.costBrl)}</td>
      <td class="num">${fmtBrl(sale.gainBrl)}</td>
    </tr>`,
  );
  const gainFooter = `<tr><td colspan="7"><strong>Total ganho</strong></td>
    <td class="num"><strong>${fmtBrl(report.totalCapitalGainBrl)}</strong></td></tr>`;

  const monthlyRows = report.monthlySales.map(
    (check) => `<tr>
      <td>${check.yearMonth.slice(5)}/${check.yearMonth.slice(0, 4)}</td>
      <td class="num">${fmtBrl(check.proceedsBrl)}</td>
      <td><span class="badge ${check.needsDarf ? "warn" : "ok"}">${check.needsDarf ? "Sim" : "Não"}</span></td>
    </tr>`,
  );

  const validation = report.validationNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join("");
  const generated = generatedAt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>IRPF ${report.year} — Relatório IBKR</title>
  <style>${REPORT_FONT_CSS}${REPORT_CSS}</style>
</head>
<body>
<main>
  <h1>IRPF ${report.year} — Relatório a partir do extrato da IBKR</h1>
  <p class="subtitle">Data de valoração: ${brDate(report.valuationDate)} · PTAX de venda usada: ${report.endPtax.toFixed(4)} ·
  Gerado em ${escapeHtml(generated)} por <a href="${SITE_URL}">${SITE_URL.replace("https://", "")}</a></p>

  <section class="disclaimer">
    <p><strong>Aviso:</strong> este relatório é apenas informativo e não é assessoria fiscal. Regras mudam e valores
    de um ano incompleto são provisórios. Confira tudo com um contador antes de enviar a declaração.</p>
  </section>

  ${situationNotes(report)}

  <section>
    <h2>1. Valores para o IRPF</h2>
    <h3>Bens e Direitos — Grupo 04 / Código 03 (ações no exterior)</h3>
    <p>Crie um item para cada ativo e para o caixa em USD. Use o botão <em>Copiar</em> para colar a discriminação e os valores.</p>
    ${table(
      ["Ativo", "Bolsa / país", "Qtd", "USD", `Situação em ${brDate(report.valuationDate)}`, `Situação em 31/12/${prev}`, "Discriminação"],
      bensRows,
      "Nenhuma posição em ações.",
      cashRow,
    )}

    <h3>Rendimentos Isentos — Código 05 (dividendos do exterior)</h3>
    <p>Cada dividendo é convertido com a PTAX da data do pagamento.</p>
    ${table(["Ativo", "Data", "USD", "PTAX", "BRL"], divRows, "Nenhum dividendo no ano.", divFooter)}

    <h3>Ganho de capital (custo médio em reais)</h3>
    <p>Custo médio calculado em reais considerando todas as compras do extrato e o custo das ações que você já tinha, vindo do arquivo <code>.json</code> ou do extrato do ano anterior (regra brasileira, não o FIFO da IBKR).</p>
    ${table(
      ["Ativo", "Data", "Qtd", "Proventos USD", "PTAX", "Proventos BRL", "Custo BRL", "Ganho BRL"],
      gainRows,
      "Nenhuma venda no ano.",
      gainFooter,
    )}
  </section>

  <section>
    <h2>2. Conferência do extrato</h2>
    ${validation ? `<ul>${validation}</ul>` : "<p>Nenhuma divergência detectada.</p>"}
  </section>

  <section>
    <h2>3. Vendas por mês — limite de R$ 35.000 (DARF)</h2>
    ${table(["Mês", "Total vendido (BRL)", "Passou do limite?"], monthlyRows, "Sem vendas no ano.")}
  </section>

  <section>
    <h2>4. Outras obrigações: DARF, GCAP e CBE</h2>
    ${obligationsSection(report)}
  </section>

  <section>
    <h2>5. Guarde o arquivo irpf-${report.year}.json para o ano que vem</h2>
    ${nextYearSteps(report)}
  </section>
</main>
<script>${COPY_SCRIPT}</script>
</body>
</html>
`;
}
