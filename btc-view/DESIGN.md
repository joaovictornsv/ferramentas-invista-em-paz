---
name: btc-view
description: Average BTC price from a Binance transaction history, computed in the browser.
colors:
  paper: "#f3f4f7"
  surface: "#ffffff"
  sunk: "#e7e9ee"
  ink: "#0d0f14"
  muted: "#4d515b"
  line: "#d0d3da"
  rule: "#0d0f14"
  grid: "#e4e6eb"
  cobalt: "#1d3fd6"
  on-cobalt: "#ffffff"
  on-cobalt-muted: "#d3dbff"
  on-cobalt-line: "rgb(255 255 255 / 0.28)"
  on-ink-muted: "#c9ccd4"
  yellow: "#ffd23f"
  yellow-soft: "#fff3c2"
  vermilion: "#e2401c"
  pos: "#0e6e36"
  neg: "#bf2e0e"
  neg-soft: "#fde8e1"
  pos-on-yellow: "#0a5229"
  neg-on-yellow: "#9a2208"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(42px, 5.8vw, 78px)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
    fontVariation: "\"wdth\" 125"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(32px, 4.2vw, 52px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
    fontVariation: "\"wdth\" 125"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(24px, 2.6vw, 32px)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontVariation: "\"wdth\" 115"
  lede:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(20px, 2.6vw, 32px)"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  lead:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(18px, 1.6vw, 20px)"
    fontWeight: 400
    lineHeight: 1.5
  numeral:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1
    fontVariation: "\"wdth\" 125"
  figure:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\""
    fontVariation: "\"wdth\" 92"
  heading-sm:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.015em"
    fontVariation: "\"wdth\" 112"
  heading-xs:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
    fontVariation: "\"wdth\" 110"
  brand:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    letterSpacing: "-0.01em"
    fontVariation: "\"wdth\" 125"
  subhead:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
  caption:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.5
    fontFeature: "\"tnum\""
  code:
    fontFamily: "ui-monospace, \"SF Mono\", Menlo, Consolas, monospace"
    fontSize: "0.88em"
    fontWeight: 400
rounded:
  none: "0px"
  circle: "50%"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  block: "64px"
  section: "96px"
components:
  button-primary:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "48px"
    padding: "0 22px"
  button-primary-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
  button-default:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.none}"
    height: "48px"
    padding: "0 22px"
  button-default-hover:
    backgroundColor: "{colors.cobalt}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.on-cobalt}"
    rounded: "{rounded.none}"
  button-ghost-hover:
    backgroundColor: "{colors.on-cobalt}"
    textColor: "{colors.cobalt}"
  button-small:
    height: "36px"
    padding: "0 14px"
  site-header:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.on-cobalt}"
    height: "64px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "18px 20px 20px"
  card-key:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
  segmented-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    height: "38px"
  alert-warning:
    backgroundColor: "{colors.yellow-soft}"
    textColor: "{colors.ink}"
    padding: "14px 18px"
  alert-error:
    backgroundColor: "{colors.neg-soft}"
    textColor: "{colors.ink}"
    padding: "14px 18px"
  drop-zone:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "48px 20px"
  drop-zone-over:
    backgroundColor: "{colors.yellow-soft}"
  popover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "14px 16px"
---

# Design System: btc-view

## Overview

**Creative North Star: "The Constructed Average"**

The average price is a construction you can see. Purchases are set as squares on a strict grid, and the average is one yellow bar drawn through them. The world is 1950s–70s Brazilian concrete design (Bienal de São Paulo posters, ESDI identity programs): flat cobalt fields, ink black, cool white paper, square corners, heavy expanded type. Nothing glows, nothing is rounded, nothing floats except what actually opens over the page.

Both pages share one shell: a cobalt header, cobalt fields for the moments that ask the visitor to act (landing hero, the how-to band, the upload step), then white-on-paper working surfaces framed by ink rules. The report reuses the landing's one idea: the average price is yellow wherever it appears, in the hero bar, the summary card and the chart.

It rejects the category's dark trading dashboard, the previous cream ledger, bank blue-grey, and anything playful or AI-glossy. It is a single light theme by explicit user choice; there is no dark mode.

**Key Characteristics:**
- Cobalt fields, ink rules, white surfaces on cool paper.
- One yellow, reserved for the average price and primary actions.
- Archivo variable: expanded and heavy for display, normal width for reading, tabular figures for every number.
- Squares and circles as the only shapes; no rounded corners.
- Flat: depth comes from rules and fields, shadows only on popovers.
- Fully self-hosted: no external requests at runtime.

## Colors

A poster palette: one saturated field color, ink, paper, and two signal colors that each mean exactly one thing.

### Primary
- **Concrete Cobalt** (#1d3fd6): the field. Header on both pages, landing hero, the "Como usar" band, the upload step, step badges, links, focus rings on light ground, the price line in charts, the drop-zone icon tile. Also `theme-color` and the favicon ground.

### Secondary
- **Signal Yellow** (#ffd23f): the average price and the primary CTA. Hero average bar and its key square, the `.key` row of the sample figures, the summary card `.card.key`, the chart average band, `.btn.primary`.
- **Pale Signal** (#fff3c2): a soft yellow for states only: drop-zone hover and drag-over, warning alerts, and the highlighted method entry when linked by anchor (`:target`).
- **Vermilion** (#e2401c): sells, as marks (chart sell squares, table sell markers, legend swatch).

### Neutral
- **Ink** (#0d0f14): text, default buttons, pressed toggles, all 2px and 4px rules (`--rule`), the footer ground, chart buy dots and the cost line.
- **Muted Ink** (#4d515b): labels, secondary copy, chart axis text.
- **Cool Paper** (#f3f4f7): page background. **Surface** (#ffffff): cards, tables, charts, panels. **Sunk** (#e7e9ee): table header and total rows, hover fill, inline code.
- **Hairline** (#d0d3da): 1px dividers between rows and cells. **Grid** (#e4e6eb): chart gridlines.
- **On-cobalt** text is white; secondary text on cobalt is #d3dbff; dividers on cobalt are white at 28%. Footer text on ink is #c9ccd4.

### Profit and loss
- **Gain** (#0e6e36) and **Loss** (#bf2e0e) for figures on white; **Loss Wash** (#fde8e1) behind error alerts.
- On the yellow card the signs darken to #0a5229 and #9a2208 to keep 4.5:1.

### Named Rules
**The One Yellow Rule.** Yellow means "your average price" or "do this next". If a yellow element is neither, it is wrong; Pale Signal is for states (drag-over, warning, linked entry), never for decoration.

**The Sign-and-Color Rule.** Profit and loss always carry a `+` or `−` sign as well as a color, so meaning never depends on color alone.

**The Field Rule.** Cobalt is a field, not a highlight. On cobalt, text is white or #d3dbff, rules are white, and the focus ring turns yellow.

## Typography

**Display, Body and Figure Font:** Archivo (variable, wdth 62–125, wght 100–900, OFL), self-hosted from `web/fonts/archivo-latin-wdth-wght-normal.woff2`, with a system sans fallback. One family carries everything; width and weight do the work a second face would.

**Code Font:** the system monospace stack (ui-monospace, "SF Mono", Menlo, Consolas) at 0.88em on a Sunk ground. It is the only non-Archivo face and appears only in inline `code` for literal strings such as file names or "(UTC-3)".

### Scale
One fixed scale: **13 / 14 / 15 / 16 / 18 / 20 / 24 / 32px**, plus five fluid steps whose endpoints sit on it (or on 42, 52 and 78px for the largest heads). A new size joins the scale here before it appears in CSS.

### Hierarchy
- **Display** (800, clamp(42px, 5.8vw, 78px), line-height 0.98, −0.03em, wdth 125): the landing hero headline only.
- **Headline** (800, clamp(32px, 4.2vw, 52px), 1, −0.025em, wdth 125): landing section heads. The upload step title uses clamp(32px, 4.4vw, 52px) at line-height 1.02.
- **Title** (800, clamp(24px, 2.6vw, 32px), 1.1, −0.02em, wdth 115): report block heads, each on a 2px ink rule.
- **Lede** (500, clamp(20px, 2.6vw, 32px), 1.3, −0.015em): the report's one-sentence answer; its figures go to 800 and never wrap.
- **Lead** (400, clamp(18px, 1.6vw, 20px), 1.5): the hero lead under the display line.
- **Numeral** (800, 32px, 1, wdth 125): how-to step badge numerals; 24px on phones.
- **Figure** (800, 24px, 1.15, −0.02em, wdth 92, tabular): summary card values; normal width on phones.
- **Heading-sm** (800, 24px, 1.1, −0.015em, wdth 112): the trust questions.
- **Heading-xs** (700, 20px, 1.2, wdth 110): how-to step headings. The trust answer line (600, 1.4), the drop-zone title (700) and the yellow key figure in the hero panel (800, tabular) also sit at 20px.
- **Brand** (800, 20px, −0.01em, wdth 125): the header wordmark; the footer wordmark is 18px.
- **Subhead** (600, 18px): FAQ questions and the report takeaway. Section subheads and the upload intro are 18px at 400; method headings 18px at 700.
- **Body** (400, 16px, 1.55): running text and buttons (700, line-height 1).
- **Body-sm** (400, 15px): FAQ answers, method text, alerts, notes, the privacy line, the hero checklist, the sample figures, and the desktop header nav (500).
- **Label** (600, 14px): card labels, table text, filebar, popover text, footer, small buttons; the header nav drops to 14px on phones.
- **Caption** (500, 13px, tabular where numeric): captions, card sub-lines, table header cells (700) and small notes, chart axis text, legend, tooltips, info tags (600).

Outside the scale on purpose: the info icon's "i" is 11px (800) because it sits inside an 18px circle; text in the hero construction SVG is in viewBox units (12 and 14, 17 and 20 on phones), not CSS pixels.

### Named Rules
**The Tabular Rule.** Every number is set with `font-variant-numeric: tabular-nums`: cards, tables, the lede, chart labels, tooltips, the hero figures.

**The Width Rule.** Expanded width (115–125) is for headings and the brand; reading text stays at 100%. Never set body copy expanded.

**The One Scale Rule.** Font sizes come from 13 / 14 / 15 / 16 / 18 / 20 / 24 / 32px or the five fluid steps; no in-between sizes such as 13.5px. The hero construction's SVG text (viewBox units) is the only exception.

## Layout

- Container `.wrap`: max 1168px including gutters; gutter 16px on phones, 24px from 761px.
- Landing hero: 7/12 copy and 5/12 sample composition, 48px gap, 72px top and 88px bottom padding.
- Rhythm: landing sections 96px apart (72px at or below 760px); the cobalt band has 96px padding and a 112px top margin; report blocks 64px apart; section heads 40px above content.
- Summary cards: one framed grid, `repeat(auto-fit, minmax(200px, 1fr))`, cells divided by hairlines.
- Tables scroll horizontally inside their frame with a sticky header; the page never scrolls sideways at 360px.
- Breakpoints: 900px (hero to one column; the sample figure moves right after the buttons, the reassurance list after it; FAQ, footer and method go single column), 760px (trust and how-to stack; step badges sit left at 56px), 440px (the second header link hides).
- Phones and desktop are equal targets; check both.

## Elevation & Depth

Flat. Depth comes from cobalt fields against paper and from ink rules, never from shadows on cards or sections.

**Shadow Vocabulary**
- `--shadow` (`0 10px 30px rgb(13 15 20 / 0.16)`): only on things that float over the page: info popovers (`.pop`), chart tooltips (`.tip`) and the settings popover (`.settings-body`).
- The sticky table header draws its 2px ink underline as an inset `box-shadow`; that is a rule, not elevation.

### Named Rules
**The Rule Weights Rule.** 4px ink rule opens a landing list or section (trust items, how-to steps, FAQ). 2px ink rule frames and divides on the report (cards, tables, charts, block heads, filebar). 1px hairline separates rows and cells inside a frame. No other border weights.

## Shapes

Square corners everywhere (0 radius, including the native `select`). Circles appear only as: the second how-to step badge, the info icon, chart buy dots, and the matching buy/deposit markers in the legend and the transaction table. Sells are squares. Hero buys are squares sized by amount. Chevrons, plus and minus signs are drawn with borders or gradients, not typed glyphs. Inline icons are SVG strokes in `currentColor`.

## Components

**Buttons.** Solid, square, 48px high, 2px border, 700 16px text. Primary is yellow with ink text and turns white on hover. Default is ink and turns cobalt on hover. Secondary is outlined ink and fills ink on hover. Ghost lives on cobalt: white outline, fills white with cobalt text on hover. Small is 36px. Active nudges down 1px. Focus is a 3px outline (cobalt on light, yellow on cobalt).

**Header.** Cobalt on both pages, 64px. Brand mark is the favicon (one white square above and one below the yellow average bar, on cobalt) with a 1.5px white outline. The same mark ships as `web/img/favicon.svg`, `web/favicon.ico` (32px) and `web/img/apple-touch-icon.png` (180px). The share image `web/img/og.png` (1200×630) repeats the hero: the display headline on cobalt beside the construction and its yellow bar. Nav links are #d3dbff, white on hover; the current page gets a 2px yellow underline; the panel link is a 2px white-outlined box.

**Hero construction (signature).** An SVG on the cobalt field: white gridlines at 28%, twelve white squares placed by price and sized by amount, a 6px yellow average bar labeled with its value. Below it a white `dl` of sample figures with a 2px ink frame; the average row is yellow. The figure is captioned as an example.

**Summary cards.** One 2px ink frame, white cells divided by hairlines: label (14px 600 muted), figure (24px), sub-lines (13px). The average-price card is yellow (`.card.key`) with ink labels and darker sign colors.

**Segmented toggles.** 2px ink frame, 38px buttons split by 2px ink. Pressed is ink with white bold text. Disabled is struck through with an info icon explaining why.

**Info icon and popover.** 18px circled "i" button (800 11px) with a 12px larger touch area, muted, cobalt on hover; a square `tag` variant carries a word. Opens a native `popover`: white, 2px ink frame, `--shadow`, max 320px.

**Alerts and notes.** Warning: 2px ink frame on Pale Signal. Error: Loss frame on Loss Wash. Neutral notes: a 2px ink rule above muted text, no box.

**Drop zone.** On the cobalt upload field: white box with a 2px white border, cobalt icon tile; hover and drag-over turn the border yellow and the fill Pale Signal.

**Charts.** Hand-made SVG in a 2px ink frame, colors from CSS variables. Price line cobalt at 1.75px. Buys are ink circles sized by amount; sells vermilion squares; both with a 1px white stroke. The average is a 6px yellow band under a 1.5px ink dash (6 4); the legend swatch repeats it. Value chart: cobalt line over a 10% cobalt area, cost as a 1.5px ink step line. Tooltips: white, 2px ink frame, `--shadow`.

**Tables.** 2px ink frame, sticky Sunk header with a 2px ink underline, 1px hairline rows, cobalt 5% row hover, numbers right-aligned and tabular, totals on Sunk under a 2px ink rule. Operation markers: ink dot for buys and deposits, vermilion square for sells, cobalt ring for withdrawals.

**Motion.** One authored moment on the landing hero: the twelve squares settle in (scale from 0.2, 0.7s, staggered 50ms), then the average bar draws left to right with a `clip-path` (0.9s, from 0.75s), then its label appears (0.5s, from 1.3s). Easing `cubic-bezier(0.16, 1, 0.3, 1)`. Controls change color over 0.18s. All of it is skipped under `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** keep yellow (#ffd23f) for the average price and primary CTAs only.
- **Do** pair every profit or loss figure with a `+`/`−` sign; use #0a5229 and #9a2208 on yellow.
- **Do** frame working surfaces with 2px ink (#0d0f14) and open landing sections with a 4px ink rule.
- **Do** set every number in tabular figures.
- **Do** read chart colors from the CSS variables in `:root`, never hard-code them in JS.
- **Do** self-host every asset; the CSP is `'self'` only.
- **Do** check every change at 360px and at desktop width.

### Don't:
- **Don't** add a dark theme or `prefers-color-scheme` overrides; the single light theme is deliberate.
- **Don't** load fonts, scripts, styles or images from another origin.
- **Don't** use inline `style` attributes or `<style>` blocks; the CSP blocks them. Styles live in `web/css/site.css`.
- **Don't** round corners or add shapes beyond squares and the listed circles.
- **Don't** put shadows on cards, sections or buttons; `--shadow` is for popovers, tooltips and the settings popover.
- **Don't** use gradients as fills, glows, neon or moving tickers; this must not read as a trading app. (Gradients only draw small marks, such as the plus/minus and the legend dash.)
- **Don't** add a second entrance animation; the hero construction is the only one.
