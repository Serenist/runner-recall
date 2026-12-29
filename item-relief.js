// Shallow relief meshes for the limited viewing angle of inventory thumbnails.
// The source image remains in the DOM. No pixel readback or model downloads.
(() => {
  const N = 10;
  function depth(kind, name, x, y) {
    const dome = (cx, cy, w, h) => Math.sqrt(Math.max(0,
      1 - ((x-cx)/w)**2 - ((y-cy)/h)**2));
    const box = (cx, cy, w, h) => Math.max(0,
      1 - ((x-cx)/w)**4 - ((y-cy)/h)**4) ** .35;
    switch (kind) {
      case "Backpacks":
        if (name.includes("Med")) return Math.max(.29*dome(0,.15,.68,.85),
          .21*dome(-.37,-.43,.2,.44), .24*dome(.35,-.4,.22,.46));
        if (name.includes("Ammo")) return Math.max(.28*box(0,-.32,.56,.58),
          .35*box(.08,.43,.48,.36), .18*box(-.52,.38,.24,.4));
        return Math.max(.21*box(-.12,0,.57,.86), .36*box(.12,-.29,.49,.42),
          .31*box(.39,.45,.28,.41));
      case "Weapons": case "Unique weapons":
        return Math.max(.12*dome(0,0,1.1,.42),.2*box(.25,0,.4,.45));
      case "Cores": case "Containers": case "Ammo": case "Weapon mods":
        return .25*box(0,0,.88,.84) + .05*dome(.3,-.24,.46,.49);
      case "Implants": case "Chips": case "Shield implants": case "Banners":
        return .1*box(0,0,.85,.85);
      case "Consumables": case "Equipment":
        return .28*dome(0,0,.7,1.04);
      default: return .21*dome(0,0,.95,.95);
    }
  }

  // Map a texture triangle to its projected vertices. Slight overlap prevents
  // antialiasing gaps along the internal edges of the grid.
  function triangle(ctx, texture, a, b, c, step) {
    const mx = (a.x+b.x+c.x)/3, my = (a.y+b.y+c.y)/3;
    ctx.beginPath();
    for (const p of [a,b,c]) {
      const k = 1 + 2.3/Math.abs(step);
      ctx.lineTo(mx+(p.x-mx)*k, my+(p.y-my)*k);
    }
    ctx.closePath();
    ctx.save();
    ctx.clip();
    const xx=(b.x-a.x)/step, xy=(b.y-a.y)/step;
    const yx=(c.x-a.x)/step, yy=(c.y-a.y)/step;
    ctx.setTransform(xx,xy,yx,yy,a.x-xx*a.u-yx*a.v,a.y-xy*a.u-yy*a.v);
    ctx.drawImage(texture,0,0);
    ctx.restore();
  }

  window.itemRelief = img => {
    if (!img.naturalWidth || !img.offsetHeight) return;
    const css = getComputedStyle(img);
    const inset = parseFloat(css.paddingLeft) + parseFloat(css.borderLeftWidth);
    const fit = css.objectFit === "cover" ? Math.max : Math.min;
    const scale = fit((img.offsetWidth-2*inset)/img.naturalWidth,
      (img.offsetHeight-2*inset)/img.naturalHeight);
    const {zoom,dx,dy} = window.itemFraming(img,img.naturalWidth*scale,img.naturalHeight*scale);
    const side = zoom !== 1 ? Math.max(img.offsetWidth,img.offsetHeight) : Math.max(img.offsetHeight,
      Math.min(img.offsetWidth, Math.ceil(img.naturalWidth*scale)+12));
    const unit = Math.min(img.offsetWidth,img.offsetHeight);
    const res = Math.ceil(side*Math.min(3,Math.max(2,devicePixelRatio))/N)*N;
    const step = res/N;
    const texture = document.createElement("canvas");
    texture.width = texture.height = res;
    const source = texture.getContext("2d");
    if (!source) return;
    const w=img.naturalWidth*scale*res/side, h=img.naturalHeight*scale*res/side;
    const left=(res-w*zoom)/2+dx*res/side, top=(res-h*zoom)/2+dy*res/side;
    source.imageSmoothingQuality = "high";
    const outline = window.itemShape(img);
    if (outline && outline !== "static") {
      source.setTransform(w*zoom/1000,0,0,h*zoom/1000,left,top);
      source.clip(new Path2D(outline));
      source.resetTransform();
    }
    source.drawImage(img,left,top,w*zoom,h*zoom);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = res;
    canvas.setAttribute("aria-hidden","true");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.style.cssText = `pointer-events:none;position:absolute;width:${side}px;height:${side}px;left:${img.offsetLeft+(img.offsetWidth-side)/2}px;top:${img.offsetTop+(img.offsetHeight-side)/2}px`;
    const points = [];
    for (let j=0;j<=N;j++) for (let i=0;i<=N;i++) {
      const u=i*step,v=j*step;
      const z=depth(img.dataset.kind,img.dataset.name || "",(2*u-res)/w,(2*v-res)/h);
      points.push({u,v,z:(.18+z)*unit*res/side});
    }
    img.after(canvas);
    img.style.visibility="hidden";
    return {
      draw(x,y) {
        const yaw=x*.116, pitch=y*.094;
        const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
        for (const p of points) {
          const u=p.u-res/2, v=p.v-res/2;
          const z=cy*p.z-sy*u;
          p.x=res/2+cy*u+sy*p.z+x*.018*v;
          p.y=res/2+cp*v+sp*z-x*.018*u;
        }
        ctx.clearRect(0,0,res,res);
        for(let j=0;j<N;j++) for(let i=0;i<N;i++) {
          const k=j*(N+1)+i;
          triangle(ctx,texture,points[k],points[k+1],points[k+N+1],step);
          triangle(ctx,texture,points[k+N+2],points[k+N+1],points[k+1],-step);
        }
      },
      remove() {
        canvas.remove();
        img.style.removeProperty("visibility");
      }
    };
  };
})();
