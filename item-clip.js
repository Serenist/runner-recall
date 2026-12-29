(() => {
  const shape = img => window.itemOutlines?.[img.getAttribute("src")];
  const observer = new ResizeObserver(entries => {
    for (const {target} of entries) fit(target);
  });
  function fit(img) {
    const path = shape(img);
    if (!img.offsetWidth || !img.naturalWidth || !path || path === "static") {
      img.style.removeProperty("clip-path");
      return;
    }
    const style = getComputedStyle(img);
    const inset = parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth);
    const fitScale = style.objectFit === "cover" ? Math.max : Math.min;
    const scale = fitScale((img.offsetWidth-2*inset)/img.naturalWidth,
      (img.offsetHeight-2*inset)/img.naturalHeight);
    const w=img.naturalWidth*scale, h=img.naturalHeight*scale;
    let n=0;
    const pixels = path.replace(/\d+/g, value => {
      const vertical = n++ % 2;
      const extent = vertical ? h : w;
      const box = vertical ? img.offsetHeight : img.offsetWidth;
      return ((box-extent)/2 + extent*Number(value)/1000).toFixed(2);
    });
    img.style.clipPath = 'path("' + pixels + '")';
  }

  document.addEventListener("load", event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset.kind) return;
    if (!shape(img) || shape(img) === "static") return;
    observer.observe(img);
    fit(img);
  }, true);

  // Release observers when paging the catalog, replacing a dialog or advancing the quiz.
  new MutationObserver(changes => {
    for (const change of changes) for (const node of change.removedNodes) {
      if (!(node instanceof Element)) continue;
      if (node.matches("img[data-kind]")) observer.unobserve(node);
      for (const img of node.querySelectorAll("img[data-kind]")) observer.unobserve(img);
    }
  }).observe(document.body,{subtree:true,childList:true});
  window.itemShape = shape;
})();
