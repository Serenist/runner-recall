(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tiles = ".item-card, #item-art, #quiz .artwork";
  const moving = new Map();
  let active, frame, last;

  // A damped return lets an item settle independently as the next one picks up.
  function animate(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const [tile, state] of moving) {
      const { img, tx, ty, size } = state;
      if (!tile.isConnected || !tile.contains(img)) {
        state.mesh?.remove();
        moving.delete(tile);
        continue;
      }
      // Integrate in short steps so the response is consistent at 60 and 120 Hz.
      const steps = Math.max(1, Math.ceil(dt * 240));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        state.vx += ((tx - state.x) * 625 - state.vx * 38) * h;
        state.vy += ((ty - state.y) * 625 - state.vy * 38) * h;
        state.x += state.vx * h;
        state.y += state.vy * h;
      }
      const { x, y, vx, vy } = state;
      if (Math.hypot(tx-x, ty-y, vx/25, vy/25) < 0.002) {
        moving.delete(tile);
        if (tile !== active?.tile) {
          state.mesh?.remove();
          img.style.removeProperty("transform");
          continue;
        }
      }
      if (!state.mesh && img.naturalWidth) {
        img.style.removeProperty("transform");
        state.mesh = window.itemRelief?.(img);
      }
      if (state.mesh) {
        state.mesh.draw(x,y);
        continue;
      }
      // The backpack in the recording travels about 4â€“5 px in a 104 px slot.
      img.style.transform = `translate3d(${x*size*.045}px,${y*size*.035}px,0)
        perspective(${size*2.6}px) rotateZ(${-x*1.35}deg)
        rotateX(${-y*7}deg) rotateY(${x*8}deg)`;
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
    const tile = event.target.closest(tiles);
    if (tile !== active?.tile) release();
    if (!tile) return;
    const img = tile.querySelector(".item-art img, #item-art img, #quiz .artwork img");
    if (!img || window.itemShape(img) === "static") return;
    const bounds = tile.getBoundingClientRect();
    active = active || moving.get(tile) || {
      tile, img, size: img.offsetHeight, x:0, y:0, vx:0, vy:0
    };
    active.tx = clamp(2 * (event.clientX - bounds.left) / bounds.width - 1);
    active.ty = clamp(2 * (event.clientY - bounds.top) / bounds.height - 1);
    moving.set(tile, active);
    start();
  }

  document.addEventListener("pointerover", track);
  document.addEventListener("pointermove", track);
  document.addEventListener("pointerout", event => {
    if (active && !active.tile.contains(event.relatedTarget)) release();
  });
  document.addEventListener("pointercancel", release);
  window.addEventListener("blur", release);
  window.addEventListener("resize", release);
  reduced.addEventListener("change", () => {
    release();
    for (const { img, mesh } of moving.values()) {
      mesh?.remove();
      img.style.removeProperty("transform");
    }
    moving.clear();
  });
})();
