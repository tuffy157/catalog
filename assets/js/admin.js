(function () {
  const els = {
    setupWarning: document.getElementById("setupWarning"),
    loginBox: document.getElementById("loginBox"),
    loginButton: document.getElementById("loginButton"),
    magicLinkButton: document.getElementById("magicLinkButton"),
    logoutButton: document.getElementById("logoutButton"),
    emailInput: document.getElementById("emailInput"),
    passwordInput: document.getElementById("passwordInput"),
    loginMessage: document.getElementById("loginMessage"),
    productFormWrap: document.getElementById("productFormWrap"),
    productForm: document.getElementById("productForm"),
    imageInput: document.getElementById("imageInput"),
    brandInput: document.getElementById("brandInput"),
    categoryInput: document.getElementById("categoryInput"),
    nameInput: document.getElementById("nameInput"),
    priceInput: document.getElementById("priceInput"),
    descriptionInput: document.getElementById("descriptionInput"),
    publishedInput: document.getElementById("publishedInput"),
    formMessage: document.getElementById("formMessage"),
    registeredProductsWrap: document.getElementById("registeredProductsWrap"),
    adminProducts: document.getElementById("adminProducts")
  };

  let client = null;

  document.addEventListener("DOMContentLoaded", init);

  async function init() {
    client = window.IGGY.getSupabaseClient();

    if (!client) {
      els.setupWarning.hidden = false;
      els.loginMessage.textContent = "Supabase 未設定のため、管理者ログインと商品登録はまだ使えません。";
      els.loginButton.disabled = true;
      els.magicLinkButton.disabled = true;
      return;
    }

    bindEvents();
    await refreshSession();
  }

  function bindEvents() {
    els.loginButton.addEventListener("click", loginWithPassword);
    els.magicLinkButton.addEventListener("click", sendMagicLink);
    els.logoutButton.addEventListener("click", logout);
    els.productForm.addEventListener("submit", createProduct);

    client.auth.onAuthStateChange(() => {
      refreshSession();
    });
  }

  async function refreshSession() {
    const { data } = await client.auth.getSession();
    const session = data.session;

    if (session) {
      els.loginBox.hidden = true;
      els.productFormWrap.hidden = false;
      els.registeredProductsWrap.hidden = false;
      els.logoutButton.hidden = false;
      await loadAdminProducts();
    } else {
      els.loginBox.hidden = false;
      els.productFormWrap.hidden = true;
      els.registeredProductsWrap.hidden = true;
      els.logoutButton.hidden = true;
    }
  }

  async function loginWithPassword() {
    clearMessage(els.loginMessage);

    const email = els.emailInput.value.trim();
    const password = els.passwordInput.value;

    if (!email || !password) {
      setMessage(els.loginMessage, "メールアドレスとパスワードを入力してください。", true);
      return;
    }

    const { error } = await client.auth.signInWithPassword({ email, password });

    if (error) {
      setMessage(els.loginMessage, error.message, true);
      return;
    }

    setMessage(els.loginMessage, "ログインしました。");
  }

  async function sendMagicLink() {
    clearMessage(els.loginMessage);

    const email = els.emailInput.value.trim();

    if (!email) {
      setMessage(els.loginMessage, "メールアドレスを入力してください。", true);
      return;
    }

    const { error } = await client.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.href
      }
    });

    if (error) {
      setMessage(els.loginMessage, error.message, true);
      return;
    }

    setMessage(els.loginMessage, "Magic Link を送信しました。メールを確認してください。");
  }

  async function logout() {
    await client.auth.signOut();
    await refreshSession();
  }

  async function createProduct(event) {
    event.preventDefault();
    clearMessage(els.formMessage);

    const file = els.imageInput.files[0];

    if (!file) {
      setMessage(els.formMessage, "商品画像を選択してください。", true);
      return;
    }

    const submitButton = els.productForm.querySelector("button[type='submit']");
    submitButton.disabled = true;
    submitButton.textContent = "登録中...";

    try {
      const imageUrl = await uploadImage(file);

      const payload = {
        brand: els.brandInput.value.trim(),
        category: els.categoryInput.value,
        name: els.nameInput.value.trim(),
        reference_price: Number(els.priceInput.value),
        description: els.descriptionInput.value.trim(),
        image_url: imageUrl,
        published: els.publishedInput.checked
      };

      const { error } = await client.from("products").insert(payload);

      if (error) throw error;

      els.productForm.reset();
      els.publishedInput.checked = true;

      setMessage(els.formMessage, "商品を登録しました。");
      await loadAdminProducts();
    } catch (error) {
      console.error(error);
      setMessage(els.formMessage, error.message || "登録に失敗しました。", true);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "登録する";
    }
  }

  async function uploadImage(file) {
    const bucket = window.IGGY_CONFIG.STORAGE_BUCKET;
    const extension = file.name.split(".").pop();
    const safeName = file.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9-_]/g, "-")
      .toLowerCase();

    const filePath = `${Date.now()}-${safeName}.${extension}`;

    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) throw uploadError;

    const { data } = client.storage.from(bucket).getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function loadAdminProducts() {
    els.adminProducts.innerHTML = "読み込み中...";

    const { data, error } = await client
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      els.adminProducts.innerHTML = `<p class="form-message error">${escapeHtml(error.message)}</p>`;
      return;
    }

    if (!data || data.length === 0) {
      els.adminProducts.innerHTML = `<p class="form-message">登録済み商品はまだありません。</p>`;
      return;
    }

    els.adminProducts.innerHTML = "";

    data.forEach((product) => {
      const row = document.createElement("article");
      row.className = "admin-product-row";

      row.innerHTML = `
        <img src="${escapeAttribute(product.image_url)}" alt="${escapeAttribute(product.name)}" loading="lazy" />
        <div>
          <p class="admin-product-title">${escapeHtml(product.brand)} / ${escapeHtml(product.category)}</p>
          <p class="admin-product-meta">${escapeHtml(product.name)} ・ 参考上代：${formatPrice(product.reference_price)} ・ ${product.published ? "公開中" : "非公開"}</p>
        </div>
        <button class="small-danger" type="button">削除</button>
      `;

      row.querySelector("button").addEventListener("click", async () => {
        const ok = window.confirm(`「${product.name}」を削除しますか？`);
        if (!ok) return;

        const { error: deleteError } = await client
          .from("products")
          .delete()
          .eq("id", product.id);

        if (deleteError) {
          window.alert(deleteError.message);
          return;
        }

        await loadAdminProducts();
      });

      els.adminProducts.appendChild(row);
    });
  }

  function setMessage(element, message, isError) {
    element.textContent = message;
    element.classList.toggle("error", Boolean(isError));
  }

  function clearMessage(element) {
    setMessage(element, "", false);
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
