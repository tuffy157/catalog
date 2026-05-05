(function () {
  const state = {
    products: [],
    query: "",
    brand: "",
    category: "",
    favoritesOnly: false,
    favorites: new Set(JSON.parse(localStorage.getItem("tuffy157:favorites") || "[]"))
  };

  const els = {
    grid: document.getElementById("productGrid"),
    empty: document.getElementById("emptyState"),
    resultCount: document.getElementById("resultCount"),
    activeFilterText: document.getElementById("activeFilterText"),
    searchInput: document.getElementById("searchInput"),
    drawerSearch: document.getElementById("drawerSearch"),
    brandFilter: document.getElementById("brandFilter"),
    categoryFilter: document.getElementById("categoryFilter"),
    favoriteToggle: document.getElementById("favoriteToggle"),
    menuButton: document.getElementById("menuButton"),
    drawer: document.getElementById("drawer"),
    drawerClose: document.getElementById("drawerClose"),
    overlay: document.getElementById("overlay"),
    clearFilters: document.getElementById("clearFilters"),
    searchToggle: document.getElementById("searchToggle")
  };

  document.addEventListener("DOMContentLoaded", init);

  async function init() {
    bindEvents();
    state.products = await loadProducts();
    populateFilters();
    render();
  }

  function bindEvents() {
    els.searchInput.addEventListener("input", (event) => {
      state.query = event.target.value.trim();
      els.drawerSearch.value = state.query;
      render();
    });

    els.drawerSearch.addEventListener("input", (event) => {
      state.query = event.target.value.trim();
      els.searchInput.value = state.query;
      render();
    });

    els.brandFilter.addEventListener("change", (event) => {
      state.brand = event.target.value;
      render();
    });

    els.categoryFilter.addEventListener("change", (event) => {
      state.category = event.target.value;
      render();
    });

    els.favoriteToggle.addEventListener("click", () => {
      state.favoritesOnly = !state.favoritesOnly;
      els.favoriteToggle.classList.toggle("active", state.favoritesOnly);
      render();
    });

    els.menuButton.addEventListener("click", openDrawer);
    els.drawerClose.addEventListener("click", closeDrawer);
    els.overlay.addEventListener("click", closeDrawer);

    els.clearFilters.addEventListener("click", () => {
      state.query = "";
      state.brand = "";
      state.category = "";
      state.favoritesOnly = false;

      els.searchInput.value = "";
      els.drawerSearch.value = "";
      els.brandFilter.value = "";
      els.categoryFilter.value = "";
      els.favoriteToggle.classList.remove("active");

      render();
    });

    els.searchToggle.addEventListener("click", () => {
      els.searchInput.focus();
      window.scrollTo({
        top: document.getElementById("toolbar").offsetTop - 90,
        behavior: "smooth"
      });
    });
  }

  async function loadProducts() {
    const client = window.IGGY.getSupabaseClient();

    if (!client) {
      return window.IGGY_EXAMPLE_PRODUCTS;
    }

    const { data, error } = await client
      .from("products")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      return window.IGGY_EXAMPLE_PRODUCTS;
    }

    return data || [];
  }

  function populateFilters() {
    const brands = unique(state.products.map((product) => product.brand));
    const categories = unique(state.products.map((product) => product.category));

    fillSelect(els.brandFilter, brands);
    fillSelect(els.categoryFilter, categories);
  }

  function fillSelect(select, values) {
    values.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
  }

  function unique(values) {
    return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "ja"));
  }

  function getFilteredProducts() {
    const q = normalize(state.query);

    return state.products.filter((product) => {
      const matchesQuery = !q || [
        product.brand,
        product.category,
        product.name,
        product.description,
        product.condition_tag
      ].some((value) => normalize(value).includes(q));

      const matchesBrand = !state.brand || product.brand === state.brand;
      const matchesCategory = !state.category || product.category === state.category;
      const matchesFavorite = !state.favoritesOnly || state.favorites.has(String(product.id));

      return matchesQuery && matchesBrand && matchesCategory && matchesFavorite;
    });
  }

  function render() {
    const products = getFilteredProducts();

    els.grid.innerHTML = "";
    els.empty.hidden = products.length !== 0;
    els.resultCount.textContent = `${products.length} items`;
    els.activeFilterText.textContent = getActiveFilterText();

    const fragment = document.createDocumentFragment();

    products.forEach((product) => {
      fragment.appendChild(createProductCard(product));
    });

    els.grid.appendChild(fragment);
  }

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const productId = String(product.id);
    const isFavorite = state.favorites.has(productId);
    const detailUrl = `./product.html?id=${encodeURIComponent(productId)}`;
    const conditionTag = product.condition_tag || "A";

    card.innerHTML = `
      <a class="product-image-link" href="${detailUrl}" aria-label="${escapeHtml(product.name)}">
        <img
          class="product-image"
          src="${escapeAttribute(product.image_url)}"
          alt="${escapeAttribute(product.brand)} ${escapeAttribute(product.name)}"
          loading="lazy"
        />
        <span class="condition-badge condition-${escapeAttribute(conditionTag)}">状態 ${escapeHtml(conditionTag)}</span>
      </a>

      <button class="favorite-button ${isFavorite ? "active" : ""}" type="button" aria-label="お気に入り">
        ${isFavorite ? "♥" : "♡"}
      </button>

      <div class="product-info">
        <p class="product-brand-category">${escapeHtml(product.brand)} / ${escapeHtml(product.category)}</p>
        <p class="product-name">${escapeHtml(product.name)}</p>
        <p class="product-price">参考上代：${formatPrice(product.reference_price)}</p>
      </div>
    `;

    const favoriteButton = card.querySelector(".favorite-button");
    favoriteButton.addEventListener("click", () => toggleFavorite(productId, favoriteButton));

    return card;
  }

  function toggleFavorite(productId, button) {
    if (state.favorites.has(productId)) {
      state.favorites.delete(productId);
      button.classList.remove("active");
      button.textContent = "♡";
    } else {
      state.favorites.add(productId);
      button.classList.add("active");
      button.textContent = "♥";
    }

    localStorage.setItem("tuffy157:favorites", JSON.stringify([...state.favorites]));

    if (state.favoritesOnly) {
      render();
    }
  }

  function formatPrice(value) {
    const number = Number(value || 0);
    return new Intl.NumberFormat("ja-JP", {
      style: "currency",
      currency: "JPY",
      maximumFractionDigits: 0
    }).format(number);
  }

  function getActiveFilterText() {
    const parts = [];

    if (state.query) parts.push(`検索: ${state.query}`);
    if (state.brand) parts.push(`ブランド: ${state.brand}`);
    if (state.category) parts.push(`カテゴリー: ${state.category}`);
    if (state.favoritesOnly) parts.push("お気に入りのみ");

    return parts.join(" / ");
  }

  function normalize(value) {
    return String(value || "").toLowerCase().trim();
  }

  function openDrawer() {
    els.drawer.classList.add("open");
    els.overlay.classList.add("show");
  }

  function closeDrawer() {
    els.drawer.classList.remove("open");
    els.overlay.classList.remove("show");
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function escapeAttribute(value) {
    return escapeHtml(value);
  }
})();
