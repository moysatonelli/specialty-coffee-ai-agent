/**
 * Utilitários e componentes compartilhados (Navbar, Footer, Sacola Lateral e Toast)
 * usados por todas as páginas da loja Aroma & Fogo.
 */
(() => {
    const CART_STORAGE_KEY = 'aroma_fogo_cart_v1';
    const COUPON_STORAGE_KEY = 'aroma_fogo_coupon_v1';
    let toastTimer = null;

    const STORE_PICKUP_INFO = {
        storeName: 'AROMA & FOGO - Porto Alegre',
        storeAddress: 'Avenida teste 170, Bairro Exemplo, Porto Alegre - RS',
        hours: 'Segunda a Sexta, 9h às 18h',
        estimatedBusinessDaysMin: 1,
        estimatedBusinessDaysMax: 2
    };

    const REGION_SHIPPING = {
        sul: { states: ['RS', 'SC', 'PR'], min: 5, max: 7, pacCents: 1890, sedexCents: 3290, freeEligible: true },
        sudeste: { states: ['SP', 'RJ', 'MG', 'ES'], min: 7, max: 10, pacCents: 2490, sedexCents: 4190, freeEligible: true },
        centro_oeste: { states: ['DF', 'GO', 'MT', 'MS'], min: 10, max: 14, pacCents: 3190, sedexCents: 5290, freeEligible: false },
        nordeste: { states: ['BA', 'PE', 'CE', 'RN', 'PB', 'AL', 'SE', 'MA', 'PI'], min: 12, max: 18, pacCents: 3690, sedexCents: 6190, freeEligible: false },
        norte: { states: ['AM', 'PA', 'RO', 'RR', 'AC', 'AP', 'TO'], min: 15, max: 25, pacCents: 4290, sedexCents: 7290, freeEligible: false }
    };

    const calculateShippingByState = (uf, subtotalCents, totalWeightGrams) => {
        const state = String(uf || '').trim().toUpperCase();
        const region = Object.values(REGION_SHIPPING).find((r) => r.states.includes(state)) || REGION_SHIPPING.sudeste;
        const isFreePac = region.freeEligible && subtotalCents >= 29900 && totalWeightGrams <= 5000;

        return [
            {
                id: 'pac',
                carrier: 'Correios PAC',
                estimatedBusinessDaysMin: region.min,
                estimatedBusinessDaysMax: region.max,
                costCents: isFreePac ? 0 : region.pacCents,
                isFreeShipping: isFreePac
            },
            {
                id: 'sedex',
                carrier: 'Correios SEDEX',
                estimatedBusinessDaysMin: Math.max(2, region.min - 3),
                estimatedBusinessDaysMax: Math.max(4, region.max - 3),
                costCents: region.sedexCents,
                isFreeShipping: false
            }
        ];
    };

    const loadAppliedCoupon = () => {
        try {
            const raw = localStorage.getItem(COUPON_STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (_err) {
            return null;
        }
    };

    const saveAppliedCoupon = (coupon) => {
        if (!coupon) localStorage.removeItem(COUPON_STORAGE_KEY);
        else localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(coupon));
    };

    const calculateDiscountCents = (coupon, subtotalCents) => {
        if (!coupon || !coupon.isActive) return 0;
        if (coupon.minOrderCents && subtotalCents < coupon.minOrderCents) return 0;
        if (coupon.discountType === 'percentage') {
            return Math.round((subtotalCents * Number(coupon.discountValue || 0)) / 100);
        }
        if (coupon.discountType === 'fixed_cents') {
            return Math.min(subtotalCents, Number(coupon.discountValue || 0));
        }
        return 0;
    };

    const clearCart = () => {
        saveCart([]);
        saveAppliedCoupon(null);
        renderCart();
    };

    const updateCartItemQty = (index, delta) => {
        const cart = loadCart();
        if (!cart[index]) return;
        const next = cart[index].quantity + delta;
        if (next <= 0) cart.splice(index, 1);
        else cart[index].quantity = next;
        saveCart(cart);
        renderCart();
    };

    const removeCartItem = (index) => {
        const cart = loadCart();
        cart.splice(index, 1);
        saveCart(cart);
        renderCart();
    };

    const isSubpage = () => window.location.pathname.replace(/\\/g, '/').includes('/pages/');
    const basePath = () => (isSubpage() ? '..' : '.');

    const resolveAssetUrl = (url) => {
        if (!url) return '';
        if (/^https?:\/\//i.test(url)) return url;
        const clean = url.replace(/^\/+/, '');
        return `${basePath()}/${clean}`;
    };

    const resolvePageUrl = (page) => {
        if (page === 'index.html') return `${basePath()}/index.html`;
        return isSubpage() ? page : `pages/${page}`;
    };

    const formatCents = (cents) =>
        (Number(cents || 0) / 100).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });

    const escapeHtml = (str) =>
        String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const GRIND_LABELS = {
        beans: 'Em Grãos',
        filter: 'Moído (Coado)',
        espresso: 'Moído (Espresso)',
        french_press: 'Moído (Prensa Francesa)'
    };

    const grindLabel = (type) => GRIND_LABELS[type] || 'Padrão';

    const loadCart = () => {
        try {
            const raw = localStorage.getItem(CART_STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (_err) {
            return [];
        }
    };

    const saveCart = (items) => {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    };

    const showToast = (message) => {
        const toastEl = document.getElementById('toast');
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
    };

    const renderCart = () => {
        const cart = loadCart();
        const cartItemsEl = document.getElementById('cart-items');
        const cartCountEl = document.getElementById('cart-count');
        const cartTotalEl = document.getElementById('cart-total');

        const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
        const totalCents = cart.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);

        if (cartCountEl) cartCountEl.textContent = String(totalQty);
        if (cartTotalEl) cartTotalEl.textContent = formatCents(totalCents);

        if (!cartItemsEl) return;

        if (cart.length === 0) {
            cartItemsEl.innerHTML = '<p class="cart-empty">Sua sacola está vazia.</p>';
            return;
        }

        cartItemsEl.innerHTML = cart
            .map(
                (item, index) => `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <strong>${escapeHtml(item.productName)}</strong>
                        <span>${escapeHtml(item.variantLabel)} • ${item.quantity}x ${formatCents(item.priceCents)}</span>
                    </div>
                    <button class="cart-remove" type="button" data-index="${index}">Remover</button>
                </div>`
            )
            .join('');
    };

    const addToCart = ({ productId, variantId, sku, productName, variantLabel, priceCents, quantity = 1 }) => {
        const cart = loadCart();
        const existing = cart.find(
            (item) => item.productId === productId && item.variantId === variantId
        );

        if (existing) {
            existing.quantity += quantity;
        } else {
            cart.push({
                productId,
                variantId,
                sku,
                productName,
                variantLabel,
                priceCents,
                quantity
            });
        }

        saveCart(cart);
        renderCart();
        showToast(`${productName} (${variantLabel}) adicionado à sacola.`);
    };

    const renderSharedLayout = (activeNav = '') => {
        const headerSlot = document.getElementById('shared-navbar');
        const footerSlot = document.getElementById('shared-footer');
        const drawerSlot = document.getElementById('shared-cart-drawer');

        if (headerSlot) {
            const user = window.AromaAPI?.getCurrentUser ? window.AromaAPI.getCurrentUser() : null;
            const firstName = user?.name ? user.name.split(' ')[0] : null;
            const authLinkHtml = user
                ? `<a href="${resolvePageUrl('minha-conta.html')}" class="nav-icon-link">Olá, ${escapeHtml(firstName)}</a>`
                : `<a href="${resolvePageUrl('login.html')}" class="nav-icon-link">Entrar</a>`;

            headerSlot.innerHTML = `
                <nav class="navbar" id="navbar">
                    <div class="nav-container">
                        <a href="${resolvePageUrl('index.html')}" class="brand">Aroma <span>&amp;</span> Fogo</a>
                        <ul class="nav-links">
                            <li><a href="${resolvePageUrl('index.html')}" class="${activeNav === 'home' ? 'active' : ''}">Início</a></li>
                            <li><a href="${resolvePageUrl('catalogo.html')}" class="${activeNav === 'catalogo' ? 'active' : ''}">Catálogo</a></li>
                            <li><a href="${resolvePageUrl('b2b-portal.html')}" class="${activeNav === 'b2b' ? 'active' : ''}">Portal B2B</a></li>
                            <li><a href="${resolvePageUrl('cursos.html')}" class="${activeNav === 'cursos' ? 'active' : ''}">Cursos</a></li>
                            <li><a href="${resolvePageUrl('visita-torrefacao.html')}" class="${activeNav === 'visita' ? 'active' : ''}">Visita</a></li>
                            <li><a href="${resolvePageUrl('faq-contato.html')}" class="${activeNav === 'faq' ? 'active' : ''}">FAQ</a></li>
                        </ul>
                        <div class="nav-actions">
                            ${authLinkHtml}
                            <button class="cart-trigger" id="cart-trigger" type="button" aria-label="Abrir sacola">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                                    <line x1="3" y1="6" x2="21" y2="6"></line>
                                    <path d="M16 10a4 4 0 0 1-8 0"></path>
                                </svg>
                                <span class="cart-count" id="cart-count">0</span>
                            </button>
                        </div>
                    </div>
                </nav>
            `;
        }

        if (footerSlot) {
            footerSlot.innerHTML = `
                <footer class="footer">
                    <div class="container footer-inner">
                        <div>
                            <a href="${resolvePageUrl('index.html')}" class="brand">Aroma <span>&amp;</span> Fogo</a>
                            <p class="footer-note">Loja Física: Avenida teste 170, Bairro Exemplo, Porto Alegre - RS • Seg a Sex, 9h às 18h</p>
                        </div>
                        <div class="footer-links">
                            <a href="${resolvePageUrl('catalogo.html')}">Catálogo</a>
                            <a href="${resolvePageUrl('meus-pedidos.html')}">Meus Pedidos</a>
                            <a href="${resolvePageUrl('trocas-devolucoes.html')}">Trocas e Devoluções</a>
                            <a href="${resolvePageUrl('b2b-portal.html')}">Portal B2B</a>
                            <a href="${resolvePageUrl('cursos.html')}">Cursos</a>
                            <a href="${resolvePageUrl('visita-torrefacao.html')}">Visita à Torrefação</a>
                            <a href="${resolvePageUrl('faq-contato.html')}">FAQ &amp; Contato</a>
                        </div>
                        <p class="copyright">&copy; 2026 Aroma &amp; Fogo — Torrefação Artesanal</p>
                    </div>
                </footer>
            `;
        }

        if (drawerSlot) {
            drawerSlot.innerHTML = `
                <div class="cart-overlay" id="cart-overlay" hidden></div>
                <aside class="cart-drawer" id="cart-drawer" aria-hidden="true" aria-label="Sacola de compras">
                    <div class="cart-header">
                        <h3>Sua Sacola</h3>
                        <button class="cart-close" id="cart-close" type="button" aria-label="Fechar sacola">&times;</button>
                    </div>
                    <div class="cart-items" id="cart-items"></div>
                    <div class="cart-footer">
                        <div class="cart-total">
                            <span>Subtotal</span>
                            <strong id="cart-total">R$ 0,00</strong>
                        </div>
                        <div class="drawer-actions">
                            <button class="btn btn-gold btn-full" id="checkout-btn" type="button">Finalizar Compra</button>
                            <a class="btn btn-outline btn-full" href="${resolvePageUrl('carrinho.html')}">Ver Carrinho Completo</a>
                        </div>
                    </div>
                </aside>
                <div class="toast" id="toast" role="status" aria-live="polite"></div>

                <!-- Widget Flutuante do Agente de IA (RAG) -->
                <button class="rag-fab" id="rag-fab" type="button" aria-label="Abrir assistente de IA">
                    ☕ Assistente IA
                </button>
                <section class="rag-panel" id="rag-panel" hidden aria-label="Chat com Assistente Aroma & Fogo">
                    <div class="rag-panel-header">
                        <div>
                            <strong>Barista IA • Aroma &amp; Fogo</strong>
                            <small>Baseado na FAQ oficial (RAG)</small>
                        </div>
                        <button class="cart-close" id="rag-close" type="button" aria-label="Fechar chat">&times;</button>
                    </div>
                    <div class="rag-messages" id="rag-messages">
                        <div class="rag-msg rag-msg--bot">
                            Olá! Sou o assistente da Aroma &amp; Fogo. Pergunte sobre pedidos, frete grátis, retirada em Porto Alegre, pagamentos, trocas, cafés ou Portal B2B.
                        </div>
                    </div>
                    <form class="rag-form" id="rag-form">
                        <input type="text" id="rag-input" placeholder="Digite sua dúvida..." required>
                        <button type="submit" class="btn btn-gold btn-sm">Enviar</button>
                    </form>
                </section>
            `;
        }

        bindLayoutEvents();
        renderCart();
    };

    const bindLayoutEvents = () => {
        const navbar = document.getElementById('navbar');
        const cartTrigger = document.getElementById('cart-trigger');
        const cartDrawer = document.getElementById('cart-drawer');
        const cartOverlay = document.getElementById('cart-overlay');
        const cartClose = document.getElementById('cart-close');
        const cartItemsEl = document.getElementById('cart-items');
        const checkoutBtn = document.getElementById('checkout-btn');

        if (navbar) {
            const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }

        const toggleCart = (open) => {
            if (!cartDrawer || !cartOverlay) return;
            cartDrawer.classList.toggle('open', open);
            cartDrawer.setAttribute('aria-hidden', String(!open));
            cartOverlay.hidden = !open;
            document.body.style.overflow = open ? 'hidden' : '';
        };

        if (cartTrigger) cartTrigger.addEventListener('click', () => toggleCart(true));
        if (cartClose) cartClose.addEventListener('click', () => toggleCart(false));
        if (cartOverlay) cartOverlay.addEventListener('click', () => toggleCart(false));

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && cartDrawer && cartDrawer.classList.contains('open')) {
                toggleCart(false);
            }
        });

        if (cartItemsEl) {
            cartItemsEl.addEventListener('click', (e) => {
                if (!e.target.matches('.cart-remove')) return;
                const index = Number(e.target.dataset.index);
                const cart = loadCart();
                cart.splice(index, 1);
                saveCart(cart);
                renderCart();
            });
        }

        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => {
                const cart = loadCart();
                if (cart.length === 0) {
                    showToast('Adicione pelo menos um item antes de finalizar.');
                    return;
                }
                toggleCart(false);
                window.location.href = resolvePageUrl('checkout.html');
            });
        }

        // Eventos do Widget RAG
        const ragFab = document.getElementById('rag-fab');
        const ragPanel = document.getElementById('rag-panel');
        const ragClose = document.getElementById('rag-close');
        const ragForm = document.getElementById('rag-form');
        const ragInput = document.getElementById('rag-input');
        const ragMessages = document.getElementById('rag-messages');

        const toggleRag = (open) => {
            if (!ragPanel) return;
            ragPanel.hidden = !open;
            if (open && ragInput) ragInput.focus();
        };

        if (ragFab) ragFab.addEventListener('click', () => toggleRag(ragPanel.hidden));
        if (ragClose) ragClose.addEventListener('click', () => toggleRag(false));

        if (ragForm && ragMessages && ragInput) {
            ragForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const q = ragInput.value.trim();
                if (!q) return;

                ragMessages.insertAdjacentHTML('beforeend', `<div class="rag-msg rag-msg--user">${escapeHtml(q)}</div>`);
                ragInput.value = '';
                ragMessages.scrollTop = ragMessages.scrollHeight;

                const res = await window.AromaAPI.askAgent(q);
                ragMessages.insertAdjacentHTML(
                    'beforeend',
                    `<div class="rag-msg rag-msg--bot">${escapeHtml(res.answer)}</div>`
                );
                ragMessages.scrollTop = ragMessages.scrollHeight;
            });
        }
    };

    const initScrollReveal = () => {
        const revealEls = document.querySelectorAll('.reveal');
        if (!revealEls.length) return;

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver(
                (entries, obs) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('is-visible');
                            obs.unobserve(entry.target);
                        }
                    });
                },
                { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
            );
            revealEls.forEach((el) => observer.observe(el));
        } else {
            revealEls.forEach((el) => el.classList.add('is-visible'));
        }
    };

    const getMinPriceCents = (product) => {
        const activeVariants = (product.variants || []).filter((v) => v.isActive);
        if (!activeVariants.length) return 0;
        return Math.min(...activeVariants.map((v) => v.priceCents));
    };

    const renderProductCard = (product) => {
        const mainMedia = (product.media || [])[0] || {};
        const activeVariants = (product.variants || []).filter((v) => v.isActive);
        const defaultVariant = activeVariants[0];
        const minPrice = getMinPriceCents(product);
        const isCoffee = product.productType === 'coffee';
        const mediaClass = isCoffee ? 'card-media card-media--studio' : 'card-media card-media--photo';
        const detailUrl = `${resolvePageUrl('produto.html')}?slug=${encodeURIComponent(product.slug)}`;
        const roastAttr = (product.attributes || []).find((a) => a.key === 'torra');
        const originAttr = (product.attributes || []).find((a) => a.key === 'origem');
        const rating = product.ratingSummary?.reviewCount
            ? `<span class="rating-inline">★ ${Number(product.ratingSummary.average).toFixed(1)} (${product.ratingSummary.reviewCount})</span>`
            : '';

        return `
            <article class="card">
                <a href="${detailUrl}" class="${mediaClass}">
                    <span class="badge">${escapeHtml(product.category?.name || '')}</span>
                    <img src="${escapeHtml(resolveAssetUrl(mainMedia.url))}" alt="${escapeHtml(mainMedia.altText || product.name)}" loading="lazy">
                </a>
                <div class="card-content">
                    <div class="card-meta">
                        <span>${escapeHtml(originAttr?.value || product.brand)}</span>
                        <span>${escapeHtml(roastAttr ? `Torra ${roastAttr.value}` : (defaultVariant?.label || ''))}</span>
                    </div>
                    <h3><a href="${detailUrl}" class="card-title-link">${escapeHtml(product.name)}</a></h3>
                    ${rating}
                    <p>${escapeHtml(product.descriptions?.pt_BR || '')}</p>
                    <div class="card-footer">
                        <div class="price">
                            <small>${activeVariants.length > 1 ? 'A partir de' : escapeHtml(defaultVariant?.label || '')}</small>
                            ${formatCents(minPrice)}
                        </div>
                        ${
                            defaultVariant
                                ? `<button class="btn-card js-quick-add" type="button"
                                    data-product-id="${escapeHtml(product._id)}"
                                    data-variant-id="${escapeHtml(defaultVariant._id)}"
                                    data-sku="${escapeHtml(defaultVariant.sku)}"
                                    data-product-name="${escapeHtml(product.name)}"
                                    data-variant-label="${escapeHtml(defaultVariant.label)}"
                                    data-price-cents="${defaultVariant.priceCents}">+ Sacola</button>`
                                : ''
                        }
                    </div>
                </div>
            </article>
        `;
    };

    const bindQuickAddButtons = (container) => {
        if (!container) return;
        container.addEventListener('click', (e) => {
            const btn = e.target.closest('.js-quick-add');
            if (!btn) return;
            addToCart({
                productId: btn.dataset.productId,
                variantId: btn.dataset.variantId,
                sku: btn.dataset.sku,
                productName: btn.dataset.productName,
                variantLabel: btn.dataset.variantLabel,
                priceCents: Number(btn.dataset.priceCents),
                quantity: 1
            });
        });
    };

    const renderSourceBanner = (slotId, source) => {
        const slot = document.getElementById(slotId);
        if (!slot) return;
        if (source === 'api') {
            slot.innerHTML = '';
            return;
        }
        if (source === 'seed-fallback') {
            slot.innerHTML = `
                <div class="data-banner">
                    <span><strong>Modo Preview Local:</strong> API ainda não iniciada em <code>${escapeHtml(window.AromaAPI.config.API_BASE_URL)}</code> — exibindo espelho exato do <code>scripts/seed.js</code>.</span>
                </div>
            `;
            return;
        }
        slot.innerHTML = `
            <div class="data-banner">
                <span><strong>API Offline:</strong> inicie o backend conectado ao MongoDB para carregar os registros.</span>
            </div>
        `;
    };

    window.AromaUI = {
        STORE_PICKUP_INFO,
        resolveAssetUrl,
        resolvePageUrl,
        formatCents,
        escapeHtml,
        grindLabel,
        showToast,
        loadCart,
        saveCart,
        clearCart,
        updateCartItemQty,
        removeCartItem,
        loadAppliedCoupon,
        saveAppliedCoupon,
        calculateDiscountCents,
        calculateShippingByState,
        addToCart,
        renderCart,
        renderSharedLayout,
        initScrollReveal,
        renderProductCard,
        bindQuickAddButtons,
        renderSourceBanner
    };
})();
