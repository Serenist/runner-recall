(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const moving = new Map();
  let active, frame, last;

  // The recorded V99 pivots near the stock. In a 212 px slot its muzzle
  // travels about 6 px in either direction, while the stock barely moves.
  function pose({img, weapon, width, height, zoom}, x, y) {
    if (weapon) {
      const pivot = width * .32;
      // The muzzle sits closer to the camera than the stock. Rotate the
      // whole plane in depth so the sight rolls toward us on a downward sweep.
      // Undo the starting depth before perspective so a level sweep keeps
      // exactly the same projected left/right motion as before.
      const depth = "matrix3d(1,0,-0.25,0, 0,1,0,0, 0,0,1,0, 0,0,0,1)";
      // Include the original view down onto the top of the receiver.
      const sightPlane = "matrix3d(1,0,-0.25,0, 0,1,0.24,0, 0,0,1,0, 0,0,0,1)";
      const flatten = "matrix3d(1,0,0.25,0, 0,1,-0.24,0, 0,0,1,0, 0,0,0,1)";
      img.style.transform = [
        `translateX(${pivot}px)`,
        `rotateZ(${-.45*x}deg)`,
        `rotateY(${8.1*x}deg)`,
        depth,
        `translateX(${-pivot}px)`,
        `perspective(${width*1.65}px)`,
        `translateX(${pivot}px)`,
        flatten,
        `rotateX(${-10*y}deg)`,
        sightPlane,
        `translateX(${-pivot}px)`
      ].join(" ");
    } else {
      // Keep every point on the silhouette at the same scale. Compensate
      // for the static CSS framing applied to high-resolution cutouts.
      const unit = height / zoom;
      img.style.transform = `translate3d(${x*unit*.045}px,${y*unit*.035}px,0) rotate(${-x*1.35}deg)`;
    }
  }

  function clear(state) {
    state.img.style.removeProperty("transform");
    moving.delete(state.tile);
    if (active === state) active = null;
  }

  function animate(now) {
    const dt = Math.max(0, Math.min(.05, (now-last)/1000));
    last = now;
    for (const state of moving.values()) {
      const {tile, img, tx, ty} = state;
      if (!tile.isConnected || !tile.contains(img)) {
        clear(state);
        continue;
      }
      const steps = Math.max(1, Math.ceil(dt*240));
      const h = dt/steps;
      for (let i=0; i<steps; i++) {
        state.vx += ((tx-state.x)*625 - state.vx*38)*h;
        state.vy += ((ty-state.y)*625 - state.vy*38)*h;
        state.x += state.vx*h;
        state.y += state.vy*h;
      }
      const {x,y,vx,vy} = state;
      if (Math.hypot(tx-x,ty-y,vx/25,vy/25) < .002) {
        if (state !== active) {
          clear(state);
          continue;
        }
        moving.delete(tile);
        pose(state, tx, ty);
      } else {
        pose(state, x, y);
      }
    }
    frame = moving.size ? requestAnimationFrame(animate) : 0;
  }

  function start() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function release() {
    if (!active) return;
    active.tx = active.ty = 0;
    moving.set(active.tile, active);
    active = null;
    start();
  }

  const clamp = n => Math.max(-1, Math.min(1, n));
  function track(event) {
    if (reduced.matches || event.pointerType === "touch") return;
    const tile = event.target.closest(".item-card, #item-art, #quiz .artwork");
    if (tile !== active?.tile) release();
    if (!tile) return;
    const img = tile.querySelector("img[data-kind]");
    if (!img || window.itemShape(img) === "static") return;
    const bounds = tile.getBoundingClientRect();
    active = active || moving.get(tile) || {
      tile, img, weapon: ["Weapons","Unique weapons"].includes(img.dataset.kind),
      x:0, y:0, vx:0, vy:0
    };
    active.zoom = Number(img.style.scale) || 1;
    active.height = img.offsetHeight;
    active.width = Math.min(img.offsetWidth-14,
      (img.offsetHeight-14)*(img.naturalWidth/img.naturalHeight || 1));
    active.tx = clamp(2*(event.clientX-bounds.left)/bounds.width-1);
    // Let the player sweep the full pitch range across the artwork itself.
    const area = active.weapon ? img.parentElement.getBoundingClientRect() : bounds;
    active.ty = clamp(2*(event.clientY-area.top)/area.height-1);
    moving.set(tile,active);
    start();
  }

  document.addEventListener("pointerover",track);
  document.addEventListener("pointermove",track);
  document.addEventListener("pointerout",event => {
    if (active && !active.tile.contains(event.relatedTarget)) release();
  });
  document.addEventListener("pointercancel",release);
  window.addEventListener("blur",release);
  window.addEventListener("resize",release);
  reduced.addEventListener("change",() => {
    release();
    for (const state of moving.values()) clear(state);
  });
})();
