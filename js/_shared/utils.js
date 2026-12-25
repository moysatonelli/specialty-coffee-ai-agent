/**
 * Utilitários e componentes compartilhados (Navbar, Footer, Sacola Lateral e Toast)
 * usados por todas as páginas da loja Aroma & Fogo.
 */
(() => {
    const CART_STORAGE_KEY = 'aroma_fogo_cart_v1';
    let toastTimer = null;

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
            headerSlot.innerHTML = `
                <nav class="navbar" id="navbar">
                    <div class="nav-container">
                        <a href="${resolvePageUrl('index.html')}" class="brand">Aroma <span>&amp;</span> Fogo</a>
                        <ul class="nav-links">
                            <li><a href="${resolvePageUrl('index.html')}" class="${activeNav === 'home' ? 'active' : ''}">Início</a></li>
                            <li><a href="${resolvePageUrl('catalogo.html')}" class="${activeNav === 'catalogo' ? 'active' : ''}">Catálogo</a></li>
                            <li><a href="${resolvePageUrl('catalogo.html')}?categoria=cafes-especiais">Cafés</a></li>
                            <li><a href="${resolvePageUrl('catalogo.html')}?categoria=acessorios-e-moedores">Moedores</a></li>
                            <li><a href="${resolvePageUrl('index.html')}#vip">Lista VIP</a></li>
                        </ul>
                        <div class="nav-actions">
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
                            <a href="${resolvePageUrl('catalogo.html')}?categoria=cafes-especiais">Cafés Especiais</a>
                            <a href="${resolvePageUrl('catalogo.html')}?categoria=acessorios-e-moedores">Moedores</a>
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
                        <button class="btn btn-gold btn-full" id="checkout-btn" type="button">Finalizar Compra</button>
                    </div>
                </aside>
                <div class="toast" id="toast" role="status" aria-live="polite"></div>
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
                showToast('Checkout (Fase 2) em breve! Seus itens estão salvos na sacola.');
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
        resolveAssetUrl,
        resolvePageUrl,
        formatCents,
        escapeHtml,
        grindLabel,
        showToast,
        addToCart,
        renderSharedLayout,
        initScrollReveal,
        renderProductCard,
        bindQuickAddButtons,
        renderSourceBanner
    };
})();
