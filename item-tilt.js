(() => {
  const interaction = matchMedia("(prefers-reduced-motion: no-preference)");
  const selector = ".item-card, #item-art, #quiz .artwork";
  let activeTile;

  function reset() {
    activeTile?.style.removeProperty("--tilt-x");
    activeTile?.style.removeProperty("--tilt-y");
    activeTile?.style.removeProperty("--shift-x");
    activeTile?.style.removeProperty("--shift-y");
    activeTile?.classList.remove("item-tilting");
    activeTile = undefined;
  }

  document.addEventListener("pointermove", event => {
    if (!interaction.matches || event.pointerType === "touch") return;
    const tile = event.target.closest(selector);
    if (tile !== activeTile) reset();
    if (!tile) return;
    const bounds = tile.getBoundingClientRect();
    const relativeX = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    const relativeY = (event.clientY - bounds.top) / bounds.height * 2 - 1;
    tile.style.setProperty("--tilt-x", (-relativeY * 24).toFixed(2) + "deg");
    tile.style.setProperty("--tilt-y", (relativeX * 34).toFixed(2) + "deg");
    tile.style.setProperty("--shift-x", (relativeX * 22).toFixed(2) + "px");
    tile.style.setProperty("--shift-y", (relativeY * 13).toFixed(2) + "px");
    tile.classList.add("item-tilting");
    activeTile = tile;
  });

  document.addEventListener("pointerout", event => {
    if (activeTile?.contains(event.target) &&
        !(event.relatedTarget instanceof Node && activeTile.contains(event.relatedTarget))) reset();
  });
  document.addEventListener("pointercancel", reset);
  window.addEventListener("blur", reset);
  interaction.addEventListener("change", reset);
})();
