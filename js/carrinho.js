(() => {
    const {
        renderSharedLayout,
        renderSourceBanner,
        resolveAssetUrl,
        formatCents,
        escapeHtml,
        loadCart,
        updateCartItemQty,
        removeCartItem,
        loadAppliedCoupon,
        saveAppliedCoupon,
        calculateDiscountCents,
        showToast
    } = window.AromaUI;

    renderSharedLayout();

    const rootEl = document.getElementById('cart-page-root');
    let productsIndex = [];

    function enrichItems(rawCart) {
        return rawCart.map((item, index) => {
            const product = productsIndex.find((p) => p._id === item.productId);
            const variant = product?.variants?.find((v) => v._id === item.variantId);
            const unitPriceCents = variant ? variant.priceCents : item.priceCents;
            const unitWeightGrams = variant?.shippingDimensions?.weightGrams || variant?.weightGrams || 300;
            const mediaUrl = product?.media?.[0]?.thumbnailUrl || product?.media?.[0]?.url || '';
            const slug = product?.slug || '';

            return {
                index,
                productId: item.productId,
                variantId: item.variantId,
                sku: variant?.sku || item.sku,
                slug,
                productName: product?.name || item.productName,
                variantLabel: variant?.label || item.variantLabel,
                mediaUrl,
                unitPriceCents,
                unitWeightGrams,
                quantity: item.quantity,
                subtotalCents: unitPriceCents * item.quantity,
                totalWeightGrams: unitWeightGrams * item.quantity
            };
        });
    }

    function renderShippingProgress(subtotalCents, totalWeightGrams) {
        const threshold = 29900;
        const pct = Math.min(100, Math.round((subtotalCents / threshold) * 100));
        const remaining = Math.max(0, threshold - subtotalCents);

        let message;
        if (totalWeightGrams > 5000) {
            message = `Peso total atual: <strong>${(totalWeightGrams / 1000).toFixed(2)} kg</strong>. O frete grátis PAC (Sul/Sudeste) vale para pedidos até 5 kg — você também pode retirar grátis em Porto Alegre/RS.`;
        } else if (remaining === 0) {
            message = `<strong>Parabéns!</strong> Seu pedido atingiu o valor para <strong>frete grátis via PAC</strong> (Sul e Sudeste, até 5 kg).`;
        } else {
            message = `Faltam <strong>${formatCents(remaining)}</strong> para ganhar <strong>frete grátis via PAC</strong> em Sul e Sudeste (até 5 kg).`;
        }

        return `
            <div class="shipping-progress">
                <p>${message}</p>
                <div class="progress-track">
                    <div class="progress-fill" style="width: ${pct}%"></div>
                </div>
            </div>
        `;
    }

    function render() {
        const rawCart = loadCart();

        if (rawCart.length === 0) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Seu carrinho está vazio</h3>
                    <p style="margin-bottom: 24px;">Explore nossos cafés especiais torrados sob demanda e moedores de precisão.</p>
                    <a href="catalogo.html" class="btn btn-gold">Explorar Catálogo</a>
                </div>
            `;
            return;
        }

        const items = enrichItems(rawCart);
        const subtotalCents = items.reduce((sum, i) => sum + i.subtotalCents, 0);
        const totalWeightGrams = items.reduce((sum, i) => sum + i.totalWeightGrams, 0);
        const appliedCoupon = loadAppliedCoupon();
        const discountCents = calculateDiscountCents(appliedCoupon, subtotalCents);
        const estimatedTotalCents = Math.max(0, subtotalCents - discountCents);

        const itemsHtml = items
            .map(
                (item) => `
                <article class="cart-page-item">
                    <div class="cart-page-thumb">
                        ${item.mediaUrl ? `<img src="${escapeHtml(resolveAssetUrl(item.mediaUrl))}" alt="${escapeHtml(item.productName)}">` : ''}
                    </div>
                    <div class="cart-page-meta">
                        <h3>
                            ${
                                item.slug
                                    ? `<a class="card-title-link" href="produto.html?slug=${encodeURIComponent(item.slug)}">${escapeHtml(item.productName)}</a>`
                                    : escapeHtml(item.productName)
                            }
                        </h3>
                        <p>${escapeHtml(item.variantLabel)} • SKU: <code>${escapeHtml(item.sku)}</code> • Peso: ${(item.totalWeightGrams / 1000).toFixed(2)} kg</p>
                        <div class="qty-control">
                            <button type="button" class="js-qty" data-index="${item.index}" data-delta="-1" aria-label="Diminuir">−</button>
                            <input type="text" value="${item.quantity}" readonly aria-label="Quantidade">
                            <button type="button" class="js-qty" data-index="${item.index}" data-delta="1" aria-label="Aumentar">+</button>
                        </div>
                    </div>
                    <div class="cart-page-actions">
                        <strong class="price" style="font-size: 1.4rem;">${formatCents(item.subtotalCents)}</strong>
                        <span style="font-size: 0.78rem; color: var(--text-muted);">${formatCents(item.unitPriceCents)} / un.</span>
                        <button type="button" class="cart-remove js-remove" data-index="${item.index}">Remover</button>
                    </div>
                </article>`
            )
            .join('');

        rootEl.innerHTML = `
            ${renderShippingProgress(subtotalCents, totalWeightGrams)}
            <div class="checkout-layout">
                <div>
                    ${itemsHtml}
                    <a href="catalogo.html" class="btn btn-outline" style="margin-top: 8px;">← Continuar Comprando</a>
                </div>

                <aside class="summary-card">
                    <h3>Resumo do Carrinho</h3>
                    <div class="summary-row">
                        <span>Subtotal (${items.reduce((s, i) => s + i.quantity, 0)} itens)</span>
                        <strong>${formatCents(subtotalCents)}</strong>
                    </div>
                    <div class="summary-row">
                        <span>Peso bruto estimado</span>
                        <strong>${(totalWeightGrams / 1000).toFixed(2)} kg</strong>
                    </div>
                    ${
                        discountCents > 0
                            ? `<div class="summary-row summary-row--discount">
                                <span>Cupom (${escapeHtml(appliedCoupon.code)})</span>
                                <strong>− ${formatCents(discountCents)}</strong>
                               </div>`
                            : ''
                    }
                    <div class="summary-row">
                        <span>Frete / Retirada</span>
                        <span>Calculado no checkout</span>
                    </div>

                    <form id="coupon-form" class="coupon-row">
                        <input type="text" id="coupon-input" class="input-field" placeholder="Cupom (ex: VIP15)" value="${escapeHtml(appliedCoupon?.code || '')}">
                        <button type="submit" class="btn btn-outline" style="padding: 12px 18px;">Aplicar</button>
                    </form>
                    <div class="coupon-feedback ${appliedCoupon ? 'coupon-feedback--ok' : ''}" id="coupon-feedback">
                        ${
                            appliedCoupon
                                ? `Cupom ${escapeHtml(appliedCoupon.code)} ativo (${escapeHtml(appliedCoupon.description)}). <button type="button" id="remove-coupon-btn" class="cart-remove">Remover</button>`
                                : ''
                        }
                    </div>

                    <div class="summary-total">
                        <span>Total estimado</span>
                        <strong>${formatCents(estimatedTotalCents)}</strong>
                    </div>

                    <a href="checkout.html" class="btn btn-gold btn-full">Ir para o Checkout</a>
                    <p class="pci-note" style="text-align: center;">Retirada grátis em Porto Alegre/RS • Parcelamento em até 6x sem juros</p>
                </aside>
            </div>
        `;

        bindEvents();
    }

    function bindEvents() {
        rootEl.querySelectorAll('.js-qty').forEach((btn) => {
            btn.addEventListener('click', () => {
                updateCartItemQty(Number(btn.dataset.index), Number(btn.dataset.delta));
                render();
            });
        });

        rootEl.querySelectorAll('.js-remove').forEach((btn) => {
            btn.addEventListener('click', () => {
                removeCartItem(Number(btn.dataset.index));
                render();
            });
        });

        const couponForm = document.getElementById('coupon-form');
        const couponInput = document.getElementById('coupon-input');
        const couponFeedback = document.getElementById('coupon-feedback');
        const removeCouponBtn = document.getElementById('remove-coupon-btn');

        if (removeCouponBtn) {
            removeCouponBtn.addEventListener('click', () => {
                saveAppliedCoupon(null);
                showToast('Cupom removido.');
                render();
            });
        }

        if (couponForm) {
            couponForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const code = couponInput.value.trim().toUpperCase();
                if (!code) return;

                const res = await window.AromaAPI.validateCoupon(code);
                if (!res.data) {
                    couponFeedback.className = 'coupon-feedback coupon-feedback--err';
                    couponFeedback.textContent = `Cupom "${code}" inválido ou expirado.`;
                    return;
                }

                saveAppliedCoupon(res.data);
                showToast(`Cupom ${res.data.code} aplicado!`);
                render();
            });
        }
    }

    async function init() {
        const prodRes = await window.AromaAPI.getProducts();
        renderSourceBanner('cart-source-banner', prodRes.source);
        productsIndex = prodRes.data || [];
        render();
    }

    init();
})();
