(() => {
  // The nine icons share the same 82 x 60 silhouette in the supplied vault capture.
  const cores = new Map([
    ["Standard",[94,110]], ["Destroyer",[308,110]], ["Vandal",[522,110]], ["Recon",[736,110]],
    ["Thief",[94,217]], ["Triage",[308,217]], ["Assassin",[522,217]], ["Sentinel",[736,217]],
    ["Bishop",[94,324]]
  ]);
  // Three planes meet at (42,19) on the vault sprite. Their depth slopes
  // agree along the shared edges, keeping the lettering on a rigid face.
  const coreFaces = [
    [new Path2D("M10 12 L38 0 L40 2 V5 L61 11 L70 8 L72 9 L42 19.6 Z"), 0, 2.8],
    [new Path2D("M10 12 L42.4 19 V60 L10 51 V38 L0 35 V22 L10 18 Z"), .6825, -.32],
    [new Path2D("M42 19 L72 9 V22 L82 25 V39 L72 43 V48 L43 60 H42 Z"), -1.04, -.32]
  ];
  window.createCoreView = img => {
    const [sourceX,sourceY] = cores.get(img.dataset.core);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const scale = Number(img.style.scale) || 1;
    const size = 100*scale;
    canvas.width = canvas.height = Math.ceil(size*2);
    canvas.setAttribute("aria-hidden","true");
    canvas.style.cssText = `position:absolute;pointer-events:none;width:${size}px;height:${size}px;
      left:${img.offsetLeft+(img.offsetWidth-size)/2}px;top:${img.offsetTop+(img.offsetHeight-size)/2}px`;
    img.after(canvas);
    img.style.visibility = "hidden";
    return {
      draw(x,y) {
        const yaw = x*.135, pitch = y*.092;
        const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
        const unit = canvas.width/100;
        ctx.resetTransform();
        ctx.clearRect(0,0,canvas.width,canvas.height);
        for (const [face,du,dv] of coreFaces) {
          // Orthographic projection after yaw and pitch about the core center.
          const z = 28-42*du-19*dv;
          ctx.save();
          ctx.scale(unit,unit);
          ctx.transform(cy+sy*du, sp*(cy*du-sy), sy*dv, cp+sp*cy*dv,
            50-41*cy+sy*z, 50-30*cp+sp*(cy*z+41*sy));
          ctx.clip(face);
          ctx.drawImage(img,sourceX,sourceY,82,60,0,0,82,60);
          ctx.restore();
        }
      },
      remove() {
        canvas.remove();
        img.style.removeProperty("visibility");
      }
    };
  };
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
  // Coordinates in the salvage capture. Clip the object before moving it,
  // leaving the rarity tabs, prices, stack counts and grid behind.
  const salvage = new Map([
    ["Deimosite Rods", [781,533,63,37,
      "M0 21 Q0 16 4 15 L14 12 L14 8 L28 4 L36 6 L51 1 Q55 0 57 3 Q63 2 61 11 Q65 17 61 20 L47 25 L47 28 L32 33 L28 32 L13 36 Q9 37 7 34 Q0 35 1 26 L3 25 Z"]],
    ["Anomalous Wire", [730,417,54,58,
      "M1 34 Q2 30 9 28 L31 22 Q42 19 48 1 L50 2 L46 12 L53 7 L54 9 L42 19 L35 23 Q42 24 40 31 L40 49 Q29 58 11 57 Q0 56 1 52 Z"]],
    ["Drone Node", [141,629,57,53,
      "M1 20 L5 13 L14 9 L12 5 L26 0 L44 4 L43 11 L53 17 Q57 19 56 28 L55 40 L43 46 L39 46 L31 52 L17 51 L12 47 L5 46 L1 40 Z"]],
    ["Dynamic Compounds", [246,538,61,25,
      "M0 15 L13 13 L44 1 L61 5 L61 11 L34 21 L17 19 L16 23 L5 25 L0 21 Z"]]
  ]);
  // The tracking badge covers the corner of the Enhanced coil.
  salvage.set("Altered Wire", salvage.get("Anomalous Wire"));
  function frameSalvage(img) {
    const [x,y,w,h,path] = salvage.get(img.dataset.name);
    const left = Math.round((img.offsetWidth-w)/2);
    const top = Math.round((img.offsetHeight-h)/2);
    img.style.objectPosition = (left-x)+"px "+(top-y)+"px";
    const placed = path.replace(/([0-9]+) ([0-9]+)/g, (_,u,v) => (+u+left)+" "+(+v+top));
    img.style.clipPath = 'path("' + placed + '")';
    img.style.scale = Math.min(1.7, Math.round(img.offsetHeight/94*2)/2, img.offsetWidth/(w+12));
  }
  const shape = img => window.itemOutlines?.[img.dataset.outline || img.getAttribute("src")];
  window.loadItemArt = (img, original) => {
    const type = original.match(/\/(?:Green_)?([A-Za-z]+)_Core\.png\//)?.[1];
    const isCore = img.dataset.kind === "Cores" && cores.has(type);
    const isSalvage = img.dataset.kind === "Salvage" && salvage.has(img.dataset.name);
    if (isCore || isSalvage) {
      if (isCore) img.dataset.core = type;
      else img.dataset.salvage = "true";
      img.loading = "eager";
      img.style.cssText = "object-fit:none;padding:0;border:0;clip-path:inset(50%)";
      img.addEventListener("error", event => {
        event.stopImmediatePropagation();
        delete img.dataset.core;
        delete img.dataset.salvage;
        img.style.cssText = "";
        img.src = original;
      }, {capture:true, once:true});
      img.src = isCore ? "core-icons.png" : "salvage-icons.png";
      return;
    }
    // Backpack variants deliberately share the same in-game camera angle.
    const render = img.dataset.kind === "Backpacks" ? null : window.itemRenders?.[original];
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
    if (img.dataset.kind === "Backpacks") {
      const sneak = img.dataset.name.includes("Sneak");
      return {zoom:sneak ? 1.24 : 1.16, dx:0, dy:-h*(sneak ? .065 : .017)};
    }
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
    if (img.dataset.salvage) return frameSalvage(img);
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
    if (!img.dataset.core && !img.dataset.salvage && (!shape(img) || shape(img) === "static")) return;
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
