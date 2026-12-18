document.addEventListener('DOMContentLoaded', () => {
  const CART_STORAGE_KEY = 'fyn_roasters_cart_v1';

  /* 1. Mobile Navigation */
  const menuToggleBtn = document.getElementById('menu-toggle-btn');
  const siteNav = document.getElementById('site-nav');

  if (menuToggleBtn && siteNav) {
    menuToggleBtn.addEventListener('click', () => {
      const isOpen = siteNav.classList.toggle('is-open');
      menuToggleBtn.setAttribute('aria-expanded', String(isOpen));
    });

    siteNav.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        siteNav.classList.remove('is-open');
        menuToggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* 2. Shopping Cart Drawer (Persisted in localStorage) */
  let cart = loadCart();
  const cartToggleBtn = document.getElementById('cart-toggle-btn');
  const cartCloseBtn = document.getElementById('cart-close-btn');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartOverlay = document.getElementById('cart-overlay');
  const cartCountEl = document.getElementById('cart-count');
  const cartItemsEl = document.getElementById('cart-items-container');
  const cartTotalEl = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('checkout-btn');
  const cartFeedbackEl = document.getElementById('cart-feedback');

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* ignore storage errors */
    }
  }

  function openCart() {
    if (!cartDrawer || !cartOverlay) return;
    cartOverlay.hidden = false;
    cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    if (cartToggleBtn) cartToggleBtn.setAttribute('aria-expanded', 'true');
    cartDrawer.focus();
  }

  function closeCart() {
    if (!cartDrawer || !cartOverlay) return;
    cartDrawer.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartOverlay.hidden = true;
    if (cartToggleBtn) {
      cartToggleBtn.setAttribute('aria-expanded', 'false');
      cartToggleBtn.focus();
    }
  }

  function renderCart() {
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalDkk = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    if (cartCountEl) cartCountEl.textContent = String(totalQty);
    if (cartTotalEl) cartTotalEl.textContent = `${totalDkk} DKK`;

    if (!cartItemsEl) return;
    if (cart.length === 0) {
      cartItemsEl.innerHTML = '<p class="cart-empty">Your coffee bag is empty. Add a roast from our Odense catalog.</p>';
      return;
    }

    cartItemsEl.innerHTML = cart.map((item) => `
      <div class="cart-item" data-id="${escapeHtml(item.id)}">
        <div>
          <div class="cart-item-title">${escapeHtml(item.name)}</div>
          <div class="cart-item-meta">${escapeHtml(item.roast)} Roast · 250g · ${item.price} DKK</div>
          <div class="cart-qty-controls">
            <button type="button" class="qty-btn" data-action="dec" aria-label="Decrease quantity of ${escapeHtml(item.name)}">-</button>
            <span>${item.qty}</span>
            <button type="button" class="qty-btn" data-action="inc" aria-label="Increase quantity of ${escapeHtml(item.name)}">+</button>
            <button type="button" class="remove-btn" data-action="remove">Remove</button>
          </div>
        </div>
        <div class="cart-item-price">${item.price * item.qty} DKK</div>
      </div>
    `).join('');
  }

  function addToCart(product) {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ ...product, qty: 1 });
    }
    saveCart();
    renderCart();
    if (cartFeedbackEl) {
      cartFeedbackEl.textContent = '';
      cartFeedbackEl.className = 'form-feedback';
    }
    openCart();
  }

  document.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      addToCart({
        id: btn.dataset.id,
        name: btn.dataset.name,
        price: Number(btn.dataset.price),
        roast: btn.dataset.roast || 'Specialty'
      });
    });
  });

  if (cartItemsEl) {
    cartItemsEl.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const action = target.dataset.action;
      if (!action) return;

      const row = target.closest('.cart-item');
      const id = row ? row.dataset.id : null;
      if (!id) return;

      const itemIndex = cart.findIndex((item) => item.id === id);
      if (itemIndex === -1) return;

      if (action === 'inc') {cart[itemIndex].qty += 1;}
      else if (action === 'dec') {cart[itemIndex].qty -= 1; if (cart[itemIndex].qty <= 0) cart.splice(itemIndex, 1);}
      else if (action === 'remove') {cart.splice(itemIndex, 1);}

      saveCart();
      renderCart();
    });
  }

  if (cartToggleBtn) cartToggleBtn.addEventListener('click', openCart);
  if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
  if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (!cartFeedbackEl) return;
      if (cart.length === 0) {
        cartFeedbackEl.textContent = 'Add at least one coffee bag before placing an order.';
        cartFeedbackEl.className = 'form-feedback is-error';
        return;
      }
      const totalDkk = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      cart = [];
      saveCart();
      renderCart();
      cartFeedbackEl.textContent = `Tak! Demo order confirmed (${totalDkk} DKK). Roasted fresh in Odense.`;
      cartFeedbackEl.className = 'form-feedback is-success';
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && cartDrawer && cartDrawer.classList.contains('is-open')) {
      closeCart();
    }
  });

  renderCart();

  /* 3. Shop Filter & Live Price Sort */
  const shopGrid = document.getElementById('shop-grid');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const sortSelect = document.getElementById('sort-select');
  const catalogStatus = document.getElementById('catalog-status');

  if (shopGrid) {
    let activeFilter = 'all';
    const cards = Array.from(shopGrid.querySelectorAll('.product-card'));

    function updateCatalog() {
      const sortVal = sortSelect ? sortSelect.value : 'featured';

      const sortedCards = [...cards].sort((a, b) => {
        const priceA = Number(a.dataset.price);
        const priceB = Number(b.dataset.price);
        if (sortVal === 'price-asc') return priceA - priceB;
        if (sortVal === 'price-desc') return priceB - priceA;
        return Number(a.dataset.order) - Number(b.dataset.order);
      });

      let visibleCount = 0;
      sortedCards.forEach((card) => {
        const matches = activeFilter === 'all' || card.dataset.roast === activeFilter;
        card.hidden = !matches;
        if (matches) visibleCount += 1;
        shopGrid.appendChild(card);
      });

      if (catalogStatus) {
        catalogStatus.textContent = `Showing ${visibleCount} of ${cards.length} coffees`;
      }
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter || 'all';
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        updateCatalog();
      });
    });

    if (sortSelect) {
      sortSelect.addEventListener('change', updateCatalog);
    }
  }

  /* 4. Brewing Guide Tabs & Live Ratio Calculator */
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  const presetBtns = document.querySelectorAll('.preset-btn');
  const ratioInput = document.getElementById('calc-ratio');
  const coffeeInput = document.getElementById('calc-coffee');
  const waterInput = document.getElementById('calc-water');
  const recipeLabel = document.getElementById('calc-recipe-label');
  const bloomLabel = document.getElementById('calc-bloom');
  const tipLabel = document.getElementById('calc-tip');

  function updateSummary(coffeeVal, waterVal, ratioVal) {
    if (recipeLabel) recipeLabel.textContent = `1 : ${ratioVal}`;
    if (bloomLabel) {
      const bloom = ratioVal <= 4 ? 'Pre-infusion (3–5 sec)' : `${Math.round(coffeeVal * 2.5)} ml`;
      bloomLabel.textContent = bloom;
    }
    if (tipLabel) {
      if (ratioVal <= 4) {
        tipLabel.textContent = `${coffeeVal} g espresso dose yields ${waterVal} g (approx. ${Math.max(1, Math.round(waterVal / 36))} double shot).`;
      } else {
        const cups = Math.max(1, Math.round(waterVal / 250));
        tipLabel.textContent = `${coffeeVal} g coffee to ${waterVal} ml water brews roughly ${cups} ${cups === 1 ? 'mug' : 'mugs'}.`;
      }
    }
  }

  function recalcFromCoffee() {
    if (!coffeeInput || !waterInput || !ratioInput) return;
    const coffee = Math.max(0, parseFloat(coffeeInput.value) || 0);
    const ratio = Math.max(1, parseFloat(ratioInput.value) || 16);
    const water = Math.round(coffee * ratio);
    waterInput.value = String(water);
    updateSummary(coffee, water, ratio);
  }

  function recalcFromWater() {
    if (!coffeeInput || !waterInput || !ratioInput) return;
    const water = Math.max(0, parseFloat(waterInput.value) || 0);
    const ratio = Math.max(1, parseFloat(ratioInput.value) || 16);
    const coffee = Math.round((water / ratio) * 10) / 10;
    coffeeInput.value = String(coffee);
    updateSummary(coffee, water, ratio);
  }

  function setRatioPreset(ratioVal) {
    if (!ratioInput) return;
    ratioInput.value = String(ratioVal);
    presetBtns.forEach((p) => p.classList.toggle('is-active', Number(p.dataset.ratio) === Number(ratioVal)));
    recalcFromCoffee();
  }

  if (tabBtns.length > 0) {
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('aria-controls');
        tabBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        tabPanels.forEach((panel) => {
          panel.hidden = panel.id !== targetId;
        });
        if (btn.dataset.ratio) setRatioPreset(btn.dataset.ratio);
      });
    });
  }

  if (presetBtns.length > 0) {
    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {setRatioPreset(btn.dataset.ratio);});
    });
  }

  if (coffeeInput && waterInput && ratioInput) {
    coffeeInput.addEventListener('input', recalcFromCoffee);
    waterInput.addEventListener('input', recalcFromWater);
    ratioInput.addEventListener('input', () => {
      presetBtns.forEach((p) => p.classList.toggle('is-active', Number(p.dataset.ratio) === Number(ratioInput.value)));
      recalcFromCoffee();
    });
    recalcFromCoffee();
  }

  /* 5. Newsletter Form */
  const newsletterForm = document.getElementById('newsletter-form');
  const newsletterEmail = document.getElementById('newsletter-email');
  const newsletterFeedback = document.getElementById('newsletter-feedback');

  if (newsletterForm && newsletterEmail && newsletterFeedback) {
    newsletterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const emailVal = newsletterEmail.value.trim();
      if (!isValidEmail(emailVal)) {
        newsletterFeedback.textContent = 'Please enter a valid email address.';
        newsletterFeedback.className = 'form-feedback is-error';
        newsletterEmail.focus();
        return;
      }
      newsletterFeedback.textContent = `Velkommen! ${emailVal} is subscribed to our Odense roastery dispatch.`;
      newsletterFeedback.className = 'form-feedback is-success';
      newsletterForm.reset();
    });
  }

  /* 6. Visit & Wholesale Form Validation */
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    const nameEl = document.getElementById('contact-name');
    const emailEl = document.getElementById('contact-email');
    const typeEl = document.getElementById('contact-type');
    const messageEl = document.getElementById('contact-message');
    const errName = document.getElementById('error-name');
    const errEmail = document.getElementById('error-email');
    const errMessage = document.getElementById('error-message');
    const confirmation = document.getElementById('contact-confirmation');

    function clearFieldError(input, errEl) {
      if (input) input.classList.remove('is-invalid');
      if (errEl) errEl.textContent = '';
    }

    [ [nameEl, errName], [emailEl, errEmail], [messageEl, errMessage] ].forEach(([input, errEl]) => {
      if (input) input.addEventListener('input', () => clearFieldError(input, errEl));
    });

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      let isValid = true;
      if (confirmation) confirmation.hidden = true;

      const nameVal = nameEl ? nameEl.value.trim() : '';
      const emailVal = emailEl ? emailEl.value.trim() : '';
      const msgVal = messageEl ? messageEl.value.trim() : '';

      if (nameVal.length < 2) {
        if (nameEl) nameEl.classList.add('is-invalid');
        if (errName) errName.textContent = 'Please enter your full name.';
        isValid = false;
      }

      if (!isValidEmail(emailVal)) {
        if (emailEl) emailEl.classList.add('is-invalid');
        if (errEmail) errEmail.textContent = 'Please enter a valid email address.';
        isValid = false;
      }

      if (msgVal.length < 10) {
        if (messageEl) messageEl.classList.add('is-invalid');
        if (errMessage) errMessage.textContent = 'Please include a short message (at least 10 characters).';
        isValid = false;
      }

      if (!isValid) return;

      const inquiryText = typeEl ? typeEl.options[typeEl.selectedIndex].text : 'Inquiry';
      if (confirmation) {
        confirmation.innerHTML = `<strong>Tak, ${escapeHtml(nameVal)}!</strong> Your <em>${escapeHtml(inquiryText)}</em> has been received. Our Odense roastery team will reply to <strong>${escapeHtml(emailVal)}</strong> within one business day.`;
        confirmation.hidden = false;
      }
      contactForm.reset();
    });
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
});
