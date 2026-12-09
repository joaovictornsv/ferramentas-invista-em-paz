// Landing page: copy the AI review prompt, and open a collapsed guide section when a link points to it.
(function () {
  const button = document.getElementById("copy-prompt");
  const prompt = document.getElementById("ai-prompt");
  if (button && prompt) {
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(prompt.textContent.trim());
        button.textContent = "✓ Copiado";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(prompt);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = "Texto selecionado: copie com Ctrl+C";
      }
    });
  }

  function openFromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && document.getElementById(id);
    if (target && target.tagName === "DETAILS") {
      target.open = true;
      target.scrollIntoView({ block: "start" });
    }
  }
  window.addEventListener("hashchange", openFromHash);
  openFromHash();
})();
