(() => {
    const {
        renderSharedLayout,
        initScrollReveal,
        renderProductCard,
        bindQuickAddButtons,
        renderSourceBanner,
        resolvePageUrl,
        escapeHtml
    } = window.AromaUI;

    renderSharedLayout('home');
    initScrollReveal();

    const categoriesGrid = document.getElementById('categories-grid');
    const featuredGrid = document.getElementById('featured-products-grid');
    const vipCopy = document.getElementById('vip-coupon-copy');
    const vipForm = document.getElementById('vip-form');
    const formFeedback = document.getElementById('form-feedback');

    let activeCouponCode = null;

    async function initHome() {
        const [catRes, prodRes, couponRes] = await Promise.all([
            window.AromaAPI.getCategories(),
            window.AromaAPI.getProducts({ featured: true }),
            window.AromaAPI.getActiveVipCoupon()
        ]);

        renderSourceBanner('home-source-banner', prodRes.source);

        // 1. Categorias
        const categories = catRes.data || [];
        if (categories.length === 0) {
            categoriesGrid.innerHTML = `
                <div class="empty-state">
                    <h3>Nenhuma categoria ativa encontrada</h3>
                    <p>Cadastre categorias ativas na coleção <code>categories</code> do MongoDB.</p>
                </div>`;
        } else {
            categoriesGrid.innerHTML = categories
                .map(
                    (cat) => `
                    <a class="category-card" href="${resolvePageUrl('catalogo.html')}?categoria=${encodeURIComponent(cat.slug)}">
                        <h3>${escapeHtml(cat.name)}</h3>
                        <p>${escapeHtml(cat.description || '')}</p>
                        <span class="link-arrow">Ver produtos →</span>
                    </a>`
                )
                .join('');
        }

        // 2. Produtos em destaque
        const products = prodRes.data || [];
        if (products.length === 0) {
            featuredGrid.innerHTML = `
                <div class="empty-state">
                    <h3>Nenhum produto em destaque encontrado</h3>
                    <p>Marque produtos como <code>featured: true</code> na coleção <code>products</code>.</p>
                </div>`;
        } else {
            featuredGrid.innerHTML = products.map(renderProductCard).join('');
            bindQuickAddButtons(featuredGrid);
        }

        // 3. Cupom VIP ativo
        const coupon = couponRes.data;
        if (coupon && coupon.isActive) {
            activeCouponCode = coupon.code;
            vipCopy.innerHTML = `${escapeHtml(coupon.description)} — use o código <strong>${escapeHtml(coupon.code)}</strong>.`;
        }
    }

    if (vipForm) {
        vipForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nome = vipForm.nome.value.trim();
            const codeMsg = activeCouponCode ? ` Seu cupom é ${activeCouponCode}.` : '';
            formFeedback.textContent = `Bem-vindo(a), ${nome}! Inscrição recebida.${codeMsg}`;
            vipForm.reset();
        });
    }

    initHome();
})();
