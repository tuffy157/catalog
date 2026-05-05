(function () {
  const detail = document.getElementById("productDetail");

  document.addEventListener("DOMContentLoaded", init);

  async function init() {
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
      renderNotFound("商品IDが指定されていません。");
      return;
    }

    const product = await loadProduct(id);

    if (!product) {
      renderNotFound("商品が見つかりませんでした。");
      return;
    }

    renderProduct(product);
  }

  async function loadProduct(id) {
    const client = window.IGGY.getSupabaseClient();

    if (!client) {
      return (window.IGGY_EXAMPLE_PRODUCTS || []).find((product) => String(product.id) === String(id));
    }

    const { data, error } = await client
      .from("products")
      .select("*")
      .eq("id", id)
      .eq("published", true)
      .single();

    if (error) {
      console.error(error);
      return null;
    }

    return data;
  }

  function renderProduct(product) {
    const conditionTag = product.condition_tag || "A";

    detail.innerHTML = `
      <div class="product-detail-image-wrap">
        <img
          class="product-detail-image"
          src="${escapeAttribute(product.image_url)}"
          alt="${escapeAttribute(product.brand)} ${escapeAttribute(product.name)}"
        />
        <span class="condition-badge detail-badge condition-${escapeAttribute(conditionTag)}">
          状態 ${escapeHtml(conditionTag)}
        </span>
      </div>

      <div class="product-detail-content">
        <p class="eyebrow">${escapeHtml(product.brand)} / ${escapeHtml(product.category)}</p>
        <h1>${escapeHtml(product.name)}</h1>

        <dl class="detail-list">
          <div>
            <dt>ブランド</dt>
            <dd>${escapeHtml(product.brand)}</dd>
          </div>

          <div>
            <dt>カテゴリー</dt>
            <dd>${escapeHtml(product.category)}</dd>
          </div>

          <div>
            <dt>状態タグ</dt>
            <dd>状態 ${escapeHtml(conditionTag)}${getConditionText(conditionTag)}</dd>
          </div>

          <div>
            <dt>参考上代</dt>
            <dd>${formatPrice(product.reference_price)}</dd>
          </div>
        </dl>

        <section class="description-box">
          <h2>メモ・説明</h2>
          <p>${escapeHtml(product.description || "説明はまだ登録されていません。").replaceAll("\n", "<br>")}</p>
        </section>

        <p class="detail-note">
          このページはカタログ表示用です。購入機能はありません。
        </p>
      </div>
    `;
  }

  function renderNotFound(message) {
    detail.innerHTML = `
      <section class="empty-state">
        <p>${escapeHtml(message)}</p>
        <a class="secondary-button inline-button" href="./index.html">一覧へ戻る</a>
      </section>
    `;
  }

  function getConditionText(tag) {
    const map = {
      A: "：良い状態",
      B: "：通常使用感あり",
      C: "：使用感・ダメージあり"
    };

    return map[tag] || "";
  }

  function formatPrice(value) {
    const number = Number(value || 0);
    return new Intl.NumberFormat("ja-JP", {
      style: "currency",
      currency: "JPY",
      maximumFractionDigits: 0
    }).format(number);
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
