---
version: 1
slug: "web-index-html"
primary_target: "web/index.html"
related_targets: ["web/gerar.html","web/js/core/report.js"]
---

# Surface brief: IBKR para IRPF — landing, generator, report

Scope: `web/index.html` (Persuade), `web/gerar.html` (Operate), generated report `web/js/core/report.js` (Operate/Read, offline file). One world across all three; the generator and report take it with restraint.

Audience/job: lay Brazilian investors at IBKR filing their own IRPF; must trust the tool before uploading, then download both files and copy values. Action: "Gerar meu relatório" (secondary: "Testar com um exemplo"). Proof: real report format with example values, CSP/local processing facts, deterministic PTAX math, open source. Constraints: copy and facts unchanged (layout may change); no new claims; fonts self-hosted (CSP and the "only self + Banco Central" claim); light only; pt-BR.

## Direction contract

THESIS: The page is a document the tool has visibly checked: every trust fact lands as a violet rubber stamp on a real sheet. Refuses the fintech split hero with a floating product card and badge row.

OWN-WORLD: Cool grey desk (#e3e7ec) under bond "papel ofício" sheets (#fbfcfd), blue-black ink (#1b2130), one uniform 1px ink rule for every box and table. Violet stamp-pad ink (#5a2ca0) reserved for verification marks and the active state; security green (#0f6b4f) only inside the PTAX selo and success. Archivo condensed black caps for headlines and stamps, Archivo regular for prose, Courier Prime for typed values. No cards-with-shadows, no emoji, no icon tiles.

STORY: The visitor sees the exact values they will paste, sees them stamped "lido no seu navegador", reads two plain answers (é seguro? / dá para confiar?), learns the three steps, and starts the generator.

FIRST VIEWPORT: Desk band with brand and nav; one full-width sheet with a margin column of numbered folhas (fls. 01–05 linking sections), a typed protocol line, the H1 in condensed black caps (~6rem, "minutos" in violet), lead, a 4-field ruled form of example values (campo 01–04, typed), the primary action as the sheet's dark signature button bottom-left with "Testar com um exemplo" beside it, and three stamps overlapping the fields at the right.

FORM: Cartório — carimbo e selo; position 5 on my ordered list (assigned by the roll); seed:909cbd34925eb805. Raises: uniform rule weight + violet only for verification (ligne claire); limits stamped as loudly as claims (ice press); state is ink: pending steps pencil grey, current inked, done stamped (neon); numbered folhas as navigation (film); hierarchy by scale contrast, no ornament (specimen); one numbered field grid shared by report, generator and FAQ (oscilloscope). Signature interaction: on load the hero stamps press down once in sequence (scale/rotate from 1.15 to rest, ink opacity settle); in the generator, each completed step receives a stamp. Reduced motion: stamps rest in place.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Landing primary action stays a link to the generator: carrying the file across pages would require browser storage, which PRODUCT.md rules out.
