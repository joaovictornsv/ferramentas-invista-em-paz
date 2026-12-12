# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Brazilian individuals who hold US-listed stocks and ETFs at Interactive Brokers (IBKR) and file their own IRPF (Declaração de Imposto de Renda Pessoa Física) once a year. Mostly non-technical: they know their way around the Receita's IRPF program but not CSVs, cost-basis rules or PTAX. They arrive wary of handing financial data to a website, and they use the tool in a single sitting during declaration season (March–May), usually on a laptop with the IRPF program open beside the browser.

## Product Purpose

Read the IBKR Activity Statement (CSV) and produce the values the IRPF asks for: Bens e Direitos (Grupo 04 / Código 03, plus the USD cash balance), Rendimentos Isentos (dividends, Código 05), capital gains per sale using Brazilian average-cost rules in reais, and warnings about DARF, GCAP and CBE. Success is a visitor who trusts the tool enough to upload their statement, downloads both output files, and copies each value into the declaration without retyping.

## Positioning

Everything runs in the visitor's browser: the statement is never uploaded, there is no account, login or storage, and a Content-Security-Policy restricts the page to its own origin and the Banco Central PTAX API. The math is deterministic (no AI, same input → same output), uses the official PTAX of each transaction's date, and is open source and covered by automated tests. It is free.

## Operating Context

- Landing page (`web/index.html`): answers "is it safe?" and "can I trust the math?" before asking for the file; holds the export guide, the files-to-keep guide and the FAQ.
- Generator (`web/gerar.html`): three steps (statement CSV, calendar year, how to obtain prior-year values: prior `irpf-ANO.json`, first year, or prior statement), then a download screen.
- Generated report (`irpf-ANO.html`, built by `web/js/core/report.js`): opened offline next to the IRPF program, with a Copy button beside every value. The companion `irpf-ANO.json` must be kept and uploaded the following year.
- Visitors keep a yearly folder (`IRPF/2025/…`) with the CSV, the report and the JSON.

## Capabilities and Constraints

- Static site served by nginx; vanilla HTML/CSS/JS modules, no build step. CSP allows styles/fonts from Google Fonts, connections only to self and `olinda.bcb.gov.br`.
- Covers stocks and ETFs traded in USD. Not covered: options, splits/reverse splits (corporate actions), trades or dividends in other currencies, sales of shares bought before the statement period; the report warns when the statement contains these.
- Portuguese (pt-BR) only. Light theme only.
- Copy and facts are fixed for design work: layout and visuals may change; claims and factual copy may not without the owner's approval.

## Brand Commitments

- Name: "IBKR para IRPF". Unofficial, no affiliation with Interactive Brokers; "Não é assessoria fiscal" must stay visible.
- Voice: plain Portuguese, second person, reassuring and concrete, explains jargon (PTAX, código aberto) in everyday words.

## Evidence on Hand

- Example statement: `web/exemplo/extrato-exemplo.csv` (synthetic data, real PTAX), used by "Testar com um exemplo".
- Real report output can be generated from it; sample figures on the landing page come from it.
- Public repository: github.com/joaovictornsv/ferramentas-invista-em-paz (folder ibkr-ir). Contact: hi@joaovictornsv.dev.
- No testimonials, user counts, press or endorsements exist; none may be invented.

## Product Principles

1. Trust is earned before the upload: answer safety and correctness before asking for the file.
2. Show, don't claim: demonstrate with the real report format and real PTAX math.
3. One sitting, no memory: the site keeps nothing, so every output the visitor must keep is made unmissable.
4. Honest about limits: unsupported cases are named up front and flagged in the report.

## Accessibility & Inclusion

Audience includes older and non-technical investors: readable body sizes, high contrast, large click targets, keyboard-operable forms and copy buttons, no reliance on color alone for status.
