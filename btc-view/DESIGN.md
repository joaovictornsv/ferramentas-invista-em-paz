# btc-view: design

**Direction: a quiet ledger.** Paper-colored background, hairline rules instead of shadows, figures in a monospaced face, one amber accent. It should feel like a well-kept account book, not a trading app: no neon, no gradients, no moving tickers.

## Type

- **Instrument Sans** (variable, 400–700) for text and headings. Headings are tight (`letter-spacing: -0.02em`), weight 600–650.
- **JetBrains Mono** (variable) for every number: cards, tables, the lede's figures, chart tooltips. Always `tabular-nums`.
- Both are self-hosted in `web/fonts/` (OFL). No font requests at runtime.

## Color

Tokens live in `:root` in `css/site.css`, with a dark set under `prefers-color-scheme: dark`.

| Token | Light | Use |
| ----- | ----- | --- |
| `--bg` | `#f5f4f0` | page |
| `--surface` | `#ffffff` | cards, tables, charts |
| `--ink` | `#15171c` | text, primary buttons, pressed toggles |
| `--muted` | `#5b5f68` | labels, secondary text |
| `--line` | `#dcd9d1` | hairline rules |
| `--accent` | `#b45309` | links, focus, BTC price line, step numbers |
| `--pos` / `--neg` | `#17733d` / `#b42318` | profit / loss, buys / sells |
| `--info` | `#2f5fb3` | average-cost line, wallet moves |

Profit and loss always carry a sign (`+`/`−`) as well as a color, so meaning never depends on color alone.

## Components

- **Cards**: one bordered grid, cells divided by hairlines. Label (13px, muted) → big figure (mono, 22px) → sub-lines.
- **Segmented toggles** for period and currency. A disabled option is struck through and has an info icon explaining why.
- **Info icon**: an 18px circled serif "i" `<button>` that opens a native `popover`; a text variant ("dia", "recente") marks rows priced differently. Text comes from `js/core/explain.js`.
- **Alerts**: amber box above the summary for problems that change the numbers (unpriced or oversold history); red for errors; a grey left-rule note below the cards for neutral facts (USD-only history, unrecognized operations).
- **Landing**: plain-language copy for non-technical readers. Trust cards ("É seguro?", "Os números são confiáveis?") answer in two lines and keep details in a "Saiba mais" `<details>`; how-to steps are three cards with an icon each. Icons are inline SVG strokes in `currentColor`.
- **Charts**: hand-made SVG, 1.75px lines, buys as green circles sized by amount, sells as red squares, the average cost as a dashed blue line, the last sale as a dashed vertical rule.

## Layout

Max width 1120px with 16px gutters. Everything works at 360px: cards stack, tables scroll horizontally inside their frame, the page itself never scrolls sideways.
