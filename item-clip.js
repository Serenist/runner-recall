(() => {
  // The nine icons share the same 82 x 60 silhouette in the supplied vault capture.
  const cores = new Map([
    ["Standard",[94,110]], ["Destroyer",[308,110]], ["Vandal",[522,110]], ["Recon",[736,110]],
    ["Thief",[94,217]], ["Triage",[308,217]], ["Assassin",[522,217]], ["Sentinel",[736,217]],
    ["Bishop",[94,324]]
  ]);
  function frameCore(img) {
    const [x,y] = cores.get(img.dataset.core);
    const left = Math.round((img.offsetWidth-82)/2);
    const top = Math.round((img.offsetHeight-60)/2);
    img.style.objectPosition = (left-x)+"px "+(top-y)+"px";
    img.style.clipPath = 'polygon(' + [
      [0,22],[10,18],[10,12],[38,0],[40,2],[40,5],[61,11],[70,8],[72,9],[72,22],
      [82,25],[82,39],[72,43],[72,48],[43,60],[10,51],[10,38],[0,35]
    ].map(([u,v]) => (left+u)+"px "+(top+v)+"px").join(",") + ')';
    img.style.scale = Math.min(1.7, img.offsetHeight/94, img.offsetWidth/92);
  }
  const shape = img => window.itemOutlines?.[img.dataset.outline || img.getAttribute("src")];
  window.loadItemArt = (img, original) => {
    const type = original.match(/\/(?:Green_)?([A-Za-z]+)_Core\.png\//)?.[1];
    if (img.dataset.kind === "Cores" && cores.has(type)) {
      img.dataset.core = type;
      img.loading = "eager";
      img.style.cssText = "object-fit:none;padding:0;border:0;clip-path:inset(50%)";
      img.addEventListener("error", event => {
        event.stopImmediatePropagation();
        delete img.dataset.core;
        img.style.cssText = "";
        img.src = original;
      }, {capture:true, once:true});
      img.src = "core-icons.png";
      return;
    }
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

  // Center the visible object before applying the hover transform.
  const itemFraming = (img, w, h) => {
    if (img.dataset.kind === "Cores") return {zoom:1.28, dx:0, dy:-h*.075};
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
    if (img.dataset.core) return frameCore(img);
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
    const {zoom,dx,dy} = itemFraming(img,w,h);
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
    if (!img.dataset.core && (!shape(img) || shape(img) === "static")) return;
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
