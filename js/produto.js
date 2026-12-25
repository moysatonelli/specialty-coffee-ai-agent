(() => {
    const {
        renderSharedLayout,
        renderSourceBanner,
        resolveAssetUrl,
        formatCents,
        escapeHtml,
        grindLabel,
        addToCart,
        showToast
    } = window.AromaUI;

    renderSharedLayout('catalogo');

    const breadcrumbEl = document.getElementById('product-breadcrumb');
    const detailRoot = document.getElementById('product-detail-root');
    const reviewsRoot = document.getElementById('product-reviews-root');

    const params = new URLSearchParams(window.location.search);
    const slug = params.get('slug');

    let currentProduct = null;
    let selectedVariant = null;

    function getStockMeta(inventory) {
        const available = Math.max(0, (inventory?.quantity || 0) - (inventory?.reserved || 0));
        if (inventory?.stockStatus === 'out_of_stock' || available <= 0) {
            return { label: 'Esgotado', cls: 'stock-badge--out', available: 0 };
        }
        if (inventory?.stockStatus === 'low_stock' || available <= 5) {
            return { label: `Últimas ${available} un.`, cls: 'stock-badge--low', available };
        }
        return { label: `Em estoque (${available} un.)`, cls: 'stock-badge--in', available };
    }

    function renderDetail() {
        const product = currentProduct;
        const activeVariants = (product.variants || []).filter((v) => v.isActive);
        if (!selectedVariant) selectedVariant = activeVariants[0] || null;

        const mainMedia = (product.media || [])[0] || {};
        const isCoffee = product.productType === 'coffee';
        const galleryClass = isCoffee ? 'product-gallery' : 'product-gallery product-gallery--photo';
        const stock = selectedVariant ? getStockMeta(selectedVariant.inventory) : { label: 'Indisponível', cls: 'stock-badge--out', available: 0 };

        document.title = `${product.name} — Aroma & Fogo`;
        breadcrumbEl.innerHTML = `
            <a href="../index.html">Início</a>
            <span>/</span>
            <a href="catalogo.html">Catálogo</a>
            <span>/</span>
            <a href="catalogo.html?categoria=${encodeURIComponent(product.category?.slug || '')}">${escapeHtml(product.category?.name || '')}</a>
            <span>/</span>
            <span>${escapeHtml(product.name)}</span>
        `;

        const certsHtml = (product.certifications || [])
            .map((c) => `<span class="tag-pill">${escapeHtml(c)}</span>`)
            .join('');

        const variantsHtml = activeVariants
            .map(
                (v) => `
                <button type="button" class="variant-btn ${selectedVariant && v._id === selectedVariant._id ? 'active' : ''}"
                    data-variant-id="${escapeHtml(v._id)}">
                    ${escapeHtml(v.label)} — ${formatCents(v.priceCents)}
                </button>`
            )
            .join('');

        const attrsHtml = (product.attributes || [])
            .map(
                (a) => `
                <div class="spec-item">
                    <small>${escapeHtml(a.key)}</small>
                    <strong>${escapeHtml(a.value)}</strong>
                </div>`
            )
            .join('');

        const roastHtml = product.roastInfo
            ? `
            <div class="info-panel">
                <h3>Frescor, Torra e Conservação</h3>
                <div class="specs-grid">
                    <div class="spec-item">
                        <small>Torra</small>
                        <strong>${product.roastInfo.roastedToOrder ? 'Artesanal sob demanda' : 'Padrão'}</strong>
                    </div>
                    <div class="spec-item">
                        <small>Validade (fechado)</small>
                        <strong>${product.roastInfo.shelfLifeMonths} meses</strong>
                    </div>
                    <div class="spec-item">
                        <small>Consumo após abrir (Grãos)</small>
                        <strong>Até ${product.roastInfo.openConsumptionDaysBeans} dias</strong>
                    </div>
                    <div class="spec-item">
                        <small>Consumo após abrir (Moído)</small>
                        <strong>Até ${product.roastInfo.openConsumptionDaysGround} dias</strong>
                    </div>
                </div>
            </div>`
            : '';

        detailRoot.innerHTML = `
            <div class="product-layout">
                <div class="${galleryClass}">
                    <img src="${escapeHtml(resolveAssetUrl(mainMedia.url))}" alt="${escapeHtml(mainMedia.altText || product.name)}">
                </div>

                <div class="product-info">
                    <span class="eyebrow">${escapeHtml(product.brand)} • ${escapeHtml(product.category?.name || '')}</span>
                    <h1>${escapeHtml(product.name)}</h1>

                    ${
                        product.ratingSummary?.reviewCount
                            ? `<p class="rating-inline" style="margin-bottom: 12px;">★ ${Number(product.ratingSummary.average).toFixed(1)} (${product.ratingSummary.reviewCount} avaliação(ões))</p>`
                            : ''
                    }

                    <p style="color: var(--text-muted); margin-bottom: 16px;">${escapeHtml(product.descriptions?.pt_BR || '')}</p>

                    <div class="card-tags">${certsHtml}</div>

                    <div class="product-price-box">
                        <span class="product-price-main">${selectedVariant ? formatCents(selectedVariant.priceCents) : '—'}</span>
                        <span class="stock-badge ${stock.cls}">${escapeHtml(stock.label)}</span>
                    </div>

                    ${
                        selectedVariant
                            ? `<p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 16px;">
                                SKU: <code>${escapeHtml(selectedVariant.sku)}</code> • Peso: ${selectedVariant.weightGrams}g${selectedVariant.grindType ? ` • Moagem: ${escapeHtml(grindLabel(selectedVariant.grindType))}` : ''}
                                • Até 6x sem juros no cartão
                               </p>`
                            : ''
                    }

                    <div>
                        <small style="text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-muted);">Escolha a variação</small>
                        <div class="variant-list" id="variant-list">${variantsHtml}</div>
                    </div>

                    <div class="purchase-row">
                        <div class="qty-control">
                            <button type="button" id="qty-dec" aria-label="Diminuir quantidade">−</button>
                            <input type="number" id="qty-input" value="1" min="1" max="${Math.max(1, stock.available)}">
                            <button type="button" id="qty-inc" aria-label="Aumentar quantidade">+</button>
                        </div>
                        <button type="button" class="btn btn-gold" id="add-detail-cart" ${stock.available <= 0 ? 'disabled' : ''}>
                            Adicionar à Sacola
                        </button>
                    </div>

                    ${
                        attrsHtml
                            ? `<div class="info-panel">
                                <h3>Características</h3>
                                <div class="specs-grid">${attrsHtml}</div>
                               </div>`
                            : ''
                    }

                    ${roastHtml}
                </div>
            </div>
        `;

        bindDetailEvents(stock.available);
    }

    function bindDetailEvents(maxAvailable) {
        const variantList = document.getElementById('variant-list');
        const qtyInput = document.getElementById('qty-input');
        const qtyDec = document.getElementById('qty-dec');
        const qtyInc = document.getElementById('qty-inc');
        const addBtn = document.getElementById('add-detail-cart');

        if (variantList) {
            variantList.addEventListener('click', (e) => {
                const btn = e.target.closest('.variant-btn');
                if (!btn) return;
                selectedVariant = currentProduct.variants.find((v) => v._id === btn.dataset.variantId);
                renderDetail();
            });
        }

        if (qtyDec && qtyInput) {
            qtyDec.addEventListener('click', () => {
                qtyInput.value = String(Math.max(1, Number(qtyInput.value) - 1));
            });
        }

        if (qtyInc && qtyInput) {
            qtyInc.addEventListener('click', () => {
                qtyInput.value = String(Math.min(maxAvailable || 1, Number(qtyInput.value) + 1));
            });
        }

        if (addBtn && selectedVariant) {
            addBtn.addEventListener('click', () => {
                const qty = Math.max(1, Math.min(maxAvailable || 1, Number(qtyInput?.value || 1)));
                addToCart({
                    productId: currentProduct._id,
                    variantId: selectedVariant._id,
                    sku: selectedVariant.sku,
                    productName: currentProduct.name,
                    variantLabel: selectedVariant.label,
                    priceCents: selectedVariant.priceCents,
                    quantity: qty
                });
            });
        }
    }

    function renderReviews(product, reviews) {
        const summary = product.ratingSummary || { average: 0, reviewCount: 0, distribution: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 } };
        const total = summary.reviewCount || 0;

        const barsHtml = ['5', '4', '3', '2', '1']
            .map((star) => {
                const count = summary.distribution?.[star] || 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return `
                    <div class="rating-bar-row">
                        <span>${star} ★</span>
                        <div class="rating-bar-track"><div class="rating-bar-fill" style="width: ${pct}%"></div></div>
                        <span>${count}</span>
                    </div>`;
            })
            .join('');

        const listHtml = reviews.length
            ? reviews
                  .map(
                      (r) => `
                    <article class="review-card">
                        <div class="review-header">
                            <strong>${escapeHtml(r.authorName || 'Cliente Verificado')}</strong>
                            <span class="rating-inline">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
                        </div>
                        <p style="color: var(--text-muted); margin-bottom: 10px;">${escapeHtml(r.comment)}</p>
                        <div class="card-tags">
                            ${r.verifiedPurchase ? '<span class="tag-pill">Compra verificada</span>' : ''}
                            ${(r.tags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')}
                        </div>
                    </article>`
                  )
                  .join('')
            : `<div class="empty-state"><h3>Ainda sem avaliações</h3><p>Seja o primeiro cliente a avaliar este produto após a compra.</p></div>`;

        reviewsRoot.innerHTML = `
            <div class="section-header" style="text-align: left; margin: 0 0 32px;">
                <span class="eyebrow">Opinião dos Clientes</span>
                <h2>Avaliações</h2>
            </div>
            <div class="reviews-grid">
                <div class="info-panel" style="margin-top: 0;">
                    <h3>Resumo</h3>
                    <p style="font-family: var(--font-display); font-size: 2.6rem; color: var(--accent-gold); margin-bottom: 4px;">
                        ${total > 0 ? Number(summary.average).toFixed(1) : '—'}
                    </p>
                    <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 18px;">
                        Baseado em ${total} avaliação(ões)
                    </p>
                    ${barsHtml}
                </div>
                <div>${listHtml}</div>
            </div>
        `;
    }

    async function init() {
        if (!slug) {
            detailRoot.innerHTML = `
                <div class="empty-state">
                    <h3>Produto não especificado</h3>
                    <p>Selecione um item no <a href="catalogo.html" style="color: var(--accent-gold);">catálogo</a>.</p>
                </div>`;
            return;
        }

        const prodRes = await window.AromaAPI.getProductBySlug(slug);
        renderSourceBanner('product-source-banner', prodRes.source);

        if (!prodRes.data) {
            detailRoot.innerHTML = `
                <div class="empty-state">
                    <h3>Produto não encontrado</h3>
                    <p>O produto solicitado não está ativo no banco de dados. <a href="catalogo.html" style="color: var(--accent-gold);">Voltar ao catálogo</a>.</p>
                </div>`;
            return;
        }

        currentProduct = prodRes.data;
        renderDetail();

        const revRes = await window.AromaAPI.getProductReviews(currentProduct._id);
        renderReviews(currentProduct, revRes.data || []);
    }

    init().catch(() => showToast('Erro ao carregar dados do produto.'));
})();
