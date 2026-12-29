"use strict";

window.loadItemArtwork = function loadItemArtwork(image, { fallback, original, hd, width, onUnavailable }) {
  // Keep the original icon as a fallback if the wiki's HD art or CDN resize fails.
  const sizedHd = hd?.replace("/revision/latest", "/revision/latest/scale-to-width-down/" + width);
  const candidates = [...new Set([sizedHd, original, fallback].filter(Boolean))];
  function loadNext() {
    const source = candidates.shift();
    if (source) image.src = source;
    else {
      image.removeEventListener("error", loadNext);
      onUnavailable();
    }
  }
  image.addEventListener("error", loadNext);
  image.addEventListener("load", () => image.removeEventListener("error", loadNext), { once: true });
  loadNext();
};
