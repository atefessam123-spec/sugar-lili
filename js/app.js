/* ============================================================
   sugar lili — منطق المنيو
   سلة محفوظة في localStorage، والطلب بيتبعت على واتساب.
   مفيش أسعار في الموقع: العميل يكتب طلبه، والسعر بيتبعتله في الرسالة.
   ============================================================ */
(function () {
  "use strict";

  const STORAGE_KEY = "sugar-lili-cart-v2";
  const cfg = brandConfig;

  const state = {
    cart: loadCart(),
    activeCategory: "all",
    search: "",
    currentProduct: null,
    qty: 1,
    selected: {}
  };

  /* ---------- أيقونات صغيرة (SVG) ---------- */
  const ICONS = {
    all: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>',
    torte: '<rect x="4" y="10" width="16" height="9" rx="2"/><path d="M4 14h16M12 10V6"/><circle cx="12" cy="4.5" r="1.2"/>',
    gateau: '<path d="M4 19h16V8L4 19z"/><path d="M8 19l12-6"/>',
    cheesecake: '<ellipse cx="12" cy="8.5" rx="7" ry="2.8"/><path d="M5 8.5v7c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-7"/>',
    donuts: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    cupcakes: '<path d="M7 12h10l-1.4 8H8.4z"/><path d="M7 12c0-3 2-5 5-5s5 2 5 5"/><path d="M12 7V4"/>',
    brownies: '<rect x="4" y="9" width="16" height="10" rx="2"/><path d="M4 13h16M11 9v10"/>',
    cookies: '<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="10" r="1"/><circle cx="14" cy="10.5" r="1"/><circle cx="12" cy="14.5" r="1"/>',
    photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 15l-4.5-4.5L11 16l-2.5-2.5L3 19"/>'
  };
  function icon(name, size) {
    const path = ICONS[name] || ICONS.all;
    return `<svg class="chip-icon" viewBox="0 0 24 24" width="${size || 16}" height="${size || 16}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  /* ---------- helpers ---------- */
  const $ = (id) => document.getElementById(id);

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cart)); } catch (e) {}
  }

  /* ---------- brand from config ---------- */
  function applyBrand() {
    document.documentElement.style.setProperty("--primary", cfg.primaryColor);
    $("brandName").textContent = cfg.name;
    $("brandSlogan").textContent = cfg.slogan;
    $("noticeStrip").textContent = cfg.orderNotice;
    $("capacityNote").textContent = cfg.capacityNotice;
    $("cartPriceNote").textContent = cfg.priceNote;
    $("checkoutPriceNote").textContent = cfg.priceNote;
    $("infoPrice").textContent = cfg.priceNote;
    $("pickupNote").textContent = "الاستلام من البيت: " + cfg.pickupAddress;
    $("infoPickup").textContent = cfg.pickupAddress;
    document.title = `${cfg.name} | المنيو`;
    $("infoWhatsapp").textContent = cfg.whatsappDisplay;
    $("infoAdvance").textContent = cfg.advanceNote;
    $("infoWhatsappBtn").href = `https://wa.me/${cfg.whatsappNumber}`;
    if (cfg.facebookUrl) {
      const fb = $("infoFacebookBtn");
      fb.href = cfg.facebookUrl; fb.hidden = false;
    }
  }

  /* ---------- categories ---------- */
  function renderCategories() {
    const nav = $("categoryNav");
    nav.innerHTML = "";
    const all = document.createElement("button");
    all.type = "button";
    all.className = "cat-chip" + (state.activeCategory === "all" ? " is-active" : "");
    all.innerHTML = `${icon("all")}<span>كل الحاجات</span><span class="cat-count">${products.length}</span>`;
    all.addEventListener("click", () => selectCategory("all"));
    nav.appendChild(all);

    categories.slice().sort((a, b) => a.order - b.order).forEach((cat) => {
      const count = products.filter((p) => p.categoryId === cat.id).length;
      if (!count) return;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "cat-chip" + (state.activeCategory === cat.id ? " is-active" : "");
      chip.innerHTML = `${icon(cat.id)}<span>${cat.name}</span><span class="cat-count">${count}</span>`;
      chip.addEventListener("click", () => selectCategory(cat.id));
      nav.appendChild(chip);
    });

  }

  function selectCategory(id) {
    state.activeCategory = id;
    renderCategories();
    renderProducts();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- products ---------- */
  function visibleProducts() {
    const q = state.search.trim();
    return products.filter((p) => {
      const inCat = state.activeCategory === "all" || p.categoryId === state.activeCategory;
      const inSearch = !q || (p.name + " " + p.description).includes(q);
      return inCat && inSearch;
    });
  }

  function renderProducts() {
    const grid = $("productsGrid");
    const list = visibleProducts();
    grid.innerHTML = "";
    $("emptyState").hidden = list.length > 0;

    list.forEach((p) => {
      const card = document.createElement("article");
      card.className = "product-card";
      card.innerHTML = `
        <div class="product-thumb">
          <img src="${p.image}" alt="${p.name}" loading="lazy">
          ${p.badge ? `<span class="badge">${p.badge}</span>` : ""}
        </div>
        <div class="product-body">
          <h3 class="product-name">${p.name}</h3>
          <p class="product-desc">${p.description}</p>
          <div class="product-foot">
            <span class="price-note">${p.unit ? p.unit + " · " : ""}السعر في الرسالة</span>
            <button class="add-btn" type="button" aria-label="أضيفي ${p.name} للطلب">+</button>
          </div>
        </div>`;
      card.addEventListener("click", () => openProduct(p.id));
      grid.appendChild(card);
    });
  }

  /* ---------- product sheet ---------- */
  function openProduct(id) {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    state.currentProduct = p;
    state.qty = 1;
    state.selected = {};

    $("productSheetImage").src = p.image;
    $("productSheetImage").alt = p.name;
    $("productSheetName").textContent = p.name;
    $("productSheetDescription").textContent = p.description;
    $("productSheetAdvance").hidden = !p.advance;
    $("productAlbumBtn").hidden = p.id !== "torte-custom";
    $("sheetQtyValue").textContent = "1";

    const groups = (p.options || []).map((gid) => optionGroups[gid]).filter(Boolean);
    const wrap = $("productSheetOptions");
    wrap.innerHTML = "";
    groups.forEach((group) => {
      const box = document.createElement("div");
      box.className = "opt-group";
      const hint = group.type === "single" ? "اختاري واحد" : "اختياري";
      box.innerHTML = `<p class="opt-title">${group.title}<span>${hint}</span></p>`;
      const list = document.createElement("div");
      list.className = "opt-list";

      group.options.forEach((opt, i) => {
        const label = document.createElement("label");
        label.className = "opt-pill";
        const input = document.createElement("input");
        input.type = group.type === "single" ? "radio" : "checkbox";
        input.name = "grp-" + group.id;
        input.value = opt.id;
        if (group.type === "single" && group.required && !group.noDefault && i === 0) {
          input.checked = true;
          state.selected[group.id] = opt.id;
          label.classList.add("is-checked");
        }
        input.addEventListener("change", () => {
          if (group.type === "single") {
            state.selected[group.id] = opt.id;
            list.querySelectorAll(".opt-pill").forEach((el) => el.classList.remove("is-checked"));
            label.classList.add("is-checked");
          } else {
            const arr = state.selected[group.id] || [];
            state.selected[group.id] = input.checked ? arr.concat(opt.id) : arr.filter((x) => x !== opt.id);
            label.classList.toggle("is-checked", input.checked);
          }
        });
        label.appendChild(input);
        label.insertAdjacentHTML("beforeend", `<span>${opt.name}${opt.hint ? `<small class="opt-hint">${opt.hint}</small>` : ""}</span>`);
        list.appendChild(label);
      });

      box.appendChild(list);
      wrap.appendChild(box);
    });

    openSheet("productSheet", "productOverlay");
  }

  function selectedOptionObjects() {
    const p = state.currentProduct;
    const out = [];
    if (!p || !p.options) return out;
    p.options.forEach((gid) => {
      const group = optionGroups[gid];
      if (!group) return;
      const val = state.selected[gid];
      const ids = Array.isArray(val) ? val : val ? [val] : [];
      ids.forEach((oid) => {
        const opt = group.options.find((o) => o.id === oid);
        if (opt) out.push({ group: group.title, name: opt.hint ? `${opt.name} (${opt.hint})` : opt.name });
      });
    });
    return out;
  }

  function addCurrentToCart() {
    const p = state.currentProduct;
    const missing = (p.options || []).map((gid) => optionGroups[gid]).filter((g) => g && g.type === "single" && g.required && !state.selected[g.id])[0];
    if (missing) { showToast(`اختاري ${missing.title} الأول`, "error"); return; }
    const opts = selectedOptionObjects();
    const key = p.id + "|" + opts.map((o) => o.group + ":" + o.name).sort().join(",");
    const existing = state.cart.find((i) => i.key === key);
    if (existing) existing.qty += state.qty;
    else state.cart.push({ key, id: p.id, name: p.name, image: p.image, qty: state.qty, options: opts });
    saveCart();
    renderCart();
    closeSheet("productSheet", "productOverlay");
    showToast("اتضاف للطلب ✓", "success");
  }

  /* ---------- cart ---------- */
  function cartCount() { return state.cart.reduce((s, i) => s + i.qty, 0); }

  function renderCart() {
    const bar = $("cartBar");
    const count = cartCount();
    bar.hidden = count === 0;
    $("cartBarCount").textContent = count;
    $("cartBarLabel").textContent = count === 1 ? "صنف واحد في الطلب" : `${count} أصناف في الطلب`;

    const list = $("cartItemsList");
    list.innerHTML = "";
    $("cartEmptyState").hidden = count > 0;
    $("cartPriceNote").hidden = count === 0;

    state.cart.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "cart-item";
      const optsText = item.options.length
        ? item.options.map((o) => `${o.group}: ${o.name}`).join(" • ")
        : "";
      row.innerHTML = `
        <img class="cart-item-thumb" src="${item.image}" alt="">
        <div class="cart-item-main">
          <p class="cart-item-name">${item.name}</p>
          ${optsText ? `<p class="cart-item-opts">${optsText}</p>` : ""}
          <div class="cart-item-foot">
            <div class="qty-control">
              <button class="qty-btn" type="button" data-act="minus" aria-label="تقليل">&minus;</button>
              <span class="qty-value">${item.qty}</span>
              <button class="qty-btn" type="button" data-act="plus" aria-label="زيادة">+</button>
            </div>
            <button class="remove-btn" type="button" data-act="remove">حذف</button>
          </div>
        </div>`;
      row.querySelector('[data-act="minus"]').addEventListener("click", () => changeQty(idx, -1));
      row.querySelector('[data-act="plus"]').addEventListener("click", () => changeQty(idx, 1));
      row.querySelector('[data-act="remove"]').addEventListener("click", () => {
        state.cart.splice(idx, 1); saveCart(); renderCart();
      });
      list.appendChild(row);
    });
  }

  function changeQty(idx, delta) {
    const item = state.cart[idx];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) state.cart.splice(idx, 1);
    saveCart();
    renderCart();
  }

  function clearCart() {
    state.cart = [];
    saveCart();
    renderCart();
  }

  /* ---------- checkout ---------- */
  function fieldError(id, show) {
    const el = $(id);
    if (el) el.hidden = !show;
    return show;
  }

  function validate() {
    const name = $("customerName").value.trim();
    const phone = $("customerPhone").value.trim();
    let bad = false;
    bad = fieldError("errorName", name.length < 2) || bad;
    bad = fieldError("errorPhone", !/^01[0125][0-9]{8}$/.test(phone)) || bad;
    if (bad) showToast("كمّلي البيانات الناقصة", "error");
    return !bad;
  }

  function formatDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }

  function buildOrderMessage() {
    const name = $("customerName").value.trim();
    const phone = $("customerPhone").value.trim();
    const notes = $("orderNotes").value.trim();
    const eventDate = $("eventDate").value;

    const lines = [];
    lines.push("طلب جديد من منيو sugar lili 🎂", "");
    lines.push(`الاسم: ${name}`);
    lines.push(`الموبايل: ${phone}`);
    lines.push("نوع الطلب: استلام من البيت");
    lines.push(`العنوان: ${cfg.pickupAddress}`);
    if (eventDate) lines.push(`تاريخ المناسبة: ${formatDate(eventDate)}`);
    lines.push("", "--------------------", "الطلب:", "");
    state.cart.forEach((item) => {
      lines.push(`${item.qty} × ${item.name}`);
      item.options.forEach((o) => lines.push(`  - ${o.group}: ${o.name}`));
      lines.push("");
    });
    lines.push("--------------------");
    lines.push(`عدد الأصناف: ${cartCount()}`);
    if (notes) { lines.push("", `ملاحظات: ${notes}`); }
    lines.push("", "مستني ردك بالسعر والموعد 🙏");
    return lines.join("\n");
  }

  function sendOrder() {
    if (!validate()) return;
    const msg = buildOrderMessage();
    const url = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    showToast("تم تجهيز طلبك، كمّلي الإرسال في واتساب", "success");
    clearCart();
    $("checkoutForm").reset();
    closeSheet("checkoutSheet", "checkoutOverlay");
  }

  /* ---------- sheets ---------- */
  function openSheet(sheetId, overlayId) {
    $(sheetId).hidden = false;
    $(overlayId).hidden = false;
    document.body.classList.add("no-scroll");
  }
  function closeSheet(sheetId, overlayId) {
    $(sheetId).hidden = true;
    $(overlayId).hidden = true;
    if (document.querySelectorAll(".bottom-sheet:not([hidden])").length === 0) {
      document.body.classList.remove("no-scroll");
    }
  }

  /* ---------- toast ---------- */
  function showToast(text, type) {
    const box = $("toastContainer");
    const t = document.createElement("div");
    t.className = "toast" + (type === "success" ? " toast-success" : type === "error" ? " toast-error" : "");
    t.textContent = text;
    box.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  /* ---------- events ---------- */
  function bindEvents() {
    $("searchInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      $("searchClear").hidden = !e.target.value;
      renderProducts();
    });
    $("searchClear").addEventListener("click", () => {
      $("searchInput").value = ""; state.search = ""; $("searchClear").hidden = true; renderProducts();
    });

    $("sheetQtyMinus").addEventListener("click", () => {
      state.qty = Math.max(1, state.qty - 1);
      $("sheetQtyValue").textContent = state.qty;
    });
    $("sheetQtyPlus").addEventListener("click", () => {
      state.qty = Math.min(30, state.qty + 1);
      $("sheetQtyValue").textContent = state.qty;
    });
    $("addToCartBtn").addEventListener("click", addCurrentToCart);

    $("productSheetClose").addEventListener("click", () => closeSheet("productSheet", "productOverlay"));
    $("productOverlay").addEventListener("click", () => closeSheet("productSheet", "productOverlay"));

    $("cartBar").addEventListener("click", () => { renderCart(); openSheet("cartSheet", "cartOverlay"); });
    $("cartSheetClose").addEventListener("click", () => closeSheet("cartSheet", "cartOverlay"));
    $("cartOverlay").addEventListener("click", () => closeSheet("cartSheet", "cartOverlay"));
    $("clearCartBtn").addEventListener("click", () => { clearCart(); showToast("اتفرغ الطلب"); });
    $("goToCheckoutBtn").addEventListener("click", () => {
      if (!state.cart.length) { showToast("ضيفي حاجة للطلب الأول", "error"); return; }
      closeSheet("cartSheet", "cartOverlay");
      openSheet("checkoutSheet", "checkoutOverlay");
    });

    $("checkoutSheetClose").addEventListener("click", () => closeSheet("checkoutSheet", "checkoutOverlay"));
    $("checkoutOverlay").addEventListener("click", () => closeSheet("checkoutSheet", "checkoutOverlay"));
    $("confirmOrderBtn").addEventListener("click", sendOrder);


    $("infoBtn").addEventListener("click", () => openSheet("infoSheet", "infoOverlay"));
    $("infoSheetClose").addEventListener("click", () => closeSheet("infoSheet", "infoOverlay"));
    $("infoOverlay").addEventListener("click", () => closeSheet("infoSheet", "infoOverlay"));

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      closeSheet("productSheet", "productOverlay");
      closeSheet("cartSheet", "cartOverlay");
      closeSheet("checkoutSheet", "checkoutOverlay");
      closeSheet("infoSheet", "infoOverlay");
    });
  }

  /* ---------- boot ---------- */
  function init() {
    applyBrand();
    renderCategories();
    renderProducts();
    renderCart();
    bindEvents();
    if (state.cart.length) showToast("عندك طلب محفوظ من قبل");
  }

  /* معاينة للقطات الشاشة فقط: index.html?demo=cart أو ?demo=checkout */
  function demoMode() {
    const mode = new URLSearchParams(location.search).get("demo");
    if (!mode) return;
    const pick = (id, extra) => {
      const p = products.find((x) => x.id === id);
      state.currentProduct = p;
      state.selected = {};
      (p.options || []).forEach((gid) => {
        const g = optionGroups[gid];
        if (g && g.type === "single" && g.required) {
          const pickOpt = g.options.find((o) => o.id === "s16") || g.options[0];
          state.selected[gid] = pickOpt.id;
        }
      });
      state.qty = 1;
      addCurrentToCart();
      if (extra) { state.currentProduct = p; state.qty = extra; addCurrentToCart(); }
    };
    if (mode === "product") { openProduct("torte-cream"); return; }
    pick("torte-cream", 1);
    pick("cupcake-box6", 0);
    pick("cookie-choc", 2);
    const tc = $("toastContainer"); if (tc) tc.innerHTML = "";
    if (mode === "cart") { renderCart(); openSheet("cartSheet", "cartOverlay"); }
    if (mode === "checkout") {
      renderCart();
      $("customerName").value = "منة";
      $("customerPhone").value = "01012345678";
      $("eventDate").value = "2026-12-30";
      $("orderNotes").value = "كتابة happy birthday على التورتة";
      openSheet("checkoutSheet", "checkoutOverlay");
    }
  }

  document.addEventListener("DOMContentLoaded", () => { init(); demoMode(); });
})();
