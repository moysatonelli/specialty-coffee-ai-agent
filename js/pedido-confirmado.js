(() => {
    const {
        renderSharedLayout,
        renderSourceBanner,
        formatCents,
        escapeHtml
    } = window.AromaUI;

    renderSharedLayout();

    const rootEl = document.getElementById('confirm-root');
    const params = new URLSearchParams(window.location.search);
    const orderNumber = params.get('orderNumber');

    const ORDER_STATUS_LABELS = {
        pending_payment: 'Aguardando pagamento',
        confirmed: 'Pedido confirmado',
        preparing: 'Em preparo / Torrefação',
        ready_for_pickup: 'Pronto para retirada na loja',
        shipped: 'Enviado',
        delivered: 'Entregue',
        cancelled: 'Cancelado'
    };

    const PAYMENT_METHOD_LABELS = {
        pix: 'Pix (confirmação imediata)',
        credit_card: 'Cartão de Crédito',
        boleto: 'Boleto Bancário (1–2 dias úteis)'
    };

    const PAYMENT_STATUS_LABELS = {
        pending: 'Pendente',
        completed: 'Pago',
        paid: 'Pago',
        failed: 'Falhou',
        refunded: 'Reembolsado'
    };

    function renderDeliveryPanel(order) {
        if (order.deliveryMethod === 'store_pickup' && order.pickupDetails) {
            return `
                <div class="info-panel" style="margin-top: 0;">
                    <h3>Retirada na Loja Física</h3>
                    <p><strong>${escapeHtml(order.pickupDetails.storeName)}</strong></p>
                    <p style="color: var(--text-muted); font-size: 0.9rem; margin: 6px 0;">${escapeHtml(order.pickupDetails.storeAddress)}</p>
                    <p style="font-size: 0.86rem;">Prazo estimado: <strong>${order.pickupDetails.estimatedBusinessDaysMin} a ${order.pickupDetails.estimatedBusinessDaysMax} dias úteis</strong> após pagamento confirmado.</p>
                    <p style="color: var(--text-muted); font-size: 0.82rem; margin-top: 8px;">Você receberá um e-mail quando estiver pronto. Leve documento com foto e o número do pedido.</p>
                </div>`;
        }

        const addr = order.shippingAddress;
        const ship = order.shipping;
        return `
            <div class="info-panel" style="margin-top: 0;">
                <h3>Entrega Nacional</h3>
                ${
                    addr
                        ? `<p><strong>${escapeHtml(addr.recipientName)}</strong></p>
                           <p style="color: var(--text-muted); font-size: 0.9rem; margin: 6px 0;">
                               ${escapeHtml(addr.street)}, ${escapeHtml(addr.number)}${addr.complement ? ` — ${escapeHtml(addr.complement)}` : ''}<br>
                               ${escapeHtml(addr.neighborhood)} • ${escapeHtml(addr.city)}/${escapeHtml(addr.state)} • CEP ${escapeHtml(addr.zipCode)}
                           </p>`
                        : ''
                }
                ${
                    ship
                        ? `<p style="font-size: 0.86rem;">Transportadora: <strong>${escapeHtml(ship.carrier)}</strong> (${ship.estimatedBusinessDaysMin} a ${ship.estimatedBusinessDaysMax} dias úteis)</p>
                           <p style="font-size: 0.84rem; color: var(--text-muted); margin-top: 4px;">
                               Rastreamento: ${ship.trackingCode ? `<code>${escapeHtml(ship.trackingCode)}</code>` : 'Será enviado por e-mail após o despacho'}
                           </p>`
                        : ''
                }
            </div>`;
    }

    function renderPaymentPanel(order, payment) {
        const methodLabel = PAYMENT_METHOD_LABELS[payment?.method] || payment?.method || '—';
        const statusLabel = PAYMENT_STATUS_LABELS[payment?.status || order.paymentStatus] || '—';

        let extraBox = '';
        if (payment?.method === 'boleto' && payment.status === 'pending') {
            extraBox = `
                <div class="code-box">34191.79001 01043.510047 91020.150008 9 998100000${order.grandTotalCents}</div>
                <p style="font-size: 0.8rem; color: var(--text-muted);">Compensação em 1–2 dias úteis após o pagamento.</p>`;
        } else if (payment?.method === 'credit_card') {
            extraBox = `<p style="font-size: 0.86rem; margin-top: 8px;">
                ${escapeHtml((payment.cardBrand || '').toUpperCase())} final <strong>${escapeHtml(payment.cardLast4 || '****')}</strong> • ${payment.installments || 1}x sem juros
            </p>`;
        }

        return `
            <div class="info-panel" style="margin-top: 0;">
                <h3>Pagamento &amp; NF-e</h3>
                <p><strong>${escapeHtml(methodLabel)}</strong></p>
                <p style="font-size: 0.86rem; color: var(--text-muted); margin: 4px 0;">
                    Status: <strong style="color: var(--text-primary);">${escapeHtml(statusLabel)}</strong>
                </p>
                ${extraBox}
                <div style="border-top: 1px solid var(--border-subtle); margin: 14px 0; padding-top: 12px;">
                    <p style="font-size: 0.85rem;">
                        <strong>Nota Fiscal (NF-e):</strong> ${order.invoice?.status === 'issued' ? `Emitida (Nº ${escapeHtml(order.invoice.number || '')})` : 'Aguardando confirmação do pagamento'}
                    </p>
                    <p style="font-size: 0.8rem; color: var(--text-muted);">
                        Documento fiscal: <code>${escapeHtml(order.invoice?.recipientDocument || '')}</code>
                    </p>
                    ${
                        order.invoice?.pdfUrl
                            ? `<a href="${escapeHtml(order.invoice.pdfUrl)}" target="_blank" rel="noopener" style="color: var(--accent-gold); font-size: 0.84rem; display: inline-block; margin-top: 6px;">Visualizar NF-e (PDF) →</a>`
                            : ''
                    }
                </div>
            </div>`;
    }

    async function init() {
        if (!orderNumber) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Número de pedido não informado</h3>
                    <p style="margin-bottom: 20px;">Volte ao catálogo para realizar uma nova compra.</p>
                    <a href="catalogo.html" class="btn btn-gold">Ir para o Catálogo</a>
                </div>`;
            return;
        }

        const res = await window.AromaAPI.getOrderByNumber(orderNumber);
        renderSourceBanner('confirm-source-banner', res.source);

        if (!res.data?.order) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Pedido ${escapeHtml(orderNumber)} não encontrado</h3>
                    <p style="margin-bottom: 20px;">Verifique o código ou consulte sua conta após conectar a API.</p>
                    <a href="catalogo.html" class="btn btn-gold">Voltar ao Catálogo</a>
                </div>`;
            return;
        }

        const { order, payment } = res.data;
        const statusLabel = ORDER_STATUS_LABELS[order.status] || order.status;

        const itemsHtml = (order.lineItems || [])
            .map(
                (item) => `
                <div class="summary-row" style="padding: 10px 0; border-bottom: 1px solid var(--border-subtle);">
                    <span>
                        <strong style="display: block;">${escapeHtml(item.productName)}</strong>
                        <small>${escapeHtml(item.variantLabel)} • SKU ${escapeHtml(item.sku)} • ${item.quantity}x ${formatCents(item.unitPriceCents)}</small>
                    </span>
                    <strong>${formatCents(item.subtotalCents)}</strong>
                </div>`
            )
            .join('');

        rootEl.innerHTML = `
            <div class="confirm-hero">
                <span class="confirm-status-pill">✓ ${escapeHtml(statusLabel)}</span>
                <h2 style="font-size: clamp(1.8rem, 3.5vw, 2.6rem); margin-bottom: 8px;">
                    Obrigado pela sua compra! Pedido <code>${escapeHtml(order.orderNumber)}</code>
                </h2>
                <p style="color: var(--text-muted); max-width: 680px;">
                    Enviamos os detalhes do pedido para o seu e-mail. Você pode acompanhar atualizações e solicitar alterações antes do envio pelo e-mail <code>aroma&amp;fogo@sac.com</code>.
                </p>
            </div>

            <div class="confirm-grid">
                ${renderDeliveryPanel(order)}
                ${renderPaymentPanel(order, payment)}
            </div>

            <div class="info-panel">
                <h3>Itens do Pedido</h3>
                ${itemsHtml}
                <div style="margin-top: 18px; max-width: 380px; margin-left: auto;">
                    <div class="summary-row">
                        <span>Subtotal</span>
                        <strong>${formatCents(order.subtotalCents)}</strong>
                    </div>
                    ${
                        order.discountCents > 0
                            ? `<div class="summary-row summary-row--discount">
                                <span>Desconto (${escapeHtml(order.couponCode || '')})</span>
                                <strong>− ${formatCents(order.discountCents)}</strong>
                               </div>`
                            : ''
                    }
                    <div class="summary-row">
                        <span>Frete / Retirada</span>
                        <strong>${order.shippingCostCents === 0 ? 'GRÁTIS' : formatCents(order.shippingCostCents)}</strong>
                    </div>
                    <div class="summary-total" style="margin-bottom: 0;">
                        <span>Total Pago / A Pagar</span>
                        <strong>${formatCents(order.grandTotalCents)}</strong>
                    </div>
                </div>
            </div>

            <div style="display: flex; flex-wrap: wrap; gap: 14px; margin-top: 28px;">
                <a href="catalogo.html" class="btn btn-gold">Continuar Comprando</a>
                <a href="../index.html" class="btn btn-outline">Voltar à Home</a>
            </div>
        `;
    }

    init();
})();
