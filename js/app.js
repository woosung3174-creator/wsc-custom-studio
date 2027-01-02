/* ============================================================
   WSC · CUSTOM STUDIO — app.js
   상품 목록 · 카테고리 필터 · 상세 모달 · 장바구니 드로어 · 주문서
   ============================================================ */
(function () {
  "use strict";

  /* ---------- helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const won = (n) => Number(n).toLocaleString("ko-KR") + "원";

  const STORAGE = {
    cart: "wsc.cart.v1",
    buyer: "wsc.buyer.v1",
    shipping: "wsc.shipping.v1",
    filter: "wsc.filter.v1"
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  const getProduct = (id) => PRODUCTS.find((p) => p.id === id);
  const getColor = (id) => COLORS.find((c) => c.id === id) || COLORS[0];
  const shippingList = typeof WSC_SHIPPING !== "undefined" ? WSC_SHIPPING : [
    { id: "half", name: "반값택배", fee: 2000, note: "GS25 편의점 반값택배 · 수령 지점 지정" },
    { id: "normal", name: "일반택배", fee: 4000, note: "택배사 일반 배송 · 주소지 배송" }
  ];
  const getShipping = (id) => shippingList.find((s) => s.id === id) || shippingList[0];

  /* ---------- 기간 한정 할인 (js/config.js의 WSC_PROMO) ----------
     가격은 항상 상품 ID로 현재 유효 가격을 다시 계산합니다.
     (localStorage 장바구니에 저장된 값은 id·colorId·qty·memo뿐이라
      기존 장바구니도 할인 시작/종료 시 자동으로 바른 가격이 됩니다.) */
  const PROMO = (typeof WSC_PROMO !== "undefined" && WSC_PROMO) ? WSC_PROMO : null;

  function promoActive(at) {
    if (!PROMO || PROMO.enabled === false || !PROMO.endAt) return false;
    const end = Date.parse(PROMO.endAt);
    if (isNaN(end)) return false;
    const now = (at === undefined ? Date.now() : new Date(at).getTime());
    // "2027-01-31 23:59:59+09:00" 까지 = 2027-02-01 00:00:00 KST 직전까지 유효
    return now <= end + 999;
  }
  function getDiscount(p) {
    if (!p || !promoActive()) return 0;
    const d = Math.max(0, parseInt(p.discount, 10) || 0);
    return Math.min(d, p.price);
  }
  function getFinalPrice(p) { return p ? p.price - getDiscount(p) : 0; }
  function promoBadgeText(d) {
    return (PROMO.shortLabel || "할인") + " -" + d.toLocaleString("ko-KR") + "원";
  }

  /* ---------- state ---------- */
  const state = {
    filter: loadJSON(STORAGE.filter, "all"),
    cart: normalizeCart(loadJSON(STORAGE.cart, [])),
    shipping: loadJSON(STORAGE.shipping, (typeof WSC_CONFIG !== "undefined" && WSC_CONFIG.defaultShipping) || "half"),
    buyer: Object.assign({ name: "", receive: "", extra: "" }, loadJSON(STORAGE.buyer, {})),
    modal: { productId: null, imageIndex: 0, colorId: COLORS[0].id, qty: 1, memo: "" },
    lastFocus: null
  };
  if (!shippingList.some((s) => s.id === state.shipping)) state.shipping = shippingList[0].id;
  if (!CATEGORIES.some((c) => c.id === state.filter)) state.filter = "all";

  function normalizeCart(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    list.forEach((it) => {
      if (!it || !getProduct(it.id) || !COLORS.some((c) => c.id === it.colorId)) return;
      const qty = Math.min(99, Math.max(1, parseInt(it.qty, 10) || 1));
      out.push({
        key: it.key || makeKey(it.id, it.colorId, it.memo || ""),
        id: it.id,
        colorId: it.colorId,
        qty: qty,
        memo: typeof it.memo === "string" ? it.memo : ""
      });
    });
    return out;
  }
  const makeKey = (id, colorId, memo) => id + "|" + colorId + "|" + memo.trim();

  /* ---------- elements ---------- */
  const el = {
    filterBar: $("#filterBar"),
    productGrid: $("#productGrid"),
    overlay: $("#overlay"),
    // modal
    modal: $("#productModal"),
    modalClose: $("#modalClose"),
    galleryMainImg: $("#galleryMainImg"),
    galleryPrev: $("#galleryPrev"),
    galleryNext: $("#galleryNext"),
    galleryCount: $("#galleryCount"),
    galleryThumbs: $("#galleryThumbs"),
    galleryStage: $("#galleryStage"),
    modalCat: $("#modalCat"),
    modalTitle: $("#modalTitle"),
    modalPrice: $("#modalPrice"),
    modalPromoNote: $("#modalPromoNote"),
    modalDesc: $("#modalDesc"),
    modalFeatures: $("#modalFeatures"),
    colorSwatches: $("#colorSwatches"),
    selectedColorName: $("#selectedColorName"),
    qtyMinus: $("#qtyMinus"),
    qtyPlus: $("#qtyPlus"),
    qtyInput: $("#qtyInput"),
    modalLineTotal: $("#modalLineTotal"),
    modalLineTotalWas: $("#modalLineTotalWas"),
    memoInput: $("#memoInput"),
    modalWarning: $("#modalWarning"),
    addToCartBtn: $("#addToCartBtn"),
    // inquiry modal (그리드 마지막 문의 카드)
    inquiryModal: $("#inquiryModal"),
    inquiryClose: $("#inquiryClose"),
    inquiryContent: $("#inquiryContent"),
    inquiryNick: $("#inquiryNick"),
    inquiryError: $("#inquiryError"),
    inquirySubmitBtn: $("#inquirySubmitBtn"),
    inquiryList: $("#inquiryList"),
    inquiryCount: $("#inquiryCount"),
    // drawer
    drawer: $("#cartDrawer"),
    drawerClose: $("#drawerClose"),
    drawerSub: $("#drawerSub"),
    cartItems: $("#cartItems"),
    cartEmpty: $("#cartEmpty"),
    checkoutArea: $("#checkoutArea"),
    emptyGoShop: $("#emptyGoShop"),
    shipOptions: $("#shipOptions"),
    buyerName: $("#buyerName"),
    buyerReceive: $("#buyerReceive"),
    buyerExtra: $("#buyerExtra"),
    sumSubtotal: $("#sumSubtotal"),
    sumRegular: $("#sumRegular"),
    sumRegularRow: $("#sumRegularRow"),
    sumDiscount: $("#sumDiscount"),
    sumDiscountRow: $("#sumDiscountRow"),
    sumDiscountLabel: $("#sumDiscountLabel"),
    sumDiscountPeriod: $("#sumDiscountPeriod"),
    sumShipping: $("#sumShipping"),
    sumShipName: $("#sumShipName"),
    sumTotal: $("#sumTotal"),
    promoBanner: $("#promoBanner"),
    orderSheet: $("#orderSheet"),
    copyOrderBtn: $("#copyOrderBtn"),
    copyFromPreview: $("#copyFromPreview"),
    sendKakaoBtn: $("#sendKakaoBtn"),
    // triggers
    openCartBtn: $("#openCartBtn"),
    fabCart: $("#fabCart"),
    cartBadge: $("#cartBadge"),
    fabCount: $("#fabCount"),
    fabTotal: $("#fabTotal"),
    toast: $("#toast")
  };

  /* ============================================================
     TOAST
     ============================================================ */
  let toastTimer = null;
  function toast(message, duration) {
    el.toast.textContent = message;
    el.toast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("is-show"), duration || 2600);
  }

  /* ============================================================
     PRODUCT GRID + FILTER
     ============================================================ */
  function renderFilter() {
    el.filterBar.innerHTML = CATEGORIES.map((cat) => {
      const count = cat.id === "all"
        ? PRODUCTS.length
        : PRODUCTS.filter((p) => p.category === cat.id).length;
      return (
        '<button class="filter-chip' + (state.filter === cat.id ? " is-active" : "") +
        '" type="button" role="tab" aria-selected="' + (state.filter === cat.id) +
        '" data-filter="' + cat.id + '">' + cat.name +
        '<span class="chip-count">' + count + "</span></button>"
      );
    }).join("");
  }

  function splitName(name) {
    const idx = name.lastIndexOf(" (");
    if (idx > -1 && name.endsWith(")")) {
      return { main: name.slice(0, idx), paren: name.slice(idx + 1) };
    }
    return { main: name, paren: "" };
  }

  function renderGrid() {
    const list = state.filter === "all"
      ? PRODUCTS
      : PRODUCTS.filter((p) => p.category === state.filter);

    const cards = list.map((p) => {
      const nm = splitName(p.name);
      const badgeClass = p.badge === "소량 커스텀" ? " product-badge--custom" : "";
      const badge = p.badge ? '<span class="product-badge' + badgeClass + '">' + p.badge + "</span>" : "";
      const countBadge = p.images.length > 1
        ? '<span class="product-photo-count">사진 ' + p.images.length + "</span>"
        : "";
      const dots = COLORS.map((c) => '<i style="--c:' + c.hex + '"></i>').join("");
      const disc = getDiscount(p);
      const nowPrice = p.price - disc;
      const promoFlag = disc > 0
        ? '<span class="promo-flag">' + promoBadgeText(disc) + "</span>"
        : "";
      const priceHtml = disc > 0
        ? '<div class="price-block">' +
            '<s class="price-was">' + won(p.price) + "</s>" +
            '<strong class="price-now is-sale">' + won(nowPrice) + "</strong>" +
          "</div>"
        : '<div class="price-block"><span class="product-price">' + won(p.price) + "</span></div>";
      const hitLabel = p.name + " 상세 보기, " + won(nowPrice) +
        (disc > 0 ? " (정가 " + won(p.price) + "에서 " + won(disc) + " 할인)" : "");
      return (
        '<article class="product-card' + (disc > 0 ? " is-on-sale" : "") + '">' +
          '<div class="product-thumb">' +
            badge +
            promoFlag +
            '<img src="' + p.images[0].src + '" alt="' + p.images[0].alt + '" loading="lazy" width="900" height="900" />' +
            countBadge +
          "</div>" +
          '<div class="product-info">' +
            '<span class="product-cat">' + p.categoryName + "</span>" +
            '<h3 class="product-name">' + nm.main +
              (nm.paren ? '<span class="paren">' + nm.paren + "</span>" : "") +
            "</h3>" +
            '<div class="product-foot">' +
              priceHtml +
              '<span class="product-colors" aria-label="' + COLORS.length + '색상 선택 가능">' + dots + "</span>" +
            "</div>" +
          "</div>" +
          '<button class="card-hit" type="button" data-open-product="' + p.id +
            '" aria-label="' + hitLabel + '"></button>' +
        "</article>"
      );
    }).join("");

    // 전체 보기에서는 맨 마지막에 "다른 상품 추가 문의" 카드 (판매 상품 아님)
    el.productGrid.innerHTML = cards + (state.filter === "all" ? inquiryCardHTML() : "");
  }

  function inquiryCardHTML() {
    const q = (typeof INQUIRY_CARD !== "undefined") ? INQUIRY_CARD : null;
    if (!q) return "";
    return (
      '<article class="product-card product-card--inquiry">' +
        '<div class="inquiry-thumb" aria-hidden="true">' +
          '<span class="inquiry-plus">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' +
          "</span>" +
          '<span class="inquiry-kicker">CUSTOM ORDER</span>' +
        "</div>" +
        '<div class="product-info">' +
          '<span class="product-cat">' + q.categoryName + "</span>" +
          '<h3 class="product-name">' + q.title + "</h3>" +
          '<div class="product-foot">' +
            '<span class="inquiry-sub">' + q.subtitle +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
            "</span>" +
          "</div>" +
        "</div>" +
        '<button class="card-hit" type="button" data-open-inquiry aria-label="' + q.title + " · " + q.subtitle + ' 문의하기"></button>' +
      "</article>"
    );
  }

  el.filterBar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    state.filter = btn.dataset.filter;
    saveJSON(STORAGE.filter, state.filter);
    renderFilter();
    renderGrid();
  });

  el.productGrid.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-inquiry]")) {
      openInquiryModal();
      return;
    }
    const hit = e.target.closest("[data-open-product]");
    if (!hit) return;
    openProductModal(hit.dataset.openProduct);
  });

  /* ============================================================
     PRODUCT MODAL
     ============================================================ */
  function lockScroll() { document.body.classList.add("modal-open"); }

  function renderModalPrice(p) {
    const disc = getDiscount(p);
    if (disc <= 0) {
      el.modalPrice.innerHTML = '<span class="price-now">' + won(p.price) + "</span>";
      if (el.modalPromoNote) el.modalPromoNote.hidden = true;
      return;
    }
    el.modalPrice.innerHTML =
      '<s class="price-was">' + won(p.price) + "</s>" +
      '<strong class="price-now is-sale">' + won(p.price - disc) + "</strong>" +
      '<span class="promo-pill">' + promoBadgeText(disc) + "</span>";
    if (el.modalPromoNote) {
      el.modalPromoNote.textContent =
        (PROMO.period ? PROMO.period + " " : "") + PROMO.label +
        " · 정가 " + won(p.price) + "에서 " + won(disc) + " 할인";
      el.modalPromoNote.hidden = false;
    }
  }

  function openProductModal(productId) {
    const p = getProduct(productId);
    if (!p) return;
    state.lastFocus = document.activeElement;
    state.modal = {
      productId: productId,
      imageIndex: 0,
      colorId: COLORS[0].id,
      qty: 1,
      memo: ""
    };

    el.modalCat.textContent = p.categoryName.toUpperCase();
    el.modalTitle.textContent = p.name;
    renderModalPrice(p);
    el.modalDesc.textContent = p.description;
    el.modalFeatures.innerHTML = (p.features || []).map((f) =>
      '<li class="' + (f.indexOf("※") === 0 ? "is-warn" : "") + '">' + f + "</li>"
    ).join("");

    // gallery
    el.galleryThumbs.innerHTML = p.images.map((img, i) =>
      '<button class="thumb' + (i === 0 ? " is-active" : "") + '" type="button" role="tab" aria-label="사진 ' +
      (i + 1) + '" aria-selected="' + (i === 0) + '" data-thumb="' + i + '">' +
      '<img src="' + img.src + '" alt="" /></button>'
    ).join("");
    const multi = p.images.length > 1;
    el.galleryPrev.hidden = !multi;
    el.galleryNext.hidden = !multi;
    el.galleryThumbs.hidden = !multi;
    renderGallery();

    // color swatches
    el.colorSwatches.innerHTML = COLORS.map((c, i) =>
      '<button class="swatch" type="button" role="radio" aria-checked="' + (i === 0) +
      '" data-color="' + c.id + '"><i style="--c:' + c.hex + '"></i>' + c.name + "</button>"
    ).join("");
    el.selectedColorName.textContent = COLORS[0].name;

    // qty + memo
    el.qtyInput.value = "1";
    el.memoInput.value = "";
    el.memoInput.placeholder = p.memoPlaceholder || "요청 사항을 입력해 주세요";

    // warning
    if (p.warning) {
      el.modalWarning.textContent = p.warning;
      el.modalWarning.hidden = false;
    } else {
      el.modalWarning.hidden = true;
    }

    updateModalTotal();

    el.modal.hidden = false;
    el.overlay.hidden = false;
    document.body.classList.add("is-modal-open");
    lockScroll();
    requestAnimationFrame(() => el.modalClose.focus());
  }

  function renderGallery() {
    const p = getProduct(state.modal.productId);
    if (!p) return;
    const i = Math.max(0, Math.min(p.images.length - 1, state.modal.imageIndex));
    state.modal.imageIndex = i;
    const img = p.images[i];
    el.galleryMainImg.src = img.src;
    el.galleryMainImg.alt = img.alt;
    el.galleryCount.textContent = (i + 1) + " / " + p.images.length;
    $$(".thumb", el.galleryThumbs).forEach((t, idx) => {
      const active = idx === i;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function stepGallery(dir) {
    const p = getProduct(state.modal.productId);
    if (!p || p.images.length < 2) return;
    state.modal.imageIndex = (state.modal.imageIndex + dir + p.images.length) % p.images.length;
    renderGallery();
  }

  function updateModalTotal() {
    const p = getProduct(state.modal.productId);
    if (!p) return;
    const qty = state.modal.qty;
    const nowTotal = getFinalPrice(p) * qty;
    const wasTotal = p.price * qty;
    el.modalLineTotal.textContent = won(nowTotal);
    if (el.modalLineTotalWas) {
      if (wasTotal > nowTotal) {
        el.modalLineTotalWas.textContent = "정가 " + won(wasTotal);
        el.modalLineTotalWas.hidden = false;
      } else {
        el.modalLineTotalWas.textContent = "";
        el.modalLineTotalWas.hidden = true;
      }
    }
    el.qtyMinus.disabled = qty <= 1;
    el.qtyPlus.disabled = qty >= 99;
  }

  function setModalQty(value) {
    let q = parseInt(value, 10);
    if (isNaN(q)) q = 1;
    q = Math.min(99, Math.max(1, q));
    state.modal.qty = q;
    el.qtyInput.value = String(q);
    updateModalTotal();
  }

  el.galleryPrev.addEventListener("click", () => stepGallery(-1));
  el.galleryNext.addEventListener("click", () => stepGallery(1));
  el.galleryThumbs.addEventListener("click", (e) => {
    const t = e.target.closest("[data-thumb]");
    if (!t) return;
    state.modal.imageIndex = parseInt(t.dataset.thumb, 10) || 0;
    renderGallery();
  });

  // swipe on mobile
  let touchX = null, touchY = null;
  el.galleryStage.addEventListener("touchstart", (e) => {
    const t = e.changedTouches[0];
    touchX = t.clientX; touchY = t.clientY;
  }, { passive: true });
  el.galleryStage.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchX;
    const dy = t.clientY - touchY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      stepGallery(dx < 0 ? 1 : -1);
    }
    touchX = touchY = null;
  }, { passive: true });

  el.colorSwatches.addEventListener("click", (e) => {
    const sw = e.target.closest("[data-color]");
    if (!sw) return;
    state.modal.colorId = sw.dataset.color;
    $$(".swatch", el.colorSwatches).forEach((s) =>
      s.setAttribute("aria-checked", s === sw ? "true" : "false")
    );
    el.selectedColorName.textContent = getColor(state.modal.colorId).name;
  });

  el.qtyMinus.addEventListener("click", () => setModalQty(state.modal.qty - 1));
  el.qtyPlus.addEventListener("click", () => setModalQty(state.modal.qty + 1));
  el.qtyInput.addEventListener("change", () => setModalQty(el.qtyInput.value));
  el.qtyInput.addEventListener("blur", () => setModalQty(el.qtyInput.value));

  el.modalClose.addEventListener("click", closeModal);

  el.addToCartBtn.addEventListener("click", () => {
    const p = getProduct(state.modal.productId);
    if (!p) return;
    const memo = el.memoInput.value.trim();
    const colorId = state.modal.colorId;
    const key = makeKey(p.id, colorId, memo);
    const existing = state.cart.find((it) => it.key === key);
    if (existing) {
      existing.qty = Math.min(99, existing.qty + state.modal.qty);
    } else {
      state.cart.push({ key: key, id: p.id, colorId: colorId, qty: state.modal.qty, memo: memo });
    }
    persistCart();
    closeModal(true);
    renderCart();
    toast(getColor(colorId).name + " " + p.name + " × " + state.modal.qty + "을(를) 장바구니에 담았어요.");
    openDrawer();
  });

  /* ============================================================
     INQUIRY MODAL (다른 상품 추가 문의 / 의견 제안)
     ============================================================ */
  function anyModalOpen() {
    return !el.modal.hidden || (el.inquiryModal && !el.inquiryModal.hidden);
  }

  function openInquiryModal() {
    if (!el.inquiryModal) return;
    state.lastFocus = document.activeElement;
    const q = (typeof INQUIRY_CARD !== "undefined") ? INQUIRY_CARD : null;
    if (q) {
      const desc = $(".inquiry-desc", el.inquiryModal);
      if (desc) desc.textContent = q.description;
      if (el.inquiryContent && q.placeholder) el.inquiryContent.placeholder = q.placeholder;
    }
    el.inquiryError.hidden = true;
    el.inquiryModal.hidden = false;
    el.overlay.hidden = false;
    document.body.classList.add("is-modal-open");
    lockScroll();
    loadInquiries();
    requestAnimationFrame(() => {
      if (el.inquiryContent) el.inquiryContent.focus({ preventScroll: true });
    });
  }

  function closeInquiryModal(skipRestore) {
    if (!el.inquiryModal) return;
    el.inquiryModal.hidden = true;
    if (!anyModalOpen()) {
      document.body.classList.remove("is-modal-open");
      if (!el.drawer.classList.contains("is-open")) {
        el.overlay.hidden = true;
        document.body.classList.remove("modal-open");
      }
    }
    if (!skipRestore && state.lastFocus && typeof state.lastFocus.focus === "function") {
      try { state.lastFocus.focus(); } catch (e) {}
    }
  }

  /* ---------- inquiry store ----------
     INQUIRY_API_URL이 있으면 서버(GET 목록 / POST 등록),
     비어 있으면 같은 브라우저의 localStorage에 저장하는 fallback 어댑터. */
  const INQUIRY_STORAGE_KEY = "wsc.inquiries.v1";
  const inquiryApiUrl = (typeof INQUIRY_API_URL === "string") ? INQUIRY_API_URL.trim() : "";

  function normalizeInquiry(it) {
    if (!it || typeof it !== "object") return null;
    const content = String(it.content || it.text || it.message || "").trim();
    if (!content) return null;
    const createdAt = it.createdAt || it.created_at || it.time || it.date || "";
    return {
      id: String(it.id || it._id || (createdAt + "-" + content.slice(0, 12))),
      content: content,
      nick: String(it.nick || it.nickname || it.name || "").trim() || "익명",
      createdAt: createdAt
    };
  }

  function sortInquiries(list) {
    return list.slice().sort((a, b) => {
      const ta = Date.parse(a.createdAt) || 0;
      const tb = Date.parse(b.createdAt) || 0;
      return tb - ta;
    });
  }

  const InquiryStore = {
    mode: inquiryApiUrl ? "api" : "local",
    async list() {
      if (inquiryApiUrl) {
        const res = await fetch(inquiryApiUrl, {
          method: "GET",
          headers: { "Accept": "application/json" },
          cache: "no-store"
        });
        if (!res.ok) throw new Error("INQUIRY GET " + res.status);
        const data = await res.json();
        const rows = Array.isArray(data) ? data : ((data && (data.items || data.inquiries || data.list)) || []);
        return sortInquiries(rows.map(normalizeInquiry).filter(Boolean));
      }
      return sortInquiries(loadJSON(INQUIRY_STORAGE_KEY, []).map(normalizeInquiry).filter(Boolean));
    },
    async add(input) {
      const content = String(input.content || "").trim();
      const nick = String(input.nick || "").trim() || "익명";
      if (inquiryApiUrl) {
        const res = await fetch(inquiryApiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ content: content, nick: nick })
        });
        if (!res.ok) throw new Error("INQUIRY POST " + res.status);
        let data = null;
        try { data = await res.json(); } catch (e) { data = null; }
        const merged = Object.assign({ content: content, nick: nick, createdAt: new Date().toISOString() }, data || {});
        if (data && !data.content) merged.content = content;
        if (data && !data.nick) merged.nick = nick;
        return normalizeInquiry(merged);
      }
      const entry = {
        id: "local-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
        content: content,
        nick: nick,
        createdAt: new Date().toISOString()
      };
      const list = loadJSON(INQUIRY_STORAGE_KEY, []);
      list.push(entry);
      saveJSON(INQUIRY_STORAGE_KEY, list);
      return normalizeInquiry(entry);
    }
  };

  function formatInquiryTime(iso) {
    const d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return "";
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const hm = pad(d.getHours()) + ":" + pad(d.getMinutes());
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
      return "오늘 " + hm;
    }
    if (d.getFullYear() === now.getFullYear()) {
      return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + hm;
    }
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ". " + hm;
  }

  let inquiryList = [];
  let inquiryLoadFailed = false;

  function renderInquiryList() {
    if (!el.inquiryList) return;
    if (el.inquiryCount) el.inquiryCount.textContent = "(" + inquiryList.length + "건)";
    if (!inquiryList.length) {
      el.inquiryList.innerHTML = inquiryLoadFailed
        ? '<li class="inquiry-empty">의견을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</li>'
        : '<li class="inquiry-empty">아직 남겨진 의견이 없어요. 첫 의견을 남겨 주세요!</li>';
      return;
    }
    el.inquiryList.innerHTML = inquiryList.map((it) =>
      '<li class="inquiry-item">' +
        '<div class="inquiry-item-head">' +
          '<span class="inquiry-item-nick">' + escapeHtml(it.nick) + "</span>" +
          '<span class="inquiry-item-time">' + escapeHtml(formatInquiryTime(it.createdAt)) + "</span>" +
        "</div>" +
        '<p class="inquiry-item-content">' + escapeHtml(it.content) + "</p>" +
      "</li>"
    ).join("");
  }

  async function loadInquiries() {
    inquiryLoadFailed = false;
    try {
      inquiryList = await InquiryStore.list();
    } catch (e) {
      inquiryList = [];
      inquiryLoadFailed = true;
    }
    renderInquiryList();
  }

  function validateInquiry() {
    if (el.inquiryContent && el.inquiryContent.value.trim()) {
      el.inquiryError.hidden = true;
      return true;
    }
    el.inquiryError.hidden = false;
    if (el.inquiryContent) el.inquiryContent.focus();
    toast("원하시는 상품이나 의견을 먼저 입력해 주세요.");
    return false;
  }

  if (el.inquiryContent) {
    el.inquiryContent.addEventListener("input", () => { el.inquiryError.hidden = true; });
  }

  if (el.inquirySubmitBtn) {
    el.inquirySubmitBtn.addEventListener("click", async () => {
      if (!validateInquiry()) return;
      const content = el.inquiryContent.value.trim();
      const nick = el.inquiryNick.value.trim() || "익명";
      el.inquirySubmitBtn.disabled = true;
      try {
        const saved = await InquiryStore.add({ content: content, nick: nick });
        if (saved) {
          inquiryList = sortInquiries([saved].concat(inquiryList.filter((it) => it.id !== saved.id)));
          inquiryLoadFailed = false;
          renderInquiryList();
        } else {
          await loadInquiries();
        }
        el.inquiryContent.value = "";
        el.inquiryNick.value = "";
        el.inquiryError.hidden = true;
        if (el.inquiryList) el.inquiryList.scrollTop = 0;
        toast("의견을 남겨주셨어요! 목록에 등록되었어요.");
      } catch (e) {
        toast("의견 등록에 실패했어요. 잠시 후 다시 시도해 주세요.", 3400);
      } finally {
        el.inquirySubmitBtn.disabled = false;
      }
    });
  }

  if (el.inquiryClose) el.inquiryClose.addEventListener("click", () => closeInquiryModal());

  /* ============================================================
     CART DRAWER
     ============================================================ */
  function persistCart() { saveJSON(STORAGE.cart, state.cart); }

  function cartCount() { return state.cart.reduce((n, it) => n + it.qty, 0); }
  function cartRegular() {
    return state.cart.reduce((sum, it) => {
      const p = getProduct(it.id);
      return sum + (p ? p.price * it.qty : 0);
    }, 0);
  }
  // 상품 합계 = 현재 유효 할인가 기준 (할인 종료 후에는 자동으로 정가)
  function cartSubtotal() {
    return state.cart.reduce((sum, it) => {
      const p = getProduct(it.id);
      return sum + (p ? getFinalPrice(p) * it.qty : 0);
    }, 0);
  }

  function renderShipOptions() {
    el.shipOptions.innerHTML = shippingList.map((s) => {
      const checked = s.id === state.shipping;
      return (
        '<label class="ship-option' + (checked ? " is-selected" : "") + '" data-ship-option="' + s.id + '">' +
          '<input type="radio" name="shipping" value="' + s.id + '"' + (checked ? " checked" : "") + " />" +
          '<span class="ship-text"><span class="ship-name">' + s.name + "</span>" +
          '<span class="ship-note">' + s.note + "</span></span>" +
          '<span class="ship-fee">+' + s.fee.toLocaleString("ko-KR") + "원</span>" +
        "</label>"
      );
    }).join("");
  }

  el.shipOptions.addEventListener("change", (e) => {
    if (!e.target || e.target.name !== "shipping") return;
    state.shipping = e.target.value;
    saveJSON(STORAGE.shipping, state.shipping);
    $$(".ship-option", el.shipOptions).forEach((o) =>
      o.classList.toggle("is-selected", o.dataset.shipOption === state.shipping)
    );
    renderSummary();
    renderOrderSheet();
    if (state.cart.length) el.fabTotal.textContent = won(calcTotals().total);
  });

  function updateFabVisibility() {
    const tucked = cartCount() === 0 && (window.scrollY || window.pageYOffset || 0) < 260;
    el.fabCart.classList.toggle("is-tucked", tucked);
  }

  function renderCart() {
    const count = cartCount();
    el.cartBadge.textContent = String(count);
    el.fabCount.textContent = String(count);
    el.drawerSub.textContent = "담긴 상품 " + count + "개";

    // items
    if (!state.cart.length) {
      el.cartItems.innerHTML = "";
      el.cartEmpty.hidden = false;
      el.checkoutArea.hidden = true;
      el.fabTotal.textContent = "";
    } else {
      el.cartEmpty.hidden = true;
      el.checkoutArea.hidden = false;
      el.cartItems.innerHTML = state.cart.map((it) => {
        const p = getProduct(it.id);
        const c = getColor(it.colorId);
        const img = p.images[0];
        const disc = getDiscount(p);
        const unit = p.price - disc;
        const lineNow = unit * it.qty;
        const lineWas = p.price * it.qty;
        const unitHtml = disc > 0
          ? '<s class="price-was">' + won(p.price) + "</s>" +
            '<strong class="price-now is-sale">' + won(unit) + "</strong>"
          : "<span>" + won(p.price) + "</span>";
        return (
          '<div class="cart-item" data-key="' + escapeAttr(it.key) + '">' +
            '<div class="cart-item-img"><img src="' + img.src + '" alt="' + escapeAttr(img.alt) + '" loading="lazy" /></div>' +
            '<div class="cart-item-main">' +
              '<p class="cart-item-name">' + p.name + "</p>" +
              '<p class="cart-item-meta">' +
                '<span class="c-dot"><i style="--c:' + c.hex + '"></i>' + c.name + "</span>" +
                '<span class="cart-unit">' + unitHtml + "</span>" +
              "</p>" +
              (it.memo ? '<p class="cart-item-memo">요청: ' + escapeHtml(it.memo) + "</p>" : "") +
              '<div class="cart-item-controls">' +
                '<div class="qty-stepper qty-stepper--sm" aria-label="수량 조절">' +
                  '<button type="button" data-cart-step="-1" aria-label="수량 줄이기"' + (it.qty <= 1 ? " disabled" : "") + ">−</button>" +
                  '<input type="number" value="' + it.qty + '" min="1" max="99" inputmode="numeric" data-cart-qty aria-label="' + escapeAttr(p.name) + ' 수량" />' +
                  '<button type="button" data-cart-step="1" aria-label="수량 늘리기"' + (it.qty >= 99 ? " disabled" : "") + ">+</button>" +
                "</div>" +
              "</div>" +
            "</div>" +
            '<div class="cart-item-right">' +
              (disc > 0 ? '<s class="cart-item-was">' + won(lineWas) + "</s>" : "") +
              '<span class="cart-item-price' + (disc > 0 ? " is-sale" : "") + '">' + won(lineNow) + "</span>" +
              '<button class="cart-remove" type="button" data-cart-remove aria-label="' + escapeAttr(p.name) + ' 장바구니에서 삭제">삭제</button>' +
            "</div>" +
          "</div>"
        );
      }).join("");
    }

    // fab total
    if (state.cart.length) {
      el.fabTotal.textContent = won(cartSubtotal() + getShipping(state.shipping).fee);
    } else {
      el.fabTotal.textContent = "";
    }

    // buttons enabled
    const disabled = !state.cart.length;
    el.copyOrderBtn.disabled = disabled;
    el.sendKakaoBtn.disabled = disabled;
    if (el.copyFromPreview) el.copyFromPreview.disabled = disabled;

    renderSummary();
    renderOrderSheet();
    updateFabVisibility();
  }

  window.addEventListener("scroll", updateFabVisibility, { passive: true });
  window.addEventListener("resize", updateFabVisibility);

  el.cartItems.addEventListener("click", (e) => {
    const key = e.target.closest("[data-key]") ? e.target.closest("[data-key]").dataset.key : null;
    if (!key) return;
    const item = state.cart.find((it) => it.key === key);
    if (!item) return;

    const stepBtn = e.target.closest("[data-cart-step]");
    if (stepBtn) {
      const next = item.qty + parseInt(stepBtn.dataset.cartStep, 10);
      item.qty = Math.min(99, Math.max(1, next));
      persistCart(); renderCart();
      return;
    }
    if (e.target.closest("[data-cart-remove]")) {
      state.cart = state.cart.filter((it) => it.key !== key);
      persistCart(); renderCart();
      toast("상품을 장바구니에서 삭제했어요.");
    }
  });

  el.cartItems.addEventListener("change", (e) => {
    const input = e.target.closest("[data-cart-qty]");
    if (!input) return;
    const key = input.closest("[data-key]").dataset.key;
    const item = state.cart.find((it) => it.key === key);
    if (!item) return;
    let q = parseInt(input.value, 10);
    if (isNaN(q)) q = 1;
    item.qty = Math.min(99, Math.max(1, q));
    persistCart(); renderCart();
  });

  /* ---------- summary + order sheet ---------- */
  function calcTotals() {
    const regular = cartRegular();
    const subtotal = cartSubtotal();
    const discount = regular - subtotal;
    const shipping = getShipping(state.shipping);
    const fee = state.cart.length ? shipping.fee : 0;
    return { regular: regular, discount: discount, subtotal: subtotal, fee: fee, total: subtotal + fee, shipping: shipping };
  }

  function renderSummary() {
    const t = calcTotals();
    const onSale = t.discount > 0;
    if (el.sumRegularRow) el.sumRegularRow.hidden = !onSale;
    if (el.sumDiscountRow) el.sumDiscountRow.hidden = !onSale;
    if (onSale) {
      if (el.sumRegular) el.sumRegular.textContent = won(t.regular);
      if (el.sumDiscount) el.sumDiscount.textContent = "-" + won(t.discount);
      if (el.sumDiscountLabel) el.sumDiscountLabel.textContent = (PROMO.cartLabel || "할인");
      if (el.sumDiscountPeriod) el.sumDiscountPeriod.textContent = PROMO.period ? "(" + PROMO.period + ")" : "";
    }
    el.sumSubtotal.textContent = won(t.subtotal);
    el.sumShipping.textContent = "+" + won(t.fee);
    el.sumShipName.textContent = state.cart.length ? "(" + t.shipping.name + ")" : "";
    el.sumTotal.textContent = won(t.total);
  }

  function buildOrderSheet() {
    const t = calcTotals();
    const onSale = t.discount > 0;
    const lines = [];
    lines.push("[ WSC · CUSTOM STUDIO 주문서 ]");
    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━");
    if (onSale) lines.push((PROMO.orderTag || "[할인 적용]") + " " + PROMO.label + " " + (PROMO.period || ""));
    lines.push("■ 주문 상품 (" + state.cart.length + "종 " + cartCount() + "개)");
    state.cart.forEach((it, idx) => {
      const p = getProduct(it.id);
      const c = getColor(it.colorId);
      const disc = getDiscount(p);
      const unit = p.price - disc;
      let line = (idx + 1) + ". " + p.name + " / " + c.name + " / " + it.qty + "개 · " + won(unit * it.qty);
      if (disc > 0) {
        line += " (" + (PROMO.cartLabel || "할인") + " -" + won(disc * it.qty) + ", 정가 " + won(p.price * it.qty) + ")";
      }
      lines.push(line);
      if (it.memo) lines.push("   요청: " + it.memo.replace(/\s*\n\s*/g, " / "));
    });
    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━");
    if (onSale) {
      lines.push("· 상품 정가 합계: " + won(t.regular));
      lines.push("· " + (PROMO.cartLabel || "할인") + ": -" + won(t.discount));
    }
    lines.push("· 상품 합계: " + won(t.subtotal));
    lines.push("· 배송 방법: " + t.shipping.name + " (+" + won(t.fee) + ")");
    lines.push("· 최종 결제 예정 금액: " + won(t.total));
    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━");
    lines.push("· 주문자: " + (state.buyer.name.trim() || "(미입력)"));
    lines.push("· 수령 정보: " + (state.buyer.receive.trim() || "(미입력)"));
    lines.push("· 추가 요청사항: " + (state.buyer.extra.trim() || "없음"));
    return lines.join("\n");
  }

  function renderOrderSheet() {
    el.orderSheet.textContent = state.cart.length ? buildOrderSheet() : "장바구니에 상품을 담으면 주문서가 자동으로 만들어져요.";
  }

  /* ---------- buyer inputs ---------- */
  function bindBuyerInput(input, field) {
    if (!input) return;
    input.value = state.buyer[field] || "";
    input.addEventListener("input", () => {
      state.buyer[field] = input.value;
      saveJSON(STORAGE.buyer, state.buyer);
      renderOrderSheet();
    });
  }
  bindBuyerInput(el.buyerName, "name");
  bindBuyerInput(el.buyerReceive, "receive");
  bindBuyerInput(el.buyerExtra, "extra");

  /* ---------- clipboard ---------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fall through to legacy */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  async function handleCopyOrder() {
    if (!state.cart.length) { toast("장바구니에 상품을 먼저 담아주세요."); return; }
    const ok = await copyText(buildOrderSheet());
    toast(ok
      ? "주문서가 복사되었어요! 오픈카톡에 붙여넣어 보내주세요."
      : "복사에 실패했어요. 주문서 미리보기를 길게 눌러 직접 복사해 주세요.");
  }
  el.copyOrderBtn.addEventListener("click", handleCopyOrder);
  if (el.copyFromPreview) el.copyFromPreview.addEventListener("click", handleCopyOrder);

  el.sendKakaoBtn.addEventListener("click", async () => {
    if (!state.cart.length) { toast("장바구니에 상품을 먼저 담아주세요."); return; }
    const url = (typeof OPEN_KAKAO_URL === "string") ? OPEN_KAKAO_URL.trim() : "";
    await copyText(buildOrderSheet());
    if (!url) {
      toast("주문서가 복사되었어요! 곧 오픈카톡 링크가 연결될 예정입니다.", 3400);
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
    toast("주문서가 복사되었어요! 오픈카톡 대화방에 붙여넣어 보내주세요.", 3400);
  });

  /* ============================================================
     OPEN / CLOSE
     ============================================================ */
  function openDrawer() {
    state.lastFocus = document.activeElement;
    el.drawer.classList.add("is-open");
    el.drawer.setAttribute("aria-hidden", "false");
    el.overlay.hidden = false;
    document.body.classList.add("is-drawer-open");
    lockScroll();
    renderCart();
    requestAnimationFrame(() => el.drawerClose.focus());
  }

  function closeDrawer(restoreFocus) {
    el.drawer.classList.remove("is-open");
    el.drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-drawer-open");
    if (el.modal.hidden) {
      el.overlay.hidden = true;
      document.body.classList.remove("modal-open");
    }
    if (restoreFocus && state.lastFocus && typeof state.lastFocus.focus === "function") {
      try { state.lastFocus.focus(); } catch (e) {}
    }
  }

  function closeModal(skipRestore) {
    el.modal.hidden = true;
    if (!anyModalOpen()) document.body.classList.remove("is-modal-open");
    if (!el.drawer.classList.contains("is-open")) {
      el.overlay.hidden = true;
      document.body.classList.remove("modal-open");
    }
    if (!skipRestore && state.lastFocus && typeof state.lastFocus.focus === "function") {
      try { state.lastFocus.focus(); } catch (e) {}
    }
  }

  function closeAll() {
    closeModal(true);
    closeInquiryModal(true);
    closeDrawer();
  }

  el.openCartBtn.addEventListener("click", openDrawer);
  el.fabCart.addEventListener("click", openDrawer);
  el.drawerClose.addEventListener("click", () => closeDrawer(true));
  el.overlay.addEventListener("click", closeAll);

  el.emptyGoShop.addEventListener("click", () => {
    closeDrawer(true);
    const target = document.getElementById("products");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (el.drawer.classList.contains("is-open")) { closeDrawer(true); return; }
      if (el.inquiryModal && !el.inquiryModal.hidden) { closeInquiryModal(); return; }
      if (!el.modal.hidden) { closeModal(); return; }
    }
    if (!el.modal.hidden && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      if (el.inquiryModal && !el.inquiryModal.hidden) return;
      if (document.activeElement && document.activeElement.tagName === "TEXTAREA") return;
      stepGallery(e.key === "ArrowLeft" ? -1 : 1);
      e.preventDefault();
    }
  });

  /* ---------- small utils ---------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function escapeAttr(str) { return escapeHtml(str); }

  /* ============================================================
     PROMO BANNER (기간 한정 할인 · 종료 시 자동 숨김)
     ============================================================ */
  function renderPromoBanner() {
    if (!el.promoBanner) return;
    const on = promoActive();
    el.promoBanner.hidden = !on;
    document.body.classList.toggle("has-promo", on);
    if (!on) { el.promoBanner.innerHTML = ""; return; }
    el.promoBanner.innerHTML =
      '<div class="promo-banner-inner">' +
        '<span class="promo-banner-main">' + PROMO.label + (PROMO.period ? " (" + PROMO.period + ")" : "") + "</span>" +
        '<span class="promo-banner-sep" aria-hidden="true">·</span>' +
        '<span class="promo-banner-detail">' + PROMO.detail + "</span>" +
      "</div>";
  }

  // 페이지를 열어 둔 채 할인 종료 시각을 지나도 자동으로 정가로 돌아가게
  let promoState = promoActive();
  function refreshPromoState() {
    const now = promoActive();
    if (now === promoState) return;
    promoState = now;
    renderPromoBanner();
    renderGrid();
    if (!el.modal.hidden) {
      const p = getProduct(state.modal.productId);
      if (p) { renderModalPrice(p); updateModalTotal(); }
    }
    renderCart();
  }
  setInterval(refreshPromoState, 30000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshPromoState();
  });

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    renderPromoBanner();
    renderFilter();
    renderGrid();
    renderShipOptions();
    renderCart();
  }

  init();

  // expose for quick checks
  window.__wsc = {
    state: state,
    calcTotals: calcTotals,
    buildOrderSheet: buildOrderSheet,
    InquiryStore: InquiryStore,
    loadInquiries: loadInquiries,
    promoActive: promoActive,
    getDiscount: getDiscount,
    getFinalPrice: getFinalPrice,
    refreshPromoState: refreshPromoState
  };
})();
