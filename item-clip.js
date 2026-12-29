(() => {
  const shape = img => window.itemOutlines?.[img.dataset.outline || img.getAttribute("src")];
  window.loadItemArt = (img, original) => {
    const render = window.itemRenders?.[original];
    const native = original.replace(/\/scale-to-width-down\/(?:[56]\d|12[68])(?=\?|$)/, "");
    const preferred = render || native;
    img.dataset.outline = render || original;
    if (preferred !== original) {
      img.addEventListener("error", event => {
        event.stopImmediatePropagation();
        img.dataset.outline = original;
        img.src = original;
      }, {capture:true, once:true});
    }
    img.src = preferred;
  };

  // Center the visible object using the same crop in the grid and the hover texture.
  window.itemFraming = (img, w, h) => {
    if (!img.dataset.outline?.includes("_HD.png")) return {zoom:1, dx:0, dy:0};
    const coords = shape(img).match(/\d+/g).map(Number);
    const xs=coords.filter((_,i)=>!(i%2)), ys=coords.filter((_,i)=>i%2);
    const l=Math.min(...xs)/1000, r=Math.max(...xs)/1000;
    const t=Math.min(...ys)/1000, b=Math.max(...ys)/1000;
    const zoom = Math.min(3, img.offsetHeight*.73/((b-t)*h), img.offsetWidth*.79/((r-l)*w));
    return {zoom, dx:zoom*w*(1-l-r)/2, dy:zoom*h*(1-t-b)/2};
  };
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
    const {zoom,dx,dy} = window.itemFraming(img,w,h);
    img.style.scale = zoom;
    img.style.translate = dx+"px "+dy+"px";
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
