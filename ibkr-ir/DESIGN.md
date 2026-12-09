---
name: IBKR para IRPF
description: A cartório desk where every trust fact is stamped onto a ruled sheet in violet ink.
colors:
  desk: "#e3e7ec"
  desk-line: "#c4cbd5"
  paper: "#fbfcfd"
  paper-2: "#f2f4f7"
  ink: "#1b2130"
  ink-2: "#485062"
  pencil: "#6b7383"
  rule: "#1b2130"
  hair: "#cfd5de"
  violet: "#5a2ca0"
  violet-soft: "#f0eaf8"
  green: "#0f6b4f"
  green-soft: "#e3f1eb"
  warn: "#8a4b00"
  warn-soft: "#fbf0dc"
  danger: "#a3221a"
  danger-soft: "#fbe9e7"
typography:
  display:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(2.9rem, 8.4vw, 6rem)"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 66"
  headline:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(2rem, 4.6vw, 3.4rem)"
    fontWeight: 880
    lineHeight: 0.95
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 70"
  page-title:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(2.3rem, 6vw, 3.8rem)"
    fontWeight: 900
    lineHeight: 0.92
    fontVariation: "'wdth' 66"
  title:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(1.6rem, 3vw, 2.2rem)"
    fontWeight: 880
    lineHeight: 1
    fontVariation: "'wdth' 70"
  subtitle:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 850
    lineHeight: 1.1
    letterSpacing: "0.02em"
    fontVariation: "'wdth' 74"
  body:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  lead:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "clamp(1.1rem, 1.6vw, 1.3rem)"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
    letterSpacing: "0.06em"
  button:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "0.04em"
    fontVariation: "'wdth' 80"
  stamp:
    fontFamily: "Archivo, Arial Narrow, system-ui, sans-serif"
    fontSize: "1.45rem"
    fontWeight: 900
    lineHeight: 1.02
    letterSpacing: "0.05em"
    fontVariation: "'wdth' 64"
  typed-value:
    fontFamily: "Courier Prime, Courier New, ui-monospace, monospace"
    fontSize: "clamp(1.5rem, 2.4vw, 1.9rem)"
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: "'tnum' 1"
  typed-note:
    fontFamily: "Courier Prime, Courier New, ui-monospace, monospace"
    fontSize: "0.9rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: "0px"
  stamp: "6px"
  seal: "50%"
spacing:
  gutter: "clamp(16px, 4vw, 64px)"
  sheet-pad: "clamp(20px, 4vw, 56px)"
  sheet-gap: "clamp(1.25rem, 3vw, 2.25rem)"
  folio: "76px"
  field: "0.7rem 1rem 1rem"
  cell: "1.25rem 1.4rem 1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0.95rem 1.5rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.paper}"
  button-primary-disabled:
    backgroundColor: "{colors.pencil}"
    textColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0.95rem 1.5rem"
    height: "3rem"
  button-secondary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  button-small:
    padding: "0.5rem 0.9rem"
    height: "2.5rem"
  stamp:
    textColor: "{colors.violet}"
    typography: "{typography.stamp}"
    rounded: "{rounded.stamp}"
    padding: "0.4rem 0.75rem"
  stamp-seal:
    textColor: "{colors.green}"
    typography: "{typography.stamp}"
    rounded: "{rounded.seal}"
    size: "10.5rem"
  stamp-warn:
    textColor: "{colors.warn}"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.typed-value}"
    rounded: "{rounded.none}"
    padding: "{spacing.field}"
    height: "8.5rem"
  copy-chip:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.05rem 0.45rem"
  copy-chip-done:
    textColor: "{colors.violet}"
  select:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.55rem 0.8rem"
    height: "2.9rem"
  dropzone:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "1.6rem 1rem"
  dropzone-hover:
    backgroundColor: "{colors.violet-soft}"
  dropzone-filled:
    backgroundColor: "{colors.green-soft}"
    textColor: "{colors.green}"
  step-num:
    textColor: "{colors.pencil}"
    rounded: "{rounded.none}"
    size: "2.2rem"
  step-num-done:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.paper}"
  callout:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.9rem 1.1rem"
  callout-warn:
    backgroundColor: "{colors.warn-soft}"
  callout-ok:
    backgroundColor: "{colors.green-soft}"
  callout-danger:
    backgroundColor: "{colors.danger-soft}"
  file-label:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0.3rem 0.2rem"
    width: "4.25rem"
---

# Design System: IBKR para IRPF

## Overview

**Creative North Star: "Cartório: carimbo e selo"**

Every page is a document lying on a cool grey desk, and the tool has visibly checked it. Bond sheets of *papel ofício* carry blue-black ink, one uniform hairline of ink boxes every form and table, and each trust fact lands on the sheet as a violet rubber stamp. The single green mark is the security seal of the Banco Central's PTAX. Nothing floats, glows or tilts except the stamps, which are the only things a clerk would press onto a page by hand.

The density is that of an official form: numbered folhas in a margin column, numbered campos in ruled grids, typewritten values that look exactly like what the visitor will paste into the IRPF program. Hierarchy comes from scale contrast between condensed black capitals and quiet regular prose, never from ornament. State is ink: a step that hasn't happened rests in pencil grey, the current one is inked, a finished one gets stamped. The same world runs, with more restraint, through the generator and the downloaded report.

It refuses the fintech look outright: no split hero with a floating product card, no badge row, no shadowed cards, no icon tiles, no emoji. The visitor is wary of handing over financial data; the page earns trust by looking like a checked document, not like a product pitch.

**Key Characteristics:**
- Cool grey desk, near-white sheets, blue-black ink; light theme only.
- One 1px ink rule for every box, grid and table inside a sheet; a lighter hairline for row dividers.
- Violet stamp ink for verification marks and active/done state; green only for the PTAX selo and success.
- Archivo condensed black caps for headlines, buttons and stamps; Archivo regular for prose; Courier Prime for typed values.
- Square corners everywhere except the stamps.
- Motion is a stamp pressing down once; with reduced motion the stamps simply rest in place.

## Colors

A near-monochrome stationery palette of cool greys and blue-black ink, with one stamp-pad violet and one security green used as marks, never as fills for whole areas.

### Primary
- **Stamp-Pad Violet** (violet): the ink of verification. Stamps ("Sim.", "Conferido", "Baixado", "Seu extrato não sai do seu computador"), the done step number, the done copy chip, the active folio number, the checked choice row, links, the focus ring, text selection, and the primary button's hover. In headlines it marks at most one word ("minutos") and the "para" of the wordmark.
- **Violet Wash** (violet-soft): the faint lilac tint under a checked radio row and a hovered dropzone. A background for state, never for content.

### Secondary
- **Security Green** (green): the round double-ruled PTAX selo, the filled dropzone (file accepted), the "ok" tag, the success callout and the report's ok badge.
- **Green Wash** (green-soft): background of the filled dropzone and the success callout ("Próximos passos").

### Tertiary
- **Sealing-Wax Amber** (warn): limits stamped as loudly as claims. The "Não é assessoria fiscal." stamp, "importante" / "não perca" tags, the "not covered" mark in the trust list, warning callouts, and the report's unsupported-content box.
- **Amber Wash** (warn-soft): background of warning callouts and the report's unsupported box.
- **Protest Red** (danger) with **Red Wash** (danger-soft): only the generator's form-error callout.

### Neutral
- **Desk Grey** (desk): the page background, the header band and the browser theme color. The desk the sheets lie on.
- **Desk Edge** (desk-line): the outer edge of a sheet, a shade darker than the desk.
- **Papel Ofício** (paper): every sheet, field, select and button text on ink.
- **Carbon Copy** (paper-2): secondary paper for table headers, code, the dropzone at rest, the folder tree, neutral callouts and hovered choice rows.
- **Blue-Black Ink** (ink): all headings and body text, the primary button, the file labels. Also the value of the **ink rule** (rule) that draws every box.
- **Faded Ink** (ink-2): secondary prose, leads, field labels, table header text.
- **Pencil** (pencil): typed captions, the folio, pending step numbers, pending progress rows, disabled buttons, the dashed dropzone border.
- **Hairline** (hair): row dividers inside tables, lists and FAQ; the folio column's divider.

### Named Rules
**The Stamp Ink Rule.** Violet means "checked" or "this is where you are": verification marks, the active or done state, links and focus. It is never a background block, a decorative fill or a section color.

**The Selo Rule.** Green appears only on the PTAX selo and on success (file accepted, next steps, ok tags). A green button or a green heading breaks the seal's meaning.

**The Limits Are Stamped Rule.** Caveats use the same stamp and tag forms as claims, in amber. A limit is never hidden in grey small print.

## Typography

**Display Font:** Archivo variable (with Arial Narrow, system-ui), condensed via the width axis (62–125%).
**Body Font:** Archivo at normal width.
**Label/Mono Font:** Courier Prime 400/700 (with Courier New, ui-monospace) for typed values.

**Character:** Archivo squeezed to 64–80% width at weights 800–900 reads like a rubber stamp or a notary's heading; the same family at normal width keeps prose plain and readable for older visitors. Courier Prime is the typewriter that filled in the form: every value the visitor will copy is typed.

All three faces are self-hosted from `web/fonts/` (`archivo-var-latin.woff2`, `courier-prime-400/700-latin.woff2`, OFL licenses alongside). The CSP allows fonts only from `'self'` and `data:`, and the landing page promises the page talks only to itself and the Banco Central, so no font CDN is ever allowed. The Archivo file is preloaded on both pages.

### Hierarchy
- **Display** (900, 66% width, clamp(2.9rem, 8.4vw, 6rem), line-height 0.9, uppercase): the landing H1 only, max 15ch.
- **Page title** (900, 66% width, clamp(2.3rem, 6vw, 3.8rem), line-height 0.92, uppercase): the generator's H1.
- **Headline** (880, 70% width, clamp(2rem, 4.6vw, 3.4rem), line-height 0.95, uppercase): one per sheet, the sheet's H2.
- **Title** (880, 70% width, clamp(1.6rem, 3vw, 2.2rem), uppercase): the two trust answers ("É seguro?", "Dá para confiar nas contas?"). Generator step headings use 850 at 74% width, clamp(1.3rem, 2.6vw, 1.6rem); guide index rows use 800 at 78%.
- **Subtitle** (850, 74% width, 1.15rem, uppercase, 0.02em): demo report section titles and the "O que você recebe" terms.
- **Body** (400, 1.0625rem, line-height 1.6): all prose; leads run 1.1–1.3rem in faded ink, capped at 54–62ch; guide bodies cap at 74ch.
- **Label** (600, 0.8rem, 0.06em, uppercase, faded ink): field labels and table headers (700, 0.75rem).
- **Typed value** (Courier Prime 700, clamp(1.5rem, 2.4vw, 1.9rem), tabular figures, no wrap): example field values; table numbers use Courier at body size. Courier 400 at 0.85–0.9rem in pencil is the typed note voice (folio, figure captions, time estimates, guide counts).

### Named Rules
**The Typed Value Rule.** Any figure the visitor will copy into the IRPF (R$ amounts, USD, PTAX, dates in tables, file names in labels) is set in Courier Prime with tabular figures. Prose numbers stay in Archivo.

**The Condensed Caps Rule.** Uppercase belongs to condensed Archivo at 800+ (headings, buttons, stamps, summaries) and to small spaced labels. Body text and leads are never uppercase.

## Layout

The page is a desk with a stack of sheets. A header band sits directly on the desk (brand left, three plain links right, the last one underlined in ink as the call to action). Below it, sheets stack in a single column, max 1320px wide (880px in the generator), separated by `sheet-gap`, with `gutter` side margins that bottom out at 16px on phones.

Each sheet has a folio: at 900px and up it becomes a 76px left margin column, divided by a hairline, holding "fls." and the folha number in typed pencil; the hero's folio also lists folhas 01–06 as anchor links to each sheet, the current one in violet. Below 900px the folio collapses into a typed strip across the top of the sheet and the index is hidden.

Inside a sheet, content sits in ruled grids that share one construction: a top and left ink rule on the grid, a right and bottom ink rule on each cell, `repeat(auto-fit, minmax(14–16rem, 1fr))` columns so cells reflow without media queries. The example fields, the trust answers, the three steps, the "what you receive" terms and the generator steps are all this same numbered-field grid.

The hero is a two-column grid at 1000px and up (copy, then a 19rem stamp column); the stamps stack at the right and overprint the top-right corner of the example form, the PTAX selo hanging past it. Below 1000px the stamps wrap as a row under the lead and the form spans the full width. Wide tables never squeeze: they sit in a ruled wrapper that scrolls horizontally (demo tables have a 780px minimum).

Breakpoints in use: 640px (trust strip goes two-column), 680px (secondary nav links hide), 760px (notice slip goes two-column; sample stamp moves to the corner below it), 860px (trust answers side by side), 900px (folio column, closing sheet two-column), 1000px (hero stamp column).

## Elevation & Depth

The system is flat, with one exception that is part of the metaphor: a sheet lying on the desk. Sheets carry a desk-edge border, a 1px white inset highlight on the top edge and a long, low, heavily inset drop (the paper's own weight on the desk). The demo report inside "O que você recebe" and each section of the downloaded report carry the same lift, because they are sheets too. Everything on a sheet (fields, grids, callouts, buttons, stamps) is ink on paper and has no shadow. Depth inside a sheet comes only from overprinting: stamps sit above the form with `mix-blend-mode: multiply`, like real ink.

### Shadow Vocabulary
- **Sheet on desk** (`box-shadow: 0 1px 0 rgba(255,255,255,0.8) inset, 0 22px 40px -30px rgba(27,33,48,0.45)`): every top-level sheet.
- **Report on sheet** (`box-shadow: 0 18px 30px -26px rgba(27,33,48,0.6)`): the embedded report demo; the downloaded report's sections use the same shape at 0.5 alpha and drop it when printed.

### Named Rules
**The Only Paper Lifts Rule.** A shadow means "a separate sheet of paper". Nothing smaller than a sheet is ever lifted: no shadowed cards, buttons, chips, popovers or hover lifts.

## Shapes

Square corners and ruled lines. Every box, field, button, select, dropzone, callout, tag and table has a 0 radius. Borders do the structural work: 1px ink rules for boxes and grids, 1px hairlines for rows, 2px ink for buttons and the numbered step squares, 2px dashed pencil for an empty dropzone (solid green once filled), 1px dashed pencil for the copyable AI prompt.

The stamps are the one exception and the system's signature silhouette: a 3px rounded rectangle (6px radius) in condensed black caps, or a perfect circle with a 6–7px double border for the PTAX selo. Stamps are the only rotated objects, set by a per-instance `--r` between -6° and +5°. Checkmarks and plus/minus toggles are drawn with CSS borders and gradients in the current color, never icon glyphs.

## Components

### Buttons
Signature-heavy and plain: a solid block of ink, like signing at the foot of the sheet.
- **Shape:** square (0 radius), 2px ink border, min-height 3rem.
- **Primary:** ink background, paper text, condensed 800 caps at 80% width, 0.04em tracking, 1.1rem, padding 0.95rem 1.5rem. Used once per view as "Gerar meu relatório →" / "Gerar relatório", and for the two downloads.
- **Hover / Focus / Active:** background and border turn violet over 0.2s; active nudges down 1px; disabled turns pencil grey with a progress cursor. Focus is the global 3px violet outline, offset 3px.
- **Secondary:** transparent with the ink border; hover inverts to ink. Used for "Copiar texto", "Testar com um extrato de exemplo", "Abrir relatório em nova aba", "Gerar outro".
- **Small:** padding 0.5rem 0.9rem, min-height 2.5rem, 0.92rem.
- **Link action:** a 700-weight ink link underlined by a 2px ink bottom border ("Testar com um exemplo" beside the primary); hover turns both violet.

### Stamps (signature component)
The verification mark. Condensed Archivo 900 at 64% width, uppercase, 0.05em tracking, line-height 1.02, centered, violet text with a 3px border in the same color, 6px radius, multiply blend. Variants:
- **Round selo:** circular, 6–7px double border, 7.5–10.5rem square, green. Only for "Dólar oficial (PTAX) do Banco Central".
- **Warn:** amber, for "Não é assessoria fiscal."
- **Inline:** inside prose ("Sim.", "São contas fixas") at 2px border, 0.35rem padding, rotated -2°.
- **Field stamp / sample stamp:** sits on the form's edge with a paper background so it reads over the rule ("Sem DARF neste ano", "Exemplo").
- **State stamps:** "Conferido" on each completed generator step (rotated -5°, top-right of the step), "Baixado" beside each downloaded file (-4°).

### Ruled Field (the example form)
- **Style:** a grid cell boxed by the ink rule, min-height 8.5rem, padding 0.7rem 1rem 1rem.
- **Content:** uppercase spaced label at top in faded ink (e.g. "Bens e Direitos · 04/03"), typed value pushed to the bottom in Courier Prime 700, then a foot row with a faded sub-line and a copy chip.
- **Copy chip:** square 1px ink outline, 0.75rem uppercase 700 caps; once copied it turns violet ("Copiado").

### Inputs / Fields
- **Dropzone:** a 2px dashed pencil box on carbon-copy paper, centered title and sub-line. Hover or drag-over turns the border violet over a violet wash; focus-within gets the 3px violet outline. Once a file is accepted it goes solid green on a green wash and the title becomes the typed file name in green.
- **Select:** square, 1px ink rule, paper background, Courier Prime 700 at 1.15rem, min-height 2.9rem; hover turns the border violet.
- **Choice rows:** full-width rows divided by hairlines, a violet-accented native radio (1.15rem) and bold label with faded small print. Hover tints carbon copy; the checked row gets the violet wash.
- **Error:** a danger callout with `role="alert"`, shown below the steps.

### Generator steps (state is ink)
Three ruled rows, each headed by a 2.2rem square step number in typed digits.
- **Pending:** 2px pencil border, pencil numeral.
- **Done:** fills violet with a white numeral (0.3s transition) and receives the "Conferido" stamp.
- **Progress list:** typed rows with a small square marker; pending in pencil, active in ink with a half-filled marker that blinks between half and full ink (0.9s, two steps), done in violet with a filled marker.

### Callouts and tags
- **Callout:** square box, 1px ink rule on carbon copy, padding 0.9rem 1.1rem. Warn, ok and danger variants swap both border and wash to amber, green or red; text stays ink.
- **Notice slip:** a ruled box pairing the amber "Não é assessoria fiscal." stamp with its sentence.
- **Tag:** inline 0.72rem condensed 900 caps with a 2px border in the current color ("importante" amber, ok green).
- **File label:** a 4.25rem ink block with the typed file type in paper ("CSV", "HTML", "JSON").

### Navigation
- **Header:** brand wordmark in condensed 850 caps at 72% width ("IBKR **para** IRPF", "para" in violet), links in faded ink at 0.98rem that darken and underline on hover; the CTA link is ink 700 with a 2px ink underline, violet on hover. Secondary links hide below 680px.
- **Folio index:** typed numbers 01–06 in pencil 700, current folha in violet, hover violet and underlined; each link carries a visually hidden section name.
- **Guide index:** a ruled list of `<details>` rows in condensed 800 caps, with a typed pencil count on the right ("6 passos") and a CSS plus that becomes a minus when open.

### The report (`irpf-ANO.html`)
The downloadable file is the same world, built for an offline window beside the IRPF program. Its styles live in the `REPORT_CSS` string in `web/js/core/report.js` with its own copy of the tokens (desk, paper, paper-2, ink, muted = ink-2, rule, hair, violet, violet-soft, warn, ok = green and their washes).
- **Fonts:** embedded as base64 subsets from `web/js/core/report-fonts.js`, so the file needs no network: "Report Archivo" (condensed 75%, weight 850) for H1/H2 and badges, "Report Courier" (Courier Prime Bold) for numbers. Prose uses the system UI stack to keep the file small.
- **Sections:** sheets on the desk (paper, desk-edge border, the report-on-sheet lift), each with a condensed caps H2 underlined by the ink rule.
- **Tables:** ruled wrapper, carbon-copy header row in 0.75rem uppercase faded ink, hairline rows, typed bold numbers.
- **Copy button:** beside every value; square 1px ink outline, 0.75rem uppercase; hover inverts to ink, active flashes violet.
- **Warnings:** the disclaimer is an amber callout; unsupported content gets a 3px double amber border; ok/warn badges follow the tag form.
- **Print:** white background, copy buttons hidden, shadows dropped, sections kept unbroken.

### Motion
One gesture: the stamp press. A stamp starts at 1.15× scale, 55% opacity and 1px blur, overshoots to 0.97× and settles at rest on its own rotation, over 0.55s with the out-expo curve `cubic-bezier(0.16, 1, 0.3, 1)`. On the landing hero the three stamps press in sequence (0.2s, 0.4s, 0.6s) and the field stamp follows at 0.95s; in the generator each completed step's "Conferido" and each "Baixado" press once in 0.5s. Everything else is a 0.2–0.3s color transition. All animation sits behind `prefers-reduced-motion: no-preference`: with reduced motion, stamps render at rest in their rotated position and the progress marker stays half-filled without blinking.

## Do's and Don'ts

### Do:
- **Do** put every fact that answers "is it safe?" or "is the math right?" on the page as a stamp, in violet, rotated a few degrees, pressed once on load.
- **Do** box forms, grids and tables with the single 1px ink rule (#1b2130) and divide rows with the hairline (#cfd5de); build new grids with the shared top-left / right-bottom rule construction.
- **Do** set every value the visitor will copy in Courier Prime 700 with tabular figures.
- **Do** show state as ink: pencil for pending, ink for current, violet fill plus a stamp for done.
- **Do** give every new sheet a folio with its folha number and one condensed caps headline.
- **Do** self-host any new font file under `web/fonts/` and embed a subset in `report-fonts.js` if the report needs it; the CSP permits only `'self'` and `data:` for fonts.
- **Do** keep copy in fixed pt-BR exactly as approved; layout may change, claims and facts may not.
- **Do** stamp limits in amber as loudly as claims, and keep "Não é assessoria fiscal" visible.
- **Do** gate every animation behind `prefers-reduced-motion: no-preference` and leave stamps resting in place otherwise.

### Don't:
- **Don't** use violet for backgrounds, decoration or section colors; it is reserved for verification marks, the active/done state, links and focus.
- **Don't** use green anywhere but the PTAX selo and success states.
- **Don't** add shadows to anything smaller than a sheet: no shadowed cards, buttons, chips or hover lifts.
- **Don't** round corners on boxes, buttons or inputs; only stamps are rounded.
- **Don't** use emoji, icon fonts, icon tiles or glyph icons; draw marks with CSS borders in the current color.
- **Don't** load fonts, scripts or images from a CDN or Google Fonts; it would break the CSP and the "only this site and the Banco Central" promise.
- **Don't** build a fintech split hero with a floating product card or a badge row.
- **Don't** add a dark theme; the site and the report are light only.
