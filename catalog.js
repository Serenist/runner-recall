(() => {
  const get = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll("[data-view]")];
  const database = get("database-view");
  const results = get("catalog-results");
  const status = get("catalog-status");
  const search = get("catalog-search");
  const category = get("catalog-category");
  const rarityFilters = get("rarity-filters");
  const sort = get("catalog-sort");
  const detail = get("item-detail");
  const pageSize = 36;
  const rarities = ["Standard", "Enhanced", "Deluxe", "Superior", "Prestige", "Contraband"];
  const compare = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  const featured = ["", "Salvage", "Valuables", "Weapons", "Unique weapons", "Implants", "Cores", "Chips", "Keys", "Quest items"];
  let items;
  let loading = false;
  let page = 1;
  const slots = get("slot-filters");
  const shells = get("shell-filters");
  let selectedSubtype = "";
  let selectedRarity = "";

  function element(tag, value = "", className = "") {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  }

  function art(item, lazy) {
    const box = element("div", "", "item-art");
    if (!item.image) {
      box.textContent = "No image";
      return box;
    }
    const image = element("img");
    image.dataset.kind = item.category;
    image.dataset.name = item.name;
    image.alt = lazy ? "" : item.name;
    image.decoding = "async";
    if (lazy) image.loading = "lazy";
    image.addEventListener("error", () => {
      if (item.cutoutImage && image.getAttribute("src") === item.cutoutImage) {
        window.loadItemArt(image, item.image);
      } else {
        box.textContent = "Image unavailable";
      }
    });
    window.loadItemArt(image, item.cutoutImage || item.image);
    box.append(image);
    return box;
  }

  function metadata(item) {
    const fields = [item.category];
    if (item.subtype && !item.category.toLowerCase().includes(item.subtype.toLowerCase())) fields.push(item.subtype);
    const line = element("span", fields.join(" · "), "item-meta");
    if (item.rarity) line.append(element("span", item.rarity, "rarity"));
    return line;
  }

  function creditPrice(item) {
    if (item.category !== "Valuables") return null;
    const value = item.sellPrice ?? item.listedValue;
    if (value === undefined) return element("span", "Sell price unverified", "credit-price");
    const line = element("span", "", "credit-price");
    const icon = element("img");
    icon.src = "credit-icon.webp";
    icon.alt = "";
    icon.width = icon.height = 18;
    line.append(icon, element("span", value.toLocaleString() + " credits"),
      element("span", item.sellPrice === undefined ? "Listed value" : "Sell price", "credit-label"));
    return line;
  }

  function openItem(item) {
    detail.dataset.rarity = item.rarity;
    get("item-art").replaceWith(Object.assign(art(item, false), { id: "item-art" }));
    get("item-name").textContent = item.name;
    get("item-image-note").textContent = item.imageNote || "";
    get("item-image-note").hidden = !item.imageNote;
    get("item-meta").replaceChildren(metadata(item));
    const price = creditPrice(item);
    const priceBox = get("item-price");
    priceBox.replaceChildren(...(price ? [price] : []));
    priceBox.hidden = !price;
    const note = get("item-price-note");
    note.textContent = item.sellNote || "";
    note.hidden = !item.sellNote;
    get("item-description").textContent = item.description || "No description recorded. See the item source for more.";
    get("item-source").href = item.source;
    const hostname = new URL(item.source).hostname;
    const sourceName = hostname.endsWith(".fandom.com") ? "Marathon Wiki" : hostname === "marathonmeta.gg" ? "Marathon Meta" : "TauCeti.GG";
    get("item-source").textContent = "View on " + sourceName;
    const stats = Object.entries(item.stats);
    get("item-stats-wrap").hidden = !stats.length;
    get("item-stats-wrap").open = false;
    get("item-stats").replaceChildren(...stats.flatMap(([label, value]) => [element("dt", label), element("dd", String(value))]));
    detail.showModal();
  }

  function itemCard(item, index) {
    const card = element("button", "", "item-card");
    card.type = "button";
    card.dataset.rarity = item.rarity;
    card.style.setProperty("--position", index);
    card.append(art(item, true), element("strong", item.name, "item-title"), metadata(item));
    const price = creditPrice(item);
    if (price) card.append(price);
    card.addEventListener("click", () => openItem(item));
    return card;
  }

  function render() {
    if (!items) return;
    const tokens = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches = items.filter(item =>
      (!category.value || item.category === category.value) &&
      (!selectedSubtype || item.subtype === selectedSubtype) &&
      (!selectedRarity || item.rarity === selectedRarity) &&
      tokens.every(token => item.searchText.includes(token))
    );
    matches.sort((a, b) => {
      const byName = compare.compare(a.name, b.name);
      if (sort.value === "za") return -byName;
      if (sort.value === "rarity") return rarities.indexOf(b.rarity) - rarities.indexOf(a.rarity) || byName;
      return byName;
    });
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.min(page, pages);
    const shown = matches.slice((page - 1) * pageSize, page * pageSize);
    status.textContent = matches.length === items.length
      ? items.length.toLocaleString() + " item entries"
      : matches.length.toLocaleString() + " of " + items.length.toLocaleString() + " item entries";
    get("catalog-clear").hidden = !tokens.length && !category.value && !selectedRarity && sort.value === "az";
    for (const button of get("quick-filters").children) {
      button.setAttribute("aria-pressed", String(button.dataset.category === category.value));
    }
    slots.hidden = category.value !== "Implants";
    shells.hidden = category.value !== "Cores";
    for (const group of [slots, shells]) {
      for (const button of group.children) {
        button.setAttribute("aria-pressed", String(button.dataset.subtype === selectedSubtype));
      }
    }
    for (const button of rarityFilters.children) {
      button.setAttribute("aria-pressed", String(button.dataset.rarity === selectedRarity));
    }
    results.replaceChildren(...(shown.length
      ? shown.map(itemCard)
      : [element("p", "No items match those filters.", "catalog-empty")]));
    get("catalog-pages").hidden = pages <= 1;
    get("catalog-prev").disabled = page === 1;
    get("catalog-next").disabled = page === pages;
    get("catalog-page").textContent = "Page " + page.toLocaleString() + " of " + pages.toLocaleString();
  }

  function resetPage() {
    page = 1;
    render();
  }

  function selectCategory(name) {
    selectedSubtype = "";
    category.value = name;
    if (name === "Weapons" || name === "Unique weapons") selectedRarity = "";
    resetPage();
  }

  async function loadCatalog() {
    if (items || loading) return;
    loading = true;
    status.textContent = "Loading item database…";
    results.replaceChildren();
    try {
      const response = await fetch("catalog.json?v=shells-1");
      if (!response.ok) throw new Error("Catalog request failed");
      items = (await response.json()).map(item => ({
        ...item,
        searchText: [item.name, item.category, item.rarity, item.subtype, item.description, ...(item.aliases || [])].join(" ").toLowerCase()
      }));
      for (const name of [...new Set(items.map(item => item.category))].sort(compare.compare)) {
        category.add(new Option(name, name));
      }
      for (const name of ["", ...rarities]) {
        const button = element("button", name || "All rarities");
        button.type = "button";
        button.dataset.rarity = name;
        button.addEventListener("click", () => { selectedRarity = name; resetPage(); });
        rarityFilters.append(button);
      }
      function addSubtypeFilters(group, label, options) {
        for (const name of ["", ...options]) {
          const button = element("button", name || label);
          button.type = "button";
          button.dataset.subtype = name;
          button.addEventListener("click", () => { selectedSubtype = name; resetPage(); });
          group.append(button);
        }
      }
      addSubtypeFilters(slots, "All slots", ["Head", "Torso", "Leg"]);
      addSubtypeFilters(shells, "All shells", [
        "Destroyer", "Vandal", "Assassin", "Thief", "Sentinel", "Bishop", "Triage", "Recon"
      ]);
      for (const name of featured) {
        const button = element("button", name || "All items");
        button.type = "button";
        button.dataset.category = name;
        button.addEventListener("click", () => selectCategory(name));
        get("quick-filters").append(button);
      }
      render();
    } catch {
      status.textContent = "The item database could not load.";
      const retry = element("button", "Try again");
      retry.addEventListener("click", loadCatalog);
      results.replaceChildren(retry);
    } finally {
      loading = false;
    }
  }

  function route() {
    const showDatabase = location.hash === "#database";
    database.hidden = !showDatabase;
    get("quiz-view").hidden = showDatabase;
    for (const link of tabs) {
      if ((link.dataset.view === "database") === showDatabase) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (showDatabase) loadCatalog();
  }

  function movePage(delta) {
    page += delta;
    render();
    status.tabIndex = -1;
    status.focus({ preventScroll: true });
    status.scrollIntoView({ block: "center" });
  }
  search.addEventListener("input", resetPage);
  category.addEventListener("change", () => selectCategory(category.value));
  sort.addEventListener("change", resetPage);
  get("catalog-clear").addEventListener("click", () => {
    search.value = category.value = selectedRarity = selectedSubtype = "";
    sort.value = "az";
    resetPage();
    search.focus();
  });
  get("catalog-prev").addEventListener("click", () => movePage(-1));
  get("catalog-next").addEventListener("click", () => movePage(1));
  function outsideDialog(event) {
    const bounds = detail.getBoundingClientRect();
    return event.target === detail && (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom);
  }
  let pressedBackdrop = false;
  detail.addEventListener("pointerdown", event => { pressedBackdrop = outsideDialog(event); });
  detail.addEventListener("click", event => {
    if (pressedBackdrop && outsideDialog(event)) detail.close();
    pressedBackdrop = false;
  });
  addEventListener("hashchange", () => { route(); scrollTo(0, 0); });
  route();
})();
