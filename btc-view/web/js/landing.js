// Landing page: the "Copiar" button next to the AI prompt. Nothing else runs here.

for (const btn of document.querySelectorAll("[data-target]")) {
  const source = document.getElementById(btn.dataset.target);
  if (!source || !navigator.clipboard) continue;
  btn.hidden = false;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(source.textContent);
      btn.textContent = "Copiado!";
    } catch {
      // Clipboard blocked: select the text so the user can copy it by hand.
      getSelection().selectAllChildren(source);
      btn.textContent = "Selecionado, use Ctrl+C";
    }
    setTimeout(() => (btn.textContent = "Copiar"), 2500);
  });
}
