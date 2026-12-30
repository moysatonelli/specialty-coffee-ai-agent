(() => {
    const {
        STORE_PICKUP_INFO,
        renderSharedLayout,
        renderSourceBanner,
        formatCents,
        escapeHtml,
        loadCart,
        clearCart,
        loadAppliedCoupon,
        calculateDiscountCents,
        calculateShippingByState,
        showToast
    } = window.AromaUI;

    renderSharedLayout();

    const rootEl = document.getElementById('checkout-root');
    const UF_LIST = [
        'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
        'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
        'SP', 'SE', 'TO'
    ];

    const state = {
        productsIndex: [],
        deliveryMethod: 'shipping',
        selectedUf: 'RS',
        selectedCarrierId: 'pac',
        paymentMethod: 'pix',
        personType: 'pf',
        installments: 1,
        cardBrand: 'visa'
    };

    function getEnrichedLineItems() {
        return loadCart().map((item) => {
            const product = state.productsIndex.find((p) => p._id === item.productId);
            const variant = product?.variants?.find((v) => v._id === item.variantId);
            const unitPriceCents = variant ? variant.priceCents : item.priceCents;
            const unitWeightGrams = variant?.shippingDimensions?.weightGrams || variant?.weightGrams || 300;
            return {
                productId: item.productId,
                variantId: item.variantId,
                sku: variant?.sku || item.sku,
                productName: product?.name || item.productName,
                variantLabel: variant?.label || item.variantLabel,
                quantity: item.quantity,
                unitPriceCents,
                subtotalCents: unitPriceCents * item.quantity,
                totalWeightGrams: unitWeightGrams * item.quantity
            };
        });
    }

    function computeTotals() {
        const lineItems = getEnrichedLineItems();
        const subtotalCents = lineItems.reduce((s, i) => s + i.subtotalCents, 0);
        const totalWeightGrams = lineItems.reduce((s, i) => s + i.totalWeightGrams, 0);
        const coupon = loadAppliedCoupon();
        const discountCents = calculateDiscountCents(coupon, subtotalCents);

        const shippingOptions = calculateShippingByState(state.selectedUf, subtotalCents, totalWeightGrams);
        const chosenShipping =
            state.deliveryMethod === 'shipping'
                ? shippingOptions.find((o) => o.id === state.selectedCarrierId) || shippingOptions[0]
                : null;

        const shippingCostCents = chosenShipping ? chosenShipping.costCents : 0;
        const grandTotalCents = Math.max(0, subtotalCents - discountCents + shippingCostCents);

        return {
            lineItems,
            subtotalCents,
            totalWeightGrams,
            coupon,
            discountCents,
            shippingOptions,
            chosenShipping,
            shippingCostCents,
            grandTotalCents
        };
    }

    function renderSummaryHtml(totals) {
        const itemsList = totals.lineItems
            .map(
                (i) => `
                <div class="summary-row">
                    <span>${i.quantity}x ${escapeHtml(i.productName)} <small>(${escapeHtml(i.variantLabel)})</small></span>
                    <strong>${formatCents(i.subtotalCents)}</strong>
                </div>`
            )
            .join('');

        return `
            <h3>Resumo do Pedido</h3>
            ${itemsList}
            <div style="border-top: 1px solid var(--border-subtle); margin: 14px 0;"></div>
            <div class="summary-row">
                <span>Subtotal</span>
                <strong>${formatCents(totals.subtotalCents)}</strong>
            </div>
            ${
                totals.discountCents > 0
                    ? `<div class="summary-row summary-row--discount">
                        <span>Cupom (${escapeHtml(totals.coupon.code)})</span>
                        <strong>− ${formatCents(totals.discountCents)}</strong>
                       </div>`
                    : ''
            }
            <div class="summary-row">
                <span>${state.deliveryMethod === 'store_pickup' ? 'Retirada em Loja (POA)' : escapeHtml(totals.chosenShipping?.carrier || 'Frete')}</span>
                <strong>${totals.shippingCostCents === 0 ? 'GRÁTIS' : formatCents(totals.shippingCostCents)}</strong>
            </div>
            <div class="summary-total">
                <span>Total</span>
                <strong>${formatCents(totals.grandTotalCents)}</strong>
            </div>
            <button type="submit" form="checkout-form" class="btn btn-gold btn-full" id="confirm-order-btn">
                Confirmar Pedido
            </button>
            <p class="pci-note" style="text-align: center;">
                NF-e emitida automaticamente após confirmação do pagamento.
            </p>
        `;
    }

    function renderShippingOptionsHtml(totals) {
        return totals.shippingOptions
            .map(
                (opt) => `
                <label class="option-card ${state.selectedCarrierId === opt.id ? 'selected' : ''}">
                    <input type="radio" name="carrierOption" value="${opt.id}" ${state.selectedCarrierId === opt.id ? 'checked' : ''}>
                    <strong>${escapeHtml(opt.carrier)} — ${opt.costCents === 0 ? 'GRÁTIS' : formatCents(opt.costCents)}</strong>
                    <span>Prazo: ${opt.estimatedBusinessDaysMin} a ${opt.estimatedBusinessDaysMax} dias úteis${opt.isFreeShipping ? ' • Frete grátis Sul/Sudeste' : ''}</span>
                </label>`
            )
            .join('');
    }

    function renderInstallmentsOptions(grandTotalCents) {
        return [1, 2, 3, 4, 5, 6]
            .map((n) => {
                const perInstallment = Math.round(grandTotalCents / n);
                return `<option value="${n}" ${state.installments === n ? 'selected' : ''}>${n}x de ${formatCents(perInstallment)} sem juros</option>`;
            })
            .join('');
    }

    function updateDynamicSections() {
        const totals = computeTotals();
        const summaryEl = document.getElementById('checkout-summary');
        const carrierSlot = document.getElementById('carrier-options-slot');
        const installmentsEl = document.getElementById('payment-installments');

        if (summaryEl) summaryEl.innerHTML = renderSummaryHtml(totals);
        if (carrierSlot) {
            carrierSlot.innerHTML = renderShippingOptionsHtml(totals);
            carrierSlot.querySelectorAll('input[name="carrierOption"]').forEach((radio) => {
                radio.addEventListener('change', (e) => {
                    state.selectedCarrierId = e.target.value;
                    updateDynamicSections();
                });
            });
        }
        if (installmentsEl) {
            installmentsEl.innerHTML = renderInstallmentsOptions(totals.grandTotalCents);
        }
    }

    function renderPage() {
        const totals = computeTotals();
        if (totals.lineItems.length === 0) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Seu carrinho está vazio</h3>
                    <p style="margin-bottom: 24px;">Adicione produtos antes de prosseguir para o checkout.</p>
                    <a href="catalogo.html" class="btn btn-gold">Ir para o Catálogo</a>
                </div>`;
            return;
        }

        const ufOptions = UF_LIST.map(
            (uf) => `<option value="${uf}" ${state.selectedUf === uf ? 'selected' : ''}>${uf}</option>`
        ).join('');

        rootEl.innerHTML = `
            <div class="checkout-layout">
                <form id="checkout-form">
                    <!-- 1. Entrega ou Retirada -->
                    <section class="checkout-section">
                        <div class="checkout-section-header">
                            <span class="step-badge">1</span>
                            <h2>Entrega ou Retirada na Loja</h2>
                        </div>

                        <div class="option-grid">
                            <label class="option-card ${state.deliveryMethod === 'shipping' ? 'selected' : ''}" id="opt-shipping">
                                <input type="radio" name="deliveryMethod" value="shipping" ${state.deliveryMethod === 'shipping' ? 'checked' : ''}>
                                <strong>Entrega Nacional</strong>
                                <span>Correios / Transportadoras • Frete grátis &gt; R$ 299 (Sul/Sudeste PAC até 5kg)</span>
                            </label>
                            <label class="option-card ${state.deliveryMethod === 'store_pickup' ? 'selected' : ''}" id="opt-pickup">
                                <input type="radio" name="deliveryMethod" value="store_pickup" ${state.deliveryMethod === 'store_pickup' ? 'checked' : ''}>
                                <strong>Retirar na Loja Física (Grátis)</strong>
                                <span>Porto Alegre/RS • Pronto em 1–2 dias úteis após pagamento</span>
                            </label>
                        </div>

                        <div id="shipping-fields-wrap" ${state.deliveryMethod === 'store_pickup' ? 'hidden' : ''}>
                            <div class="form-grid" style="margin-bottom: 18px;">
                                <div class="filter-group col-8">
                                    <label for="addr-recipient">Nome do Destinatário</label>
                                    <input id="addr-recipient" name="recipientName" class="input-field" type="text" placeholder="Nome completo" required>
                                </div>
                                <div class="filter-group col-4">
                                    <label for="addr-zip">CEP</label>
                                    <input id="addr-zip" name="zipCode" class="input-field" type="text" placeholder="00000-000" pattern="^\\d{5}-?\\d{3}$" required>
                                </div>
                                <div class="filter-group col-8">
                                    <label for="addr-street">Rua / Avenida</label>
                                    <input id="addr-street" name="street" class="input-field" type="text" placeholder="Logradouro" required>
                                </div>
                                <div class="filter-group col-4">
                                    <label for="addr-number">Número</label>
                                    <input id="addr-number" name="number" class="input-field" type="text" placeholder="Nº" required>
                                </div>
                                <div class="filter-group col-6">
                                    <label for="addr-complement">Complemento (opcional)</label>
                                    <input id="addr-complement" name="complement" class="input-field" type="text" placeholder="Apto, sala, bloco...">
                                </div>
                                <div class="filter-group col-6">
                                    <label for="addr-neighborhood">Bairro</label>
                                    <input id="addr-neighborhood" name="neighborhood" class="input-field" type="text" required>
                                </div>
                                <div class="filter-group col-8">
                                    <label for="addr-city">Cidade</label>
                                    <input id="addr-city" name="city" class="input-field" type="text" value="Porto Alegre" required>
                                </div>
                                <div class="filter-group col-4">
                                    <label for="addr-state">UF</label>
                                    <select id="addr-state" name="state" class="select-field">${ufOptions}</select>
                                </div>
                            </div>

                            <div class="option-grid" id="carrier-options-slot"></div>
                        </div>

                        <div id="pickup-info-wrap" class="pickup-box" ${state.deliveryMethod === 'shipping' ? 'hidden' : ''}>
                            <strong>${escapeHtml(STORE_PICKUP_INFO.storeName)}</strong>
                            <p>${escapeHtml(STORE_PICKUP_INFO.storeAddress)}</p>
                            <p>Horário: ${escapeHtml(STORE_PICKUP_INFO.hours)} • Prazo: ${STORE_PICKUP_INFO.estimatedBusinessDaysMin} a ${STORE_PICKUP_INFO.estimatedBusinessDaysMax} dias úteis após confirmação do pagamento.</p>
                            <p style="color: var(--text-muted); font-size: 0.82rem; margin-top: 6px;">Leve documento com foto e o número do pedido ao retirar.</p>
                        </div>
                    </section>

                    <!-- 2. Nota Fiscal (NF-e PF/PJ) -->
                    <section class="checkout-section">
                        <div class="checkout-section-header">
                            <span class="step-badge">2</span>
                            <h2>Dados Fiscais (Nota Fiscal — NF-e)</h2>
                        </div>
                        <div class="form-grid">
                            <div class="filter-group col-4">
                                <label for="fiscal-type">Tipo de Pessoa</label>
                                <select id="fiscal-type" name="personType" class="select-field">
                                    <option value="pf" selected>Pessoa Física (CPF)</option>
                                    <option value="pj">Pessoa Jurídica (CNPJ)</option>
                                </select>
                            </div>
                            <div class="filter-group col-8">
                                <label for="fiscal-document">CPF ou CNPJ (somente números ou formatado)</label>
                                <input id="fiscal-document" name="recipientDocument" class="input-field" type="text" placeholder="000.000.000-00" required>
                            </div>
                        </div>
                    </section>

                    <!-- 3. Pagamento -->
                    <section class="checkout-section">
                        <div class="checkout-section-header">
                            <span class="step-badge">3</span>
                            <h2>Forma de Pagamento</h2>
                        </div>

                        <div class="option-grid">
                            <label class="option-card ${state.paymentMethod === 'pix' ? 'selected' : ''}">
                                <input type="radio" name="paymentMethod" value="pix" ${state.paymentMethod === 'pix' ? 'checked' : ''}>
                                <strong>Pix</strong>
                                <span>Aprovação imediata • Pedido liberado rapidamente</span>
                            </label>
                            <label class="option-card ${state.paymentMethod === 'credit_card' ? 'selected' : ''}">
                                <input type="radio" name="paymentMethod" value="credit_card" ${state.paymentMethod === 'credit_card' ? 'checked' : ''}>
                                <strong>Cartão de Crédito</strong>
                                <span>Até 6x sem juros (Visa, Mastercard, Elo, Amex)</span>
                            </label>
                            <label class="option-card ${state.paymentMethod === 'boleto' ? 'selected' : ''}">
                                <input type="radio" name="paymentMethod" value="boleto" ${state.paymentMethod === 'boleto' ? 'checked' : ''}>
                                <strong>Boleto Bancário</strong>
                                <span>Compensação em 1–2 dias úteis</span>
                            </label>
                        </div>

                        <div id="credit-card-fields" class="form-grid" ${state.paymentMethod !== 'credit_card' ? 'hidden' : ''}>
                            <div class="filter-group col-4">
                                <label for="payment-brand">Bandeira</label>
                                <select id="payment-brand" name="cardBrand" class="select-field">
                                    <option value="visa">Visa</option>
                                    <option value="mastercard">Mastercard</option>
                                    <option value="elo">Elo</option>
                                    <option value="amex">American Express</option>
                                </select>
                            </div>
                            <div class="filter-group col-4">
                                <label for="payment-installments">Parcelas</label>
                                <select id="payment-installments" name="installments" class="select-field"></select>
                            </div>
                            <div class="filter-group col-4">
                                <label for="payment-last4">Últimos 4 dígitos (simulação)</label>
                                <input id="payment-last4" name="cardLast4" class="input-field" type="text" maxlength="4" pattern="^\\d{4}$" placeholder="4242">
                            </div>
                            <p class="pci-note col-12">
                                Segurança PCI-DSS: nunca armazenamos dados completos do cartão no banco — apenas bandeira e últimos 4 dígitos via gateway certificado.
                            </p>
                        </div>
                    </section>
                </form>

                <aside class="summary-card" id="checkout-summary"></aside>
            </div>
        `;

        bindCheckoutEvents();
        updateDynamicSections();
    }

    function toggleRequiredShippingFields(enabled) {
        const wrap = document.getElementById('shipping-fields-wrap');
        if (!wrap) return;
        wrap.querySelectorAll('input:not([name="complement"]):not([type="radio"])').forEach((el) => {
            el.required = enabled;
        });
    }

    function bindCheckoutEvents() {
        const form = document.getElementById('checkout-form');
        const shippingWrap = document.getElementById('shipping-fields-wrap');
        const pickupWrap = document.getElementById('pickup-info-wrap');
        const ufSelect = document.getElementById('addr-state');
        const fiscalType = document.getElementById('fiscal-type');
        const fiscalDoc = document.getElementById('fiscal-document');
        const ccFields = document.getElementById('credit-card-fields');
        const installmentsEl = document.getElementById('payment-installments');

        form.querySelectorAll('input[name="deliveryMethod"]').forEach((radio) => {
            radio.addEventListener('change', (e) => {
                state.deliveryMethod = e.target.value;
                document.getElementById('opt-shipping').classList.toggle('selected', state.deliveryMethod === 'shipping');
                document.getElementById('opt-pickup').classList.toggle('selected', state.deliveryMethod === 'store_pickup');
                shippingWrap.hidden = state.deliveryMethod !== 'shipping';
                pickupWrap.hidden = state.deliveryMethod !== 'store_pickup';
                toggleRequiredShippingFields(state.deliveryMethod === 'shipping');
                updateDynamicSections();
            });
        });

        ufSelect.addEventListener('change', (e) => {
            state.selectedUf = e.target.value;
            updateDynamicSections();
        });

        fiscalType.addEventListener('change', (e) => {
            state.personType = e.target.value;
            fiscalDoc.placeholder = state.personType === 'pj' ? '00.000.000/0001-00' : '000.000.000-00';
        });

        form.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
            radio.addEventListener('change', (e) => {
                state.paymentMethod = e.target.value;
                form.querySelectorAll('input[name="paymentMethod"]').forEach((r) => {
                    r.closest('.option-card').classList.toggle('selected', r.checked);
                });
                ccFields.hidden = state.paymentMethod !== 'credit_card';
                const last4 = document.getElementById('payment-last4');
                if (last4) last4.required = state.paymentMethod === 'credit_card';
                if (state.paymentMethod !== 'credit_card') state.installments = 1;
            });
        });

        if (installmentsEl) {
            installmentsEl.addEventListener('change', (e) => {
                state.installments = Number(e.target.value) || 1;
            });
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(form);
            const rawDoc = String(fd.get('recipientDocument') || '').replace(/\D/g, '');
            if (rawDoc.length !== 11 && rawDoc.length !== 14) {
                showToast('Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido para emissão da NF-e.');
                fiscalDoc.focus();
                return;
            }

            const totals = computeTotals();
            const isPickup = state.deliveryMethod === 'store_pickup';

            const orderPayload = {
                orderChannel: state.personType === 'pj' ? 'b2b' : 'b2c',
                deliveryMethod: state.deliveryMethod,
                shippingAddress: isPickup
                    ? null
                    : {
                          recipientName: String(fd.get('recipientName') || '').trim(),
                          street: String(fd.get('street') || '').trim(),
                          number: String(fd.get('number') || '').trim(),
                          complement: String(fd.get('complement') || '').trim() || null,
                          neighborhood: String(fd.get('neighborhood') || '').trim(),
                          city: String(fd.get('city') || '').trim(),
                          state: String(fd.get('state') || '').trim().toUpperCase(),
                          zipCode: String(fd.get('zipCode') || '').trim()
                      },
                shipping: isPickup
                    ? null
                    : {
                          carrier: totals.chosenShipping.carrier,
                          trackingCode: null,
                          estimatedBusinessDaysMin: totals.chosenShipping.estimatedBusinessDaysMin,
                          estimatedBusinessDaysMax: totals.chosenShipping.estimatedBusinessDaysMax,
                          totalWeightGrams: totals.totalWeightGrams,
                          isFreeShipping: totals.chosenShipping.isFreeShipping,
                          costCents: totals.shippingCostCents
                      },
                pickupDetails: isPickup
                    ? {
                          storeName: STORE_PICKUP_INFO.storeName,
                          storeAddress: STORE_PICKUP_INFO.storeAddress,
                          estimatedBusinessDaysMin: STORE_PICKUP_INFO.estimatedBusinessDaysMin,
                          estimatedBusinessDaysMax: STORE_PICKUP_INFO.estimatedBusinessDaysMax,
                          readyForPickupAt: null,
                          pickedUpAt: null
                      }
                    : null,
                invoice: {
                    recipientDocument: rawDoc
                },
                lineItems: totals.lineItems.map(({ totalWeightGrams: _w, ...item }) => item),
                couponCode: totals.coupon?.code || null,
                subtotalCents: totals.subtotalCents,
                discountCents: totals.discountCents,
                shippingCostCents: totals.shippingCostCents,
                grandTotalCents: totals.grandTotalCents
            };

            const paymentPayload = {
                method: state.paymentMethod,
                gateway: 'mercadopago',
                amountCents: totals.grandTotalCents,
                installments: state.paymentMethod === 'credit_card' ? Number(fd.get('installments') || 1) : 1,
                cardBrand: state.paymentMethod === 'credit_card' ? String(fd.get('cardBrand') || 'visa') : null,
                cardLast4: state.paymentMethod === 'credit_card' ? String(fd.get('cardLast4') || '4242') : null
            };

            const btn = document.getElementById('confirm-order-btn');
            if (btn) {
                btn.disabled = true;
                btn.textContent = 'Processando pedido...';
            }

            const res = await window.AromaAPI.createOrder(orderPayload, paymentPayload);
            if (!res.data?.order?.orderNumber) {
                showToast('Não foi possível finalizar o pedido. Verifique a API.');
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = 'Confirmar Pedido';
                }
                return;
            }

            clearCart();
            window.location.href = `pedido-confirmado.html?orderNumber=${encodeURIComponent(res.data.order.orderNumber)}`;
        });
    }

    async function init() {
        const prodRes = await window.AromaAPI.getProducts();
        renderSourceBanner('checkout-source-banner', prodRes.source);
        state.productsIndex = prodRes.data || [];
        renderPage();
    }

    init();
})();
