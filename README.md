# Invista em Paz

Free tools for your money, all on one site: https://invistaempaz.joaovictornsv.dev

Repository: https://github.com/joaovictornsv/ferramentas-invista-em-paz

| Path | Tool | Folder |
| --- | --- | --- |
| `/` | Landing page: pick a tool | `site/` |
| `/ibkr-ir/` | IRPF report from the Interactive Brokers statement | `ibkr-ir/` |
| `/btc-view/` | Average BTC price from Binance or Bipa | `btc-view/` |
| `/comprar-ou-alugar/` | Buy or rent a home | `comprar-ou-alugar/` |
| `/estudos/etica/` | Study: ethics ranking of 103 companies | `estudos/etica/` |
| `/estudos/brasil-exterior/` | Study: investing in Brazil or abroad | `estudos/brasil-exterior/` |
| `/pdfs/*.pdf` | PDFs linked from the landing (rankings) | `pdfs/` |

Every tool runs in the browser. There is no build step: each folder is served as it is.

## Layout

```
site/                  landing page (no JS), its icons and og.png (1200x630)
ibkr-ir/, btc-view/    each with web/ (what is served), tests/ and their own README/TECH_README
comprar-ou-alugar/     one HTML file plus icons
estudos/               study pages (static HTML, no JS), estudos.css, img/ (SVG charts, share images)
pdfs/                  PDFs linked from the landing; pdfs/img/ holds each one's first page (JPEG thumbnail)
estudos/_dados/        the numbers behind the charts (in git, not in the image)
scripts/estudos-graficos.mjs  rebuilds estudos/img/*.svg from estudos/_dados/ (run by hand: node scripts/estudos-graficos.mjs)
nginx/default.conf     one server; each tool's path keeps its own headers
nginx/snippets/        the CSP and security headers of each tool
Dockerfile             nginx:1.27-alpine, copies each tool to its path
scripts/smoke.sh       builds the image and checks status codes and CSP of every path
```

The history of the three old repos (joaovictornsv/ibkr-ir, btc-view, comprar-ou-alugar) was kept: `git log -- btc-view/` shows it.

## Run locally

```bash
docker build -t invistaempaz . && docker run --rm -p 8080:8080 invistaempaz   # http://localhost:8080
scripts/smoke.sh                                                               # image + header checks
(cd ibkr-ir && npm test) && (cd btc-view && npm test)
```

## Security headers

Each tool keeps the exact CSP it had as a separate site, set per path in `nginx/snippets/`:

- landing: no scripts, only its own files;
- `btc-view`: only its own files, no outside calls;
- `ibkr-ir`: its own files plus `connect-src https://olinda.bcb.gov.br` (PTAX);
- `comprar-ou-alugar`: inline CSS/JS plus Google Fonts;
- `estudos`: same as the landing (no scripts, no inline styles, so charts are SVG files, never `style=""`).

In nginx, an `add_header` inside a `location` drops every header set outside it. That is why each nested
location includes its tool's snippet again. When you add a location, include the snippet, then run `scripts/smoke.sh`.

A new tool: put it in its own folder, add a `location ^~ /<tool>/` block with its own header snippet,
a `location = /<tool>` redirect, a `COPY` line in the Dockerfile, a line in `.dockerignore`, a card in `site/index.html`
and its paths in `scripts/smoke.sh`.

## Deploy (Quave ONE)

- `.github/workflows/site.yml`: runs both test suites and the image smoke test on every push and PR; deploys `main` when all pass.
- `.github/workflows/prices.yml`: daily, refreshes `btc-view/web/data/`, runs its tests, commits and deploys.
- Needs the repository variable `QUAVEONE_ENV` (environment name) and the secret `QUAVEONE_ENV_TOKEN`.
- Health check: `/healthz`.
