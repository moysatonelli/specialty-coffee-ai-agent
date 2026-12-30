(() => {
    const { renderSharedLayout, renderSourceBanner, formatCents, escapeHtml, showToast } = window.AromaUI;
    renderSharedLayout('pedidos');

    const rootEl = document.getElementById('orders-root');
    const STATUS_LABELS = {
        pending_payment: 'Aguardando pagamento',
        confirmed: 'Confirmado',
        preparing: 'Em preparo',
        ready_for_pickup: 'Pronto para retirada',
        shipped: 'Enviado',
        delivered: 'Entregue',
        cancelled: 'Cancelado'
    };

    const CANCELLABLE_STATUSES = ['pending_payment', 'confirmed', 'preparing'];

    const statusClass = (st) => {
        if (st === 'delivered' || st === 'ready_for_pickup') return 'status-pill status-pill--success';
        if (st === 'cancelled') return 'status-pill status-pill--danger';
        return 'status-pill';
    };

    const formatDate = (iso) =>
        iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

    async function loadOrders() {
        const user = window.AromaAPI.getCurrentUser();
        if (!user) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Faça login para ver seus pedidos</h3>
                    <p style="margin-bottom: 22px;">Acesse sua conta para acompanhar entregas, retiradas e notas fiscais.</p>
                    <a href="login.html" class="btn btn-gold">Entrar na Conta</a>
                </div>`;
            return;
        }

        const res = await window.AromaAPI.getMyOrders();
        renderSourceBanner('orders-source-banner', res.source);

        const entries = res.data || [];
        if (entries.length === 0) {
            rootEl.innerHTML = `
                <div class="empty-state">
                    <h3>Você ainda não possui pedidos</h3>
                    <p style="margin-bottom: 22px;">Explore nossos cafés especiais e acessórios.</p>
                    <a href="catalogo.html" class="btn btn-gold">Ir para o Catálogo</a>
                </div>`;
            return;
        }

        rootEl.innerHTML = entries
            .map(({ order, payment }) => {
                const canCancel = CANCELLABLE_STATUSES.includes(order.status);
                const canReturn = order.status === 'delivered';
                const deliverySummary =
                    order.deliveryMethod === 'store_pickup'
                        ? `Retirada na loja: ${escapeHtml(order.pickupDetails?.storeAddress || 'Porto Alegre - RS')}`
                        : `Entrega: ${escapeHtml(order.shipping?.carrier || 'Correios')} ${
                              order.shipping?.trackingCode ? `• Rastreio: <code>${escapeHtml(order.shipping.trackingCode)}</code>` : ''
                          }`;

                const itemsHtml = (order.lineItems || [])
                    .map(
                        (item) => `
                        <div class="summary-row" style="margin-bottom: 6px;">
                            <span>${item.quantity}x <strong>${escapeHtml(item.productName)}</strong> (${escapeHtml(item.variantLabel)})</span>
                            <strong>${formatCents(item.subtotalCents)}</strong>
                        </div>`
                    )
                    .join('');

                return `
                    <article class="order-card">
                        <div class="order-card-header">
                            <div>
                                <h3 style="font-size: 1.45rem;">Pedido <code>${escapeHtml(order.orderNumber)}</code></h3>
                                <span style="font-size: 0.82rem; color: var(--text-muted);">
                                    Realizado em ${formatDate(order.createdAt)} • Pagamento: ${escapeHtml(payment?.method || '—')}
                                </span>
                            </div>
                            <div style="text-align: right;">
                                <span class="${statusClass(order.status)}">${escapeHtml(STATUS_LABELS[order.status] || order.status)}</span>
                                <div style="font-family: var(--font-display); font-size: 1.5rem; color: var(--accent-gold); margin-top: 4px;">
                                    ${formatCents(order.grandTotalCents)}
                                </div>
                            </div>
                        </div>

                        <p style="font-size: 0.86rem; color: var(--text-muted); margin-bottom: 14px;">${deliverySummary}</p>
                        ${itemsHtml}

                        <div class="order-card-actions">
                            <a href="pedido-confirmado.html?orderNumber=${encodeURIComponent(order.orderNumber)}" class="btn btn-outline btn-sm">Ver Detalhes</a>
                            ${
                                order.invoice?.pdfUrl
                                    ? `<a href="${escapeHtml(order.invoice.pdfUrl)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Baixar NF-e</a>`
                                    : ''
                            }
                            ${
                                canReturn
                                    ? `<a href="trocas-devolucoes.html?orderNumber=${encodeURIComponent(order.orderNumber)}" class="btn btn-gold btn-sm">Solicitar Troca / Devolução</a>`
                                    : ''
                            }
                            ${
                                canCancel
                                    ? `<button type="button" class="btn btn-outline btn-sm js-cancel-order" data-order="${escapeHtml(order.orderNumber)}" style="border-color: rgba(248,113,113,0.45); color: #fca5a5;">Cancelar Pedido</button>`
                                    : ''
                            }
                        </div>
                    </article>`;
            })
            .join('');

        rootEl.querySelectorAll('.js-cancel-order').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const orderNum = btn.dataset.order;
                await window.AromaAPI.cancelOrder(orderNum, 'Cancelamento solicitado pelo cliente antes do envio');
                showToast(`Pedido ${orderNum} cancelado.`);
                loadOrders();
            });
        });
    }

    loadOrders();
})();
